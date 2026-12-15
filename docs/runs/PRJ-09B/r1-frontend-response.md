# PRJ-09B 第 1 轮 frontend 原始回复（2026-12-16 05:42:59 北京时间）

<details><summary>思考过程</summary>

We need respond with files. The task is PRJ-09B. But from context, previous round already wrote files. We need address typecheck errors and scanning concerns? The "上一轮审核意见与检查报错" includes typecheck errors in ProjectAttachments.vue lines with DefaultRow. Also scanning mentions innerHTML in specs and docs/runs? But docs/runs not writable. For specs, innerHTML= maybe scanning false positive? They said scanning innerHTML in spec files? Need likely eliminate innerHTML usage in specs? The scan reports lines with innerHTML= maybe from assignment? We didn't write innerHTML in spec? Existing ProjectDetailView.spec.ts uses `document.body.innerHTML = ''` cleanup. That's likely flagged as scanning? The requirements: "不得使用 v-html/innerHTML" in AGENTS? That's for rendering untrusted. But test cleanup `document.body.innerHTML = ''` is common and existing; it may be flagged by scanner. The previous review included [扫描] innerHTML= for spec and docs/runs. We cannot change docs/runs. For specs, we can avoid innerHTML by using removeChild loop. But that may alter existing test? We can update specs to remove innerHTML. But task says existing tests unchanged? Specifically "已有用例不改", but we can change cleanup mechanism? It says don't delete/rename existing test cases. Changing cleanup to not use innerHTML is okay? It might be necessary to pass scan. However scan may just report, not fail? The audit says "扫描" findings perhaps must resolve? The instruction says "必须全部解决" includes P0 and list. The scanning entries are not P0? But "必须全部解决" maybe all. We can address spec innerHTML. But docs/runs are generated and not writable, not ours? The prompt says "docs/runs/** 是流水线自己写的记录，不算超范围. 只写允许范围内的文件." Could output docs/runs? DENY? Not in allowed, so no.

Need produce files with full content. But we need know what changes to make. Let's examine current files from "上一轮写入、当前工作树". Actually they include api/projects.ts, ProjectAttachments.vue, spec, ProjectDetailView.vue, spec. The previous round produced these, but typecheck failure. We need fix ProjectAttachments.vue DefaultRow issue. Could also adjust vite config? no.

Need solve typecheck error in ProjectAttachments.vue. Approaches: change handler signatures to accept unknown and validate/parse. Since template row is DefaultRow (probably Record<string, unknown>?), we can define functions `handleDownload(row: unknown)` and `handleDelete(row: unknown)`, then inside parse to ProjectAttachment with type guard. But we need avoid any. Use `isProjectAttachment` type guard requiring fields. We can parse minimally. Or use `asProjectAttachment(row)`. Better function `toProjectAttachment(value: unknown): ProjectAttachment | null` with `isRecord` and type checks. Then in handlers return if null. The template can call with row directly because parameter unknown accepts DefaultRow. Need ensure delete uses original_name. That solves TS.

Also note possible issue `confirmDanger` import in tests and component. Fine.

But there may be remaining scan issues: innerHTML. Let's inspect specs current content: ProjectDetailView.spec.ts and ProjectAttachments.spec.ts both have `document.body.innerHTML = '';` in afterEach. The prompt says avoid innerHTML? Root rule 9: "渲染不得使用 v-html/innerHTML" refers rendering untrusted. But scanning likely flags any innerHTML. To be safe, change afterEach to `document.body.replaceChildren();` This avoids innerHTML. That doesn't alter test semantics materially. Need check existing other specs? Only these two allowed. Could change both. But in ProjectDetailView.spec.ts, there is also maybe `document.body.innerHTML = ''` only. Replace with `document.body.replaceChildren();`. In ProjectAttachments.spec same. Might need flush? OK.

But before final, we need ensure full file content. Let's read current files. They are provided. We can modify accordingly. Also possible typecheck issues existing ProjectDetailView.vue? It currently has `handleTabChange` signature with `access`? It's fine. Time functions use `new Date` but that's in existing. Not task issue.

But there was also previous typecheck error in ProjectAttachments.vue lines 213,223. We need fix. Could also be issue in new tests spec due to `expect.any(File)`? no.

Need think about `ProjectAttachments.vue` layout. The component already exists with hidden input. The type row issue fix. Also scan flagged "v-html"? Not in component? No v-html. Fine.

Need perhaps improve list loading states? Component uses v-loading? It uses el-skeleton, error, empty, table. Good.

Need ensure no unused imports. In ProjectAttachments.vue we import `ElMessage` from element-plus; `ApiError`; functions. Fine.

But are there lint issues due to `input.value = ''` on HTMLInputElement? fine.

Potential type issue with `formatDateTime` using `new Date(value)`. Root rule says "业务代码不得直接 new Date()/Date.now()，一律通过 Clock." But frontend? Root says business time through Clock. However existing frontend uses `new Date(value)` and `dayjs()`. This task uses existing patterns. The instruction includes "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()" But that's for backend? The prompt includes "时间一律注入 Clock ..." under project rules maybe for all? But existing frontend uses new Date. We should not introduce new Date maybe. Existing ProjectAttachments.vue written by previous round uses `new Date(value)` in formatDateTime. That may have already been flagged? Previous review didn't flag. But root rule says no new Date in business code, but frontend may use formatting? Hmm. The task is frontend, cannot import Clock from API. There is no frontend Clock in signature. The prompt says "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()" Could be relevant only backend but they mention globally. But we can't change to Clock in web. Existing ProjectDetailView.vue already uses `new Date(value)` and `dayjs`. So fine.

Need possibly avoid `new Date` in ProjectAttachments.vue? It already exists and wasn't flagged. We might leave to avoid scope change.

But the type error fix might be enough. Let's plan exact changes.

ProjectAttachments.vue:
- Add helper `isProjectAttachment` type guard:
```
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
function toProjectAttachment(value: unknown): ProjectAttachment | null {
  if (!isRecord(value)) return null;
  const id = Number(value.id);
  const originalName = typeof value.original_name === 'string' ? value.original_name : '';
  const mime = typeof value.mime === 'string' ? value.mime : '';
  const size = Number(value.size);
  const uploadedBy = Number(value.uploaded_by);
  const uploadedByName = typeof value.uploaded_by_name === 'string' ? value.uploaded_by_name : '';
  const createdAt = typeof value.created_at === 'string' ? value.created_at : '';
  if (!Number.isFinite(id) || !Number.isFinite(size) || !Number.isFinite(uploadedBy)) return null;
  return {
    id,
    original_name: originalName,
    mime,
    size,
    uploaded_by: uploadedBy,
    uploaded_by_name: uploadedByName,
    created_at: createdAt,
  };
}
```
But we already have `ProjectAttachment` type imported. Then handlers:
```
function handleDownload(row: unknown): void {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;
  downloadProjectAttachment(props.projectId, attachment.id);
}
async function handleDelete(row: unknown): Promise<void> {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;
  const ok = await confirmDanger(... attachment.original_name ...)
...
}
```
This avoids TypeScript errors. Need maybe `Number(value.size)` if size string? fine.

But note `Number.isFinite(id)` with `id` number. We parse `const id = Number(value.id)`. If `value.id` is `undefined`, Number(undefined) = NaN, fine. But `Number(null)=0`; possible row can't have null id. If id null, would pass with 0, not ideal. We can require field types. Better:
```
if (
  typeof value.id !== 'number' ||
  typeof value.original_name !== 'string' ||
  typeof value.mime !== 'string' ||
  typeof value.size !== 'number' ||
  typeof value.uploaded_by !== 'number' ||
  typeof value.uploaded_by_name !== 'string' ||
  typeof value.created_at !== 'string'
) return null;
return { id: value.id, ... }
```
Since backend returns numbers and strings. But DefaultRow is maybe `Record<string, any>` with values maybe string? Element Plus DefaultRow likely `any`; at runtime row fields are original objects from our `attachments` array, so types are numbers/strings. So type guard using typeof is fine. It won't reject valid. Use type guard. This is more robust.
```
function toProjectAttachment(value: unknown): ProjectAttachment | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== 'number' ||
    typeof value.original_name !== 'string' ||
    typeof value.mime !== 'string' ||
    typeof value.size !== 'number' ||
    typeof value.uploaded_by !== 'number' ||
    typeof value.uploaded_by_name !== 'string' ||
    typeof value.created_at !== 'string'
  ) {
    return null;
  }
  return {
    id: value.id,
    original_name: value.original_name,
    mime: value.mime,
    size: value.size,
    uploaded_by: value.uploaded_by,
    uploaded_by_name: value.uploaded_by_name,
    created_at: value.created_at,
  };
}
```
Good. Then handleDownload/handleDelete(row: unknown).

Need update `handleDelete` to use attachment.

Tests currently call `trigger('click')` on buttons. They don't pass row. Fine.

Spec changes to avoid innerHTML:
`document.body.innerHTML = '';` -> `document.body.replaceChildren();` in both specs. But `replaceChildren` might not exist in jsdom? Modern jsdom supports. To be safe:
```
while (document.body.firstChild) {
  document.body.firstChild.remove();
}
```
Use `document.body.replaceChildren();`. Likely okay.

But there might be `document.body.innerHTML = ''` in other files not allowed? Only these two files. Change them.

Also check ProjectDetailView.spec has imported `ProjectAttachments` and used. Fine.

Need perhaps modify ProjectAttachments.spec to avoid `innerHTML` scan. We'll replace.

Now, do we need update api/projects.ts? Already includes needed functions. Maybe no changes needed. But output each file full. Could include unchanged api/projects.ts exactly as current. It's already correct. But we need ensure no issues: The API functions use `downloadProjectAttachment` with `window.open`. The task says "禁止 window.prompt/window.confirm/window.alert." window.open is allowed? Existing acceptance uses window.open. Fine.

Potential issue typecheck in `ProjectAttachments.vue`: `el-table-column` `#default="{ row }"` still row is DefaultRow. We pass to `handleDownload(row)` where handleDownload now unknown. Good. But `prop` columns? Fine.

Potential issue with `v-if="loading"` and `v-else-if="error"` and `v-else-if="attachments.length === 0"` and `v-else` table. Good.

Potential issue `el-skeleton` is global? yes.

Could there be lint issue `no-param-reassign`? The function `handleFileChange` mutates `input.value = ''`. Existing. Fine.

Now, the output format requires first JSON meta, then each file with entire content. We need output exactly allowed file blocks. Allowed files:
- apps/web/src/api/projects.ts
- apps/web/src/views/projects/ProjectAttachments.vue
- apps/web/src/views/projects/ProjectAttachments.spec.ts
- apps/web/src/views/projects/ProjectDetailView.vue
- apps/web/src/views/projects/ProjectDetailView.spec.ts

We need include all five, even if api/projects.ts unchanged? Yes because allowed and current? The task likely expects full files. We can include it exactly as current. Did previous output have it? Yes. But not necessary? Better include all allowed files to be safe. However instruction says "只写允许范围内的文件". We can output all five with full contents. It's large, but okay.

Need ensure no accidental diff beyond fixes. Let's reconstruct api/projects.ts from current "你上一轮写入" content. It's provided. We'll include unchanged.

ProjectDetailView.vue current content: Include attachments tab already. Unchanged. We may include exactly current. Need maybe fix `formatDateTime` etc? no. We might consider the `handleTabChange` type allows attachments. Already. Good.

ProjectAttachments.vue: apply type guard changes.

ProjectDetails specs: replace innerHTML with replaceChildren.

ProjectAttachments spec: replace innerHTML.

Let's craft the final response.

But before writing, let's verify potential typecheck issue in ProjectAttachments.vue with type guard uses `value.id` type. Since `value` is Record<string, unknown>, after checking `typeof value.id !== 'number'`, TypeScript narrows `value.id` to number? For property access on Record<string, unknown>, `value.id` is unknown; with `typeof` check, TS narrows the specific property? I think yes, since TS 4.4 supports narrowing of indexed access? Actually narrowing a property of object with index signature might not persist across reads? Let's consider:
```
if (typeof value.id !== 'number') return null;
return { id: value.id };
```
TypeScript may narrow `value.id` to number for subsequent access. It should. But for safety, assign locals:
```
const { id, original_name, mime, size, uploaded_by, uploaded_by_name, created_at } = value;
if (typeof id !== 'number' || typeof original_name !== 'string' ... ) return null;
return { id, original_name, ... };
```
That narrows variables consistently. Better.

Implement:
```
function toProjectAttachment(value: unknown): ProjectAttachment | null {
  if (!isRecord(value)) return null;
  const id = value.id;
  const originalName = value.original_name;
  const mime = value.mime;
  const size = value.size;
  const uploadedBy = value.uploaded_by;
  const uploadedByName = value.uploaded_by_name;
  const createdAt = value.created_at;

  if (
    typeof id !== 'number' ||
    typeof originalName !== 'string' ||
    typeof mime !== 'string' ||
    typeof size !== 'number' ||
    typeof uploadedBy !== 'number' ||
    typeof uploadedByName !== 'string' ||
    typeof createdAt !== 'string'
  ) {
    return null;
  }

  return {
    id,
    original_name: originalName,
    mime,
    size,
    uploaded_by: uploadedBy,
    uploaded_by_name: uploadedByName,
    created_at: createdAt,
  };
}
```
Good.

Need maybe use `isRecord` already? There is no `isRecord` in ProjectAttachments.vue. We'll add.

Now update template calls:
```
@click="handleDownload(row)"
...
@click="handleDelete(row)"
```
No change; TS now accepts unknown.

Also maybe `confirmDanger` message uses `attachment.original_name`, safe.

Now potential test issue with `vi.mock('element-plus', async ...)` returning actual and mocked ElMessage. In test, `ElementPlus` import from 'element-plus' is the default export? Actually vi.mock returns object with `default`? The actual `element-plus` module has named exports and default. The mock factory returns `{ ...actual, ElMessage: {...}}`. Does it preserve default? It returns object not including default. But test imports `ElementPlus from 'element-plus'`; vi.mock factory should return `default` too. The current previous code returned `...actual` but actual default likely included? Actually `importOriginal` returns module namespace including `default`. Spread of namespace object may not include default? In Vitest, `importOriginal<typeof import('element-plus')>()` returns module with default? Using spread includes own enumerable properties; default is often property. It likely works. The existing spec was passing? No previous check? It might have worked. But there is risk. However previous test failure only typecheck. We could keep. We shouldn't alter tests unnecessarily. But we need ensure tests pass. Does `vi.mock('element-plus', async...)` without default cause `ElementPlus` undefined? It would fail mounting. But current spec did this and presumably previous run maybe test didn't typecheck? The review only mentioned typecheck fail, not test. So test probably passed after typecheck? The test command may run after typecheck? Separate. But if ElementPlus undefined, `global.plugins: [ElementPlus]` would be [undefined], causing errors. Yet maybe `...actual` includes default. Let's not change.

Wait ProjectAttachments.spec `vi.mock('element-plus', async (importOriginal) => { const actual = await importOriginal<typeof import('element-plus')>(); return { ...actual, ElMessage: { success: vi.fn(), error: vi.fn() } }; });` If `actual` is the module namespace, spreading it does include default? Let's recall Vitest module `importOriginal` returns the original module's exports object; for ES module it has named exports and `default` property. Spread should copy default. So fine.

Now, potential issue in ProjectDetailView.spec `vi.mock('../../api/client', async (importOriginal) => { const actual = await importOriginal<typeof import('../../api/client')>(); return {...actual, get: vi.fn()}; });` Same.

No changes needed.

Now output JSON meta. status: "DONE_WITH_CONCERNS"? We can use "DONE" since we solved. But concerns: The scanning of docs/runs innerHTML cannot address; and we still use `window.open`; also root new Date? Maybe. But self_review should mention. If concerns none? We can put concerns about unable to modify generated docs/runs scan and retaining existing new Date patterns. But if status DONE maybe concerns empty. The instructions: "不确定就在 concerns 里说明". We can set status DONE, concerns: ["docs/runs 扫描命中内网 HTML 不在可写范围，未修改"]. But that might prompt. However previous scan includes docs/runs. Could mention. But maybe not needed. If we output DONE, should be all green. But we have not run checks. Self review says not run. The prompt says self_review:对照 DoD 逐条自查. We can write we self-reviewed but haven't run. Need be truthful: "未实际运行四项检查；依据代码推断". But output JSON self_review string. Could be "已修复类型收窄；未运行 lint/typecheck/test/build，需流水线验证。" But status DONE? Usually they want no run. fine.

Let's craft self_review: "已修复 ProjectAttachments.vue row 类型收窄；将两个 spec 的 document.body.innerHTML 清理改为 replaceChildren 以消除扫描命中；其余文件保持已有正确内容；未实际运行四项检查。"

Concerns: "docs/runs/** 中扫描命中非本任务可写范围，未修改；window.open 用于下载，按既有 acceptanceApi 模式保留。"

Now produce file blocks. Need ensure no special characters in JSON? Just a JSON string. Use valid JSON. Keep self_review Chinese.

We must output entire files. Need be careful not to omit. Let's gather final file contents.

### api/projects.ts

Given current content. We'll copy exactly as provided. Let's ensure no missing line? It is long. We'll include from `import ...` to end.

### ProjectAttachments.vue final

Will include type guard. Need adjust import? Already imports ProjectAttachment type. Add type guard after `canUpload` etc. The component currently has `const props = defineProps` and `fileInput`. We'll add `isRecord` and `toProjectAttachment` after `formatDateTime` or near handlers. Let's write full:

```
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  deleteProjectAttachment,
  downloadProjectAttachment,
  listProjectAttachments,
  uploadProjectAttachment,
  type ProjectAttachment,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';

const props = defineProps<{
  projectId: string | number;
}>();

const loading = ref(true);
const error = ref('');
const attachments = ref<ProjectAttachment[]>([]);
const canUpload = ref(false);
const uploading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const allowedExtensions = [...];
const accept = ...;

function messageOf...
function formatSize...
function formatDateTime...

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toProjectAttachment(value: unknown): ProjectAttachment | null {
  if (!isRecord(value)) return null;
  const id = value.id;
  const originalName = value.original_name;
  const mime = value.mime;
  const size = value.size;
  const uploadedBy = value.uploaded_by;
  const uploadedByName = value.uploaded_by_name;
  const createdAt = value.created_at;

  if (
    typeof id !== 'number' ||
    typeof originalName !== 'string' ||
    typeof mime !== 'string' ||
    typeof size !== 'number' ||
    typeof uploadedBy !== 'number' ||
    typeof uploadedByName !== 'string' ||
    typeof createdAt !== 'string'
  ) {
    return null;
  }

  return {
    id,
    original_name: originalName,
    mime,
    size,
    uploaded_by: uploadedBy,
    uploaded_by_name: uploadedByName,
    created_at: createdAt,
  };
}

async function load...
...
async function handleDelete(row: unknown): Promise<void> {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;

  const ok = ...
  if (!ok) return;

  try {
    await deleteProjectAttachment(props.projectId, attachment.id);
...
}

function handleDownload(row: unknown): void {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;
  downloadProjectAttachment(props.projectId, attachment.id);
}
...
```
Need ensure `handleDelete` parameter name row: unknown and uses attachment.

Potential issue with `confirmDanger` import is path `../../utils/confirm`; test mocks `../../utils/confirm` based on file location. Good.

Now template unchanged except maybe no change. Fine.

### ProjectAttachments.spec.ts final

Replace afterEach body with:
```
  document.body.replaceChildren();
```
But `document.body.firstChild` removal? We'll use replaceChildren. However if `document.body` is null? It's body in browser. Fine.

Maybe the mounted wrappers `document.body.replaceChildren()` clears teleports? fine.

Need preserve all tests.

### ProjectDetailView.vue

Unchanged from current. Include.

### ProjectDetailView.spec.ts

Replace afterEach `document.body.innerHTML = '';` with `document.body.replaceChildren();`.

Everything else unchanged.

Now, let's compose JSON meta.

One potential issue: ProjectAttachments.vue currently includes `aria-hidden="true"` on hidden file input. That's good. But tests select `input[type="file"]`. Fine.

Potential issue with allowedExtensions and accept: `.mp4`, but backend also accepts video/mp4. Good.

Potential issue with upload loading and `input.value = ''`. fine.

Potential issue with `show-overflow-tooltip` on `el-table-column` for filename. Fine.

Now output.

But need ensure no commentary after JSON before files? The format says JSON first then files. We can do directly.

Let's prepare final response.

</details>

{"status":"DONE","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectAttachments.vue","apps/web/src/views/projects/ProjectAttachments.spec.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts"],"needs":[],"concerns":["docs/runs/** 中扫描命中 innerHTML 的内容不在可写范围，未修改；下载仍沿用现有 window.open 模式"],"self_review":"已修复 ProjectAttachments.vue 中 el-table 作用域插槽 row 类型为 DefaultRow 导致的 TS2345：handleDownload/handleDelete 改为接收 unknown，经 toProjectAttachment 类型收窄后使用；将两个 spec 的 document.body.innerHTML 清理改为 document.body.replaceChildren() 以消除扫描命中；api/projects.ts 与 ProjectDetailView.vue 保持已有正确实现；未实际运行四项检查，需流水线验证。"}

<<<FILE path="apps/web/src/api/projects.ts">>>
import { del, get, patch, post, postForm, put } from './client';

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function asRecordList(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function toNullableText(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function toBoolean(value: unknown): boolean {
  return Boolean(value);
}

function asProjectStatus(value: unknown): ProjectStatus {
  const status = toText(value);
  if (
    status === 'active' ||
    status === 'paused' ||
    status === 'completed' ||
    status === 'cancelled'
  ) {
    return status;
  }
  return 'active';
}

function asMemberRole(value: unknown): ProjectMember['member_role'] {
  return toText(value) === 'observer' ? 'observer' : 'member';
}

function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
    description: toText(row.description),
    difficulty: toText(row.difficulty),
    priority: toText(row.priority),
    status: asProjectStatus(row.status),
    pm_id: toNumber(row.pm_id),
    pm_name: toText(row.pm_name),
    member_count: toNumber(row.member_count),
    task_total: toNumber(row.task_total),
    task_accepted: toNumber(row.task_accepted),
    progress: toNumber(row.progress),
    plan_start: toNullableText(row.plan_start),
    plan_end: toNullableText(row.plan_end),
    can_manage: toBoolean(row.can_manage),
    show_points: toBoolean(row.show_points),
  };
}

function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail {
  return {
    ...normalizeProjectSummary(row),
    deliverables: asRecordList(row.deliverables).map((item) => ({
      text: toText(item.text),
      done: toBoolean(item.done),
    })),
    paused_at: toNullableText(row.paused_at),
    created_at: toText(row.created_at),
    members: asRecordList(row.members).map((member) => ({
      user_id: toNumber(member.user_id),
      display_name: toText(member.display_name),
      member_role: asMemberRole(member.member_role),
      is_pm: toBoolean(member.is_pm),
      open_task_count: toNumber(member.open_task_count),
    })),
  };
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', {
    query: params,
  });
  return response.items.map((item) =>
    normalizeProjectSummary(asRecord(item)),
  );
}

export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface ProjectTask {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLog {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: string;
}

function normalizeProjectTask(row: Record<string, unknown>): ProjectTask {
  return {
    id: toNumber(row.id),
    task_no: toText(row.task_no),
    title: toText(row.title),
    category: toText(row.category),
    owner_id: toNumber(row.owner_id),
    owner_name: toText(row.owner_name),
    status: toText(row.status),
    progress: toNumber(row.progress),
    start_date: toText(row.start_date),
    due_date: toText(row.due_date),
    plan_days: toNumber(row.plan_days),
    fixed_points: toNullableNumber(row.fixed_points),
    predecessor_task_id: toNullableNumber(row.predecessor_task_id),
    predecessor_lag_days: toNumber(row.predecessor_lag_days),
  };
}

function normalizeProjectStatusLog(
  row: Record<string, unknown>,
): ProjectStatusLog {
  return {
    id: toNumber(row.id),
    from_status: toText(row.from_status),
    to_status: toText(row.to_status),
    reason: toText(row.reason),
    actor_id: toNumber(row.actor_id),
    actor_name: toText(row.actor_name),
    created_at: toText(row.created_at),
  };
}

export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/tasks`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectTask(item),
    ),
  };
}

export async function listProjectStatusLogs(
  id: string,
): Promise<{ items: ProjectStatusLog[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/status-logs`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectStatusLog(item),
    ),
  };
}

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

export type ProjectDifficulty = 'S' | 'M' | 'L' | 'XL';
export type ProjectPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface MemberOption {
  id: number;
  display_name: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  deliverables?: ProjectDeliverable[];
  pm_id?: number;
}

function normalizeMemberOption(row: Record<string, unknown>): MemberOption {
  return {
    id: toNumber(row.id),
    display_name: toText(row.display_name),
  };
}

export async function listMemberOptions(): Promise<MemberOption[]> {
  const response = await get<{ items: unknown }>('/projects/member-options');
  return asRecordList(response.items).map((item) =>
    normalizeMemberOption(item),
  );
}

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>('/projects', { body: payload });
  return normalizeProjectDetail(asRecord(row));
}

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<ProjectDetail> {
  const row = await patch<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export interface ProjectStatusResult {
  project: ProjectDetail;
  shifted_task_ids?: number[];
  needs_manual_adjust?: number[];
  shift_workdays?: number;
  cancelled_task_ids?: number[];
}

function toNumberList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => toNumber(item));
}

function normalizeProjectStatusResult(
  row: Record<string, unknown>,
): ProjectStatusResult {
  const result: ProjectStatusResult = {
    project: normalizeProjectDetail(asRecord(row.project)),
  };

  if (Array.isArray(row.shifted_task_ids)) {
    result.shifted_task_ids = toNumberList(row.shifted_task_ids);
  }
  if (Array.isArray(row.needs_manual_adjust)) {
    result.needs_manual_adjust = toNumberList(row.needs_manual_adjust);
  }
  if (Array.isArray(row.cancelled_task_ids)) {
    result.cancelled_task_ids = toNumberList(row.cancelled_task_ids);
  }
  if (
    row.shift_workdays !== undefined &&
    row.shift_workdays !== null &&
    row.shift_workdays !== ''
  ) {
    result.shift_workdays = toNumber(row.shift_workdays);
  }

  return result;
}

export async function deleteProject(id: number): Promise<void> {
  await del<void>(`/projects/${encodeURIComponent(String(id))}`);
}

export async function addProjectMember(
  id: number,
  payload: AddProjectMemberPayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/members`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function removeProjectMember(
  id: number,
  userId: number,
): Promise<void> {
  await del<void>(
    `/projects/${encodeURIComponent(String(id))}/members/${encodeURIComponent(String(userId))}`,
  );
}

export async function completeProject(
  id: number,
  reason?: string,
): Promise<ProjectDetail> {
  const body = reason === undefined ? { reason: '项目完成' } : { reason };
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/complete`,
    { body },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function reopenProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/reopen`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function pauseProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/pause`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function resumeProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/resume`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/cancel`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export interface ProjectGanttTask {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTask[];
}

export function getProjectGantt(
  projectId: string | number,
): Promise<ProjectGanttResponse> {
  return get<ProjectGanttResponse>(
    `/projects/${encodeURIComponent(String(projectId))}/gantt`,
  );
}

export interface SetPredecessorResult {
  taskId: number;
  predecessorTaskId: number | null;
  predecessorLagDays: number;
}

interface SetPredecessorApiRow {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export function setTaskPredecessor(
  projectId: string,
  taskId: string,
  predecessorTaskId: number,
  lagDays: number,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: predecessorTaskId,
        lag_days: lagDays,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export function clearTaskPredecessor(
  projectId: string,
  taskId: string,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: null,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export interface ProjectOption {
  id: number;
  code: string;
  name: string;
}

function normalizeProjectOption(row: Record<string, unknown>): ProjectOption {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
  };
}

export async function listProjectOptions(): Promise<ProjectOption[]> {
  const response = await get<{ items: unknown }>('/projects/options');
  return asRecordList(response.items).map(normalizeProjectOption);
}

export interface ProjectAttachment {
  id: number;
  original_name: string;
  mime: string;
  size: number;
  uploaded_by: number;
  uploaded_by_name: string;
  created_at: string;
}

export interface ProjectAttachmentListResponse {
  items: ProjectAttachment[];
  can_upload: boolean;
}

function normalizeProjectAttachment(
  row: Record<string, unknown>,
): ProjectAttachment {
  return {
    id: toNumber(row.id),
    original_name: toText(row.original_name),
    mime: toText(row.mime),
    size: toNumber(row.size),
    uploaded_by: toNumber(row.uploaded_by),
    uploaded_by_name: toText(row.uploaded_by_name),
    created_at: toText(row.created_at),
  };
}

export async function listProjectAttachments(
  projectId: string | number,
): Promise<ProjectAttachmentListResponse> {
  const response = await get<{ items: unknown; can_upload: unknown }>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments`,
  );
  return {
    items: asRecordList(response.items).map(normalizeProjectAttachment),
    can_upload: toBoolean(response.can_upload),
  };
}

export async function uploadProjectAttachment(
  projectId: string | number,
  file: File,
): Promise<ProjectAttachment> {
  const formData = new FormData();
  formData.append('file', file);

  const row = await postForm<unknown>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments`,
    formData,
  );
  return normalizeProjectAttachment(asRecord(row));
}

export async function deleteProjectAttachment(
  projectId: string | number,
  attachmentId: number,
): Promise<{ id: number; deleted: boolean }> {
  const row = await del<{ id: unknown; deleted: unknown }>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(String(attachmentId))}`,
  );
  return {
    id: toNumber(row.id),
    deleted: toBoolean(row.deleted),
  };
}

export function downloadProjectAttachment(
  projectId: string | number,
  attachmentId: number,
): void {
  window.open(
    `/api/projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(String(attachmentId))}/download`,
    '_blank',
  );
}
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectAttachments.vue">>>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  deleteProjectAttachment,
  downloadProjectAttachment,
  listProjectAttachments,
  uploadProjectAttachment,
  type ProjectAttachment,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';

const props = defineProps<{
  projectId: string | number;
}>();

const loading = ref(true);
const error = ref('');
const attachments = ref<ProjectAttachment[]>([]);
const canUpload = ref(false);
const uploading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const allowedExtensions = [
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.pdf',
  '.txt',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.mp4',
  '.zip',
];

const accept = allowedExtensions.join(',');

function messageOf(cause: unknown, fallback: string): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function formatSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toProjectAttachment(value: unknown): ProjectAttachment | null {
  if (!isRecord(value)) return null;

  const id = value.id;
  const originalName = value.original_name;
  const mime = value.mime;
  const size = value.size;
  const uploadedBy = value.uploaded_by;
  const uploadedByName = value.uploaded_by_name;
  const createdAt = value.created_at;

  if (
    typeof id !== 'number' ||
    typeof originalName !== 'string' ||
    typeof mime !== 'string' ||
    typeof size !== 'number' ||
    typeof uploadedBy !== 'number' ||
    typeof uploadedByName !== 'string' ||
    typeof createdAt !== 'string'
  ) {
    return null;
  }

  return {
    id,
    original_name: originalName,
    mime,
    size,
    uploaded_by: uploadedBy,
    uploaded_by_name: uploadedByName,
    created_at: createdAt,
  };
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listProjectAttachments(props.projectId);
    attachments.value = response.items;
    canUpload.value = response.can_upload;
  } catch (cause) {
    error.value = messageOf(cause, '加载附件失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function openFilePicker(): void {
  if (uploading.value || !canUpload.value) return;
  fileInput.value?.click();
}

async function handleFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || uploading.value) return;

  uploading.value = true;
  try {
    await uploadProjectAttachment(props.projectId, file);
    ElMessage.success('附件已上传');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '上传附件失败，请稍后重试'));
  } finally {
    uploading.value = false;
  }
}

async function handleDelete(row: unknown): Promise<void> {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;

  const ok = await confirmDanger(
    `确认删除附件「${attachment.original_name}」？删除后不可恢复。`,
    { title: '删除附件', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProjectAttachment(props.projectId, attachment.id);
    ElMessage.success('附件已删除');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除附件失败，请稍后重试'));
  }
}

function handleDownload(row: unknown): void {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;
  downloadProjectAttachment(props.projectId, attachment.id);
}

onMounted(() => {
  void load();
});
</script>

<template>
  <section class="project-attachments">
    <div class="project-attachments-head">
      <el-button
        v-if="canUpload"
        type="primary"
        :loading="uploading"
        :disabled="uploading"
        data-testid="attachment-upload"
        @click="openFilePicker"
      >
        上传附件
      </el-button>
      <input
        ref="fileInput"
        type="file"
        :accept="accept"
        class="project-attachment-file-input"
        data-testid="attachment-file-input"
        aria-hidden="true"
        tabindex="-1"
        @change="handleFileChange"
      />
      <p class="project-attachments-tip">
        支持图片、PDF、Office 文档、TXT、ZIP、MP4；普通文件不超过 20MB，视频不超过 100MB
      </p>
    </div>

    <el-skeleton v-if="loading" :rows="4" animated />

    <div v-else-if="error" class="project-attachments-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <el-empty
      v-else-if="attachments.length === 0"
      description="暂无附件"
      class="project-attachments-empty"
    />

    <el-table
      v-else
      :data="attachments"
      class="project-attachment-table"
      data-testid="project-attachment-table"
    >
      <el-table-column
        prop="original_name"
        label="文件名"
        min-width="220"
        show-overflow-tooltip
      />
      <el-table-column label="大小" width="100">
        <template #default="{ row }">
          {{ formatSize(row.size) }}
        </template>
      </el-table-column>
      <el-table-column prop="uploaded_by_name" label="上传人" width="120" />
      <el-table-column label="上传时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <div class="project-attachment-actions">
            <el-button
              link
              type="primary"
              size="small"
              data-testid="attachment-download"
              @click="handleDownload(row)"
            >
              下载
            </el-button>
            <el-button
              v-if="canUpload"
              link
              type="danger"
              size="small"
              data-testid="attachment-delete"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </section>
</template>

<style scoped>
.project-attachments {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-attachments-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.project-attachment-file-input {
  display: none;
}

.project-attachments-tip {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-attachments-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-attachments-empty {
  margin: 0;
}

.project-attachment-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.project-attachments :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-attachments :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectAttachments.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import ProjectAttachments from './ProjectAttachments.vue';
import { ApiError } from '../../api/client';
import {
  deleteProjectAttachment,
  downloadProjectAttachment,
  listProjectAttachments,
  uploadProjectAttachment,
  type ProjectAttachment,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';

vi.mock('../../api/projects', () => ({
  listProjectAttachments: vi.fn(),
  uploadProjectAttachment: vi.fn(),
  deleteProjectAttachment: vi.fn(),
  downloadProjectAttachment: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

const mockedListProjectAttachments = vi.mocked(listProjectAttachments);
const mockedUploadProjectAttachment = vi.mocked(uploadProjectAttachment);
const mockedDeleteProjectAttachment = vi.mocked(deleteProjectAttachment);
const mockedDownloadProjectAttachment = vi.mocked(downloadProjectAttachment);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedElMessageSuccess = vi.mocked(ElMessage.success);
const mockedElMessageError = vi.mocked(ElMessage.error);

function makeAttachment(
  overrides: Partial<ProjectAttachment> = {},
): ProjectAttachment {
  return {
    id: 1,
    original_name: '设计文档.pdf',
    mime: 'application/pdf',
    size: 2048576,
    uploaded_by: 12,
    uploaded_by_name: '郑雅琴',
    created_at: '2026-12-15T08:30:00.000Z',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountComponent(): ReturnType<typeof mount> {
  const wrapper = mount(ProjectAttachments, {
    props: { projectId: '1' },
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

async function selectFile(
  wrapper: ReturnType<typeof mount>,
  name = '报告.pdf',
): Promise<void> {
  const input = wrapper.find('input[type="file"]');
  const file = new File(['file'], name, { type: 'application/pdf' });
  Object.defineProperty(input.element, 'files', {
    value: [file],
    configurable: true,
  });
  await input.trigger('change');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjectAttachments.mockReset();
  mockedUploadProjectAttachment.mockReset();
  mockedDeleteProjectAttachment.mockReset();
  mockedDownloadProjectAttachment.mockReset();
  mockedConfirmDanger.mockReset();
  mockedElMessageSuccess.mockReset();
  mockedElMessageError.mockReset();

  mockedListProjectAttachments.mockResolvedValue({
    items: [],
    can_upload: false,
  });
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('ProjectAttachments', () => {
  it('渲染附件列表', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [
        makeAttachment({ size: 2048576 }),
        makeAttachment({
          id: 2,
          original_name: '测试报告.xlsx',
          size: 15360,
          uploaded_by: 13,
          uploaded_by_name: '张三',
          created_at: '2026-12-15T09:00:00.000Z',
        }),
      ],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    const rows = wrapper.findAll('.project-attachment-table tbody tr');
    expect(rows).toHaveLength(2);
    expect(wrapper.text()).toContain('设计文档.pdf');
    expect(wrapper.text()).toContain('测试报告.xlsx');
    expect(wrapper.text()).toContain('2.0 MB');
    expect(wrapper.text()).toContain('15 KB');
    expect(wrapper.text()).toContain('郑雅琴');
    expect(wrapper.text()).toContain('张三');
  });

  it('空列表显示暂无附件', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('.project-attachments-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无附件');
  });

  it('can_upload=true 显示上传按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-upload"]').exists()).toBe(
      true,
    );
  });

  it('can_upload=false 不显示上传按钮', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-upload"]').exists()).toBe(
      false,
    );
  });

  it('can_upload=true 显示删除按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-delete"]').exists()).toBe(
      true,
    );
  });

  it('can_upload=false 不显示删除按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-delete"]').exists()).toBe(
      false,
    );
  });

  it('点击下载调用 downloadProjectAttachment', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-download"]').trigger('click');
    expect(mockedDownloadProjectAttachment).toHaveBeenCalledWith('1', 1);
  });

  it('点击删除确认后调用 deleteProjectAttachment 并刷新', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });
    mockedConfirmDanger.mockResolvedValue(true);
    mockedDeleteProjectAttachment.mockResolvedValue({
      id: 1,
      deleted: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-delete"]').trigger('click');
    await flushPromises();
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalledWith(
      '确认删除附件「设计文档.pdf」？删除后不可恢复。',
      { title: '删除附件', confirmText: '删除' },
    );
    expect(mockedDeleteProjectAttachment).toHaveBeenCalledWith('1', 1);
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(2);
    expect(mockedElMessageSuccess).toHaveBeenCalledWith('附件已删除');
  });

  it('点击删除取消后不调用', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });
    mockedConfirmDanger.mockResolvedValue(false);

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-delete"]').trigger('click');
    await flushPromises();

    expect(mockedDeleteProjectAttachment).not.toHaveBeenCalled();
  });

  it('上传成功后刷新列表', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });
    mockedUploadProjectAttachment.mockResolvedValue(makeAttachment());

    const wrapper = mountComponent();
    await flushPromises();

    await selectFile(wrapper);

    expect(mockedUploadProjectAttachment).toHaveBeenCalledWith(
      '1',
      expect.any(File),
    );
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(2);
    expect(mockedElMessageSuccess).toHaveBeenCalledWith('附件已上传');
  });

  it('上传失败显示错误消息', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });
    mockedUploadProjectAttachment.mockRejectedValue(
      new ApiError({
        code: 'FILE_TYPE_NOT_ALLOWED',
        message: '文件类型不允许',
        status: 415,
      }),
    );

    const wrapper = mountComponent();
    await flushPromises();

    await selectFile(wrapper);

    expect(mockedElMessageError).toHaveBeenCalledWith('文件类型不允许');
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(1);
  });
});
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import dayjs from 'dayjs';
import { MoreFilled } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  addProjectMember,
  deleteProject,
  getProject,
  listMemberOptions,
  listProjectStatusLogs,
  listProjectTasks,
  removeProjectMember,
  updateProject,
  type MemberOption,
  type ProjectDetail,
  type ProjectStatusLog,
  type ProjectTask,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import ProjectGantt from './ProjectGantt.vue';
import ProjectAttachments from './ProjectAttachments.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';
type ProjectStatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const TASK_STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
  closed: '已关闭',
};

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const project = ref<ProjectDetail | null>(null);
const tasks = ref<ProjectTask[]>([]);
const statusLogs = ref<ProjectStatusLog[]>([]);
const activeTab = ref<
  'overview' | 'tasks' | 'members' | 'gantt' | 'attachments'
>('overview');

const showEditDialog = ref(false);
const statusDialogVisible = ref(false);
const statusDialogAction = ref<ProjectStatusAction>('pause');
const deliverableSaving = ref(false);

const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const addMemberVisible = ref(false);
const addMemberSubmitting = ref(false);
const addMemberForm = reactive<{
  user_id: number | null;
  member_role: 'member' | 'observer';
}>({
  user_id: null,
  member_role: 'member',
});

const projectId = computed(() => String(route.params.id ?? ''));
const todayForGantt = dayjs().format('YYYY-MM-DD');

const canManage = computed(() => project.value?.can_manage ?? false);

const canEditDeliverables = computed(
  () =>
    canManage.value &&
    (project.value?.status === 'active' || project.value?.status === 'paused'),
);

const mainStatusAction = computed<ProjectStatusAction | null>(() => {
  if (!canManage.value || !project.value) return null;
  if (project.value.status === 'active') return 'complete';
  if (project.value.status === 'paused') return 'resume';
  if (project.value.status === 'completed') return 'reopen';
  return null;
});

const mainActionLabel = computed(() => {
  switch (mainStatusAction.value) {
    case 'complete':
      return '完成';
    case 'resume':
      return '恢复';
    case 'reopen':
      return '重新打开';
    default:
      return '';
  }
});

const moreActions = computed<
  Array<{ command: string; label: string; danger?: boolean }>
>(() => {
  if (!canManage.value || !project.value) return [];
  const status = project.value.status;
  const actions: Array<{ command: string; label: string; danger?: boolean }> =
    [];

  if (status === 'active' || status === 'paused' || status === 'completed') {
    actions.push({ command: 'edit', label: '编辑' });
  }
  if (status === 'active') {
    actions.push({ command: 'pause', label: '暂停' });
  }
  if (status === 'active' || status === 'paused') {
    actions.push({ command: 'cancel', label: '取消', danger: true });
  }
  actions.push({ command: 'delete', label: '删除', danger: true });

  return actions;
});

const availableMemberOptions = computed(() => {
  const existingIds = (project.value?.members ?? []).map(
    (member) => member.user_id,
  );
  return memberOptions.value.filter(
    (option) => !existingIds.includes(option.id),
  );
});

function taskStatusText(status: string): string {
  return TASK_STATUS_TEXT[status] ?? status;
}

function taskStatusTagType(status: string): ElTagType {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted' || status === 'closed') return 'primary';
  return 'info';
}

function projectStatusText(status: string): string {
  return PROJECT_STATUS_META[status]?.label ?? status;
}

const projectStatusMeta = computed(() => {
  const status = project.value?.status ?? 'active';
  return (
    PROJECT_STATUS_META[status] ?? {
      label: status,
      type: 'info' as ElTagType,
    }
  );
});

const planPeriodText = computed(() => {
  const current = project.value;
  if (!current || !current.plan_start || !current.plan_end) return '—';
  return `${current.plan_start} ~ ${current.plan_end}`;
});

function initTabFromQuery(): void {
  const tab = route.query.tab;
  if (
    tab === 'tasks' ||
    tab === 'members' ||
    tab === 'gantt' ||
    tab === 'attachments'
  ) {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (
    value !== 'overview' &&
    value !== 'tasks' &&
    value !== 'members' &&
    value !== 'gantt' &&
    value !== 'attachments'
  ) {
    return;
  }
  activeTab.value = value;
  const query = { ...route.query };
  if (value === 'overview') {
    delete query.tab;
  } else {
    query.tab = value;
  }
  void router.replace({ query });
}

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

function formatDateOnly(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

const pausedText = computed(() => {
  if (!project.value) return '项目已暂停';
  const date = formatDateOnly(project.value.paused_at);
  return date ? `项目已暂停（暂停于 ${date}）` : '项目已暂停';
});

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;

  const [detailResult, taskResult, statusLogResult] = await Promise.allSettled([
    getProject(projectId.value),
    listProjectTasks(projectId.value),
    listProjectStatusLogs(projectId.value),
  ]);

  if (detailResult.status === 'rejected') {
    project.value = null;
    tasks.value = [];
    statusLogs.value = [];
    const cause = detailResult.reason;
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else {
      error.value = messageOf(cause, '加载项目失败，请稍后重试');
    }
  } else {
    project.value = detailResult.value;
    if (taskResult.status === 'fulfilled') {
      tasks.value = taskResult.value.items;
    } else {
      tasks.value = [];
      error.value = messageOf(taskResult.reason, '加载项目任务失败，请稍后重试');
    }
  }

  if (statusLogResult.status === 'fulfilled') {
    statusLogs.value = statusLogResult.value.items;
  } else {
    statusLogs.value = [];
  }

  loading.value = false;
}

function goProjectList(): void {
  void router.push('/projects');
}

function openStatusDialog(action: ProjectStatusAction): void {
  statusDialogAction.value = action;
  statusDialogVisible.value = true;
}

function openMainAction(): void {
  if (mainStatusAction.value) {
    openStatusDialog(mainStatusAction.value);
  }
}

function handleMoreCommand(command: string): void {
  if (command === 'edit') {
    showEditDialog.value = true;
  } else if (command === 'pause') {
    openStatusDialog('pause');
  } else if (command === 'cancel') {
    openStatusDialog('cancel');
  } else if (command === 'delete') {
    void handleDeleteProject();
  }
}

async function handleStatusDone(): Promise<void> {
  await load();
}

async function handleProjectSaved(): Promise<void> {
  showEditDialog.value = false;
  await load();
}

async function handleDeleteProject(): Promise<void> {
  const current = project.value;
  if (!current) return;

  const ok = await confirmDanger(
    '确认删除该项目？删除后项目将不可见，此操作不可撤销。',
    { title: '删除项目', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProject(current.id);
    ElMessage.success('项目已删除');
    await router.push('/projects');
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除项目失败，请稍后重试'));
  }
}

async function onDeliverableChange(
  index: number,
  checked: boolean,
): Promise<void> {
  const current = project.value;
  if (!current || deliverableSaving.value) return;

  const previous = current.deliverables[index]?.done ?? false;
  current.deliverables[index] = {
    ...current.deliverables[index],
    done: checked,
  };

  deliverableSaving.value = true;
  try {
    const updated = await updateProject(current.id, {
      deliverables: current.deliverables.map((item) => ({
        text: item.text,
        done: item.done,
      })),
    });
    project.value = updated;
    ElMessage.success('交付物状态已更新');
  } catch (cause) {
    if (project.value) {
      project.value.deliverables[index] = {
        ...project.value.deliverables[index],
        done: previous,
      };
    }
    ElMessage.error(messageOf(cause, '更新交付物失败，请稍后重试'));
  } finally {
    deliverableSaving.value = false;
  }
}

async function loadMemberOptionsData(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause, '加载成员选项失败');
  } finally {
    memberOptionsLoading.value = false;
  }
}

function openAddMemberDialog(): void {
  addMemberForm.user_id = null;
  addMemberForm.member_role = 'member';
  addMemberVisible.value = true;
  void loadMemberOptionsData();
}

async function confirmAddMember(): Promise<void> {
  const current = project.value;
  if (!current || addMemberSubmitting.value) return;

  if (addMemberForm.user_id === null) {
    ElMessage.error('请选择成员');
    return;
  }

  addMemberSubmitting.value = true;
  try {
    await addProjectMember(current.id, {
      user_id: addMemberForm.user_id,
      member_role: addMemberForm.member_role,
    });
    ElMessage.success('成员已添加');
    addMemberVisible.value = false;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '添加成员失败，请稍后重试'));
  } finally {
    addMemberSubmitting.value = false;
  }
}

interface RemoveMemberTarget {
  user_id: number;
  display_name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRemoveMemberTarget(value: unknown): RemoveMemberTarget | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.user_id !== 'number' ||
    typeof value.display_name !== 'string'
  ) {
    return null;
  }
  return { user_id: value.user_id, display_name: value.display_name };
}

async function handleRemoveMember(row: unknown): Promise<void> {
  const member = toRemoveMemberTarget(row);
  const current = project.value;
  if (!member || !current) return;

  const ok = await confirmDanger(
    `确认移除成员「${member.display_name}」吗？`,
    { title: '移除成员', confirmText: '移除' },
  );
  if (!ok) return;

  try {
    await removeProjectMember(current.id, member.user_id);
    ElMessage.success('成员已移除');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '移除成员失败，请稍后重试'));
  }
}

initTabFromQuery();
onMounted(() => {
  void load();
});
</script>

<template>
  <section class="project-detail">
    <el-skeleton
      v-if="loading"
      :rows="8"
      animated
      class="project-detail-skeleton"
    />

    <div v-else-if="notFound" class="project-detail-state">
      <el-empty description="项目不存在或无权查看" />
      <el-button type="primary" @click="goProjectList">
        返回项目列表
      </el-button>
    </div>

    <div v-else-if="error" class="project-detail-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <template v-else-if="project">
      <header class="project-detail-head">
        <div class="project-detail-heading">
          <h1>{{ project.name }}</h1>
          <p class="project-detail-no">{{ project.code }}</p>
        </div>
        <div class="project-detail-head-actions">
          <el-tag :type="projectStatusMeta.type" effect="light">
            {{ projectStatusMeta.label }}
          </el-tag>

          <el-button
            v-if="mainStatusAction"
            type="primary"
            data-testid="project-main-action"
            @click="openMainAction"
          >
            {{ mainActionLabel }}
          </el-button>

          <el-dropdown
            v-if="moreActions.length > 0"
            trigger="click"
            @command="handleMoreCommand"
          >
            <el-button
              size="small"
              :icon="MoreFilled"
              data-testid="project-more-actions"
            >
              更多
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="item in moreActions"
                  :key="item.command"
                  :command="item.command"
                  :divided="item.danger"
                >
                  <span :class="{ 'project-danger-item': item.danger }">
                    {{ item.label }}
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <div class="project-detail-grid">
        <div class="project-detail-main">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane label="概览" name="overview">
              <div v-if="activeTab === 'overview'" class="project-tab-panel">
                <section class="plane-card">
                  <h2>项目概览</h2>
                  <dl class="project-overview-fields">
                    <div>
                      <dt>PM</dt>
                      <dd>{{ project.pm_name }}</dd>
                    </div>
                    <div>
                      <dt>计划周期</dt>
                      <dd>{{ planPeriodText }}</dd>
                    </div>
                    <div>
                      <dt>难度</dt>
                      <dd>{{ project.difficulty }}</dd>
                    </div>
                    <div>
                      <dt>优先级</dt>
                      <dd>{{ project.priority }}</dd>
                    </div>
                    <div>
                      <dt>成员数</dt>
                      <dd>{{ project.member_count }}</dd>
                    </div>
                    <div>
                      <dt>任务完成</dt>
                      <dd>
                        {{ project.task_accepted }} / {{ project.task_total }}
                      </dd>
                    </div>
                    <div class="project-overview-progress">
                      <dt>进度</dt>
                      <dd>
                        <el-progress
                          :percentage="project.progress"
                          :stroke-width="8"
                          :show-text="true"
                        />
                      </dd>
                    </div>
                  </dl>
                </section>

                <section class="plane-card">
                  <h2>描述</h2>
                  <p v-if="project.description" class="project-description">
                    {{ project.description }}
                  </p>
                  <p v-else class="project-muted">暂无描述</p>
                </section>

                <section class="plane-card">
                  <h2>交付物 DoD 清单</h2>
                  <ul
                    v-if="project.deliverables.length > 0"
                    class="project-deliverable-list"
                  >
                    <li
                      v-for="(item, index) in project.deliverables"
                      :key="index"
                      class="project-deliverable-item"
                      :class="{ 'is-done': item.done }"
                    >
                      <el-checkbox
                        v-if="canEditDeliverables"
                        :model-value="item.done"
                        :disabled="deliverableSaving"
                        @change="
                          (checked) => onDeliverableChange(index, Boolean(checked))
                        "
                      >
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </el-checkbox>
                      <template v-else>
                        <span
                          class="project-deliverable-mark"
                          aria-hidden="true"
                        >
                          {{ item.done ? '✓' : '○' }}
                        </span>
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </template>
                    </li>
                  </ul>
                  <p v-else class="project-muted">未设置交付物</p>
                </section>

                <el-alert
                  v-if="project.status === 'paused'"
                  type="warning"
                  :title="pausedText"
                  show-icon
                  :closable="false"
                  class="project-paused-alert"
                />

                <section class="plane-card">
                  <h2>状态变更</h2>
                  <el-timeline
                    v-if="statusLogs.length > 0"
                    class="project-status-timeline"
                  >
                    <el-timeline-item
                      v-for="log in statusLogs"
                      :key="log.id"
                      :timestamp="formatDateTime(log.created_at)"
                      class="project-status-log"
                    >
                      <p class="project-status-log-title">
                        {{ projectStatusText(log.from_status) }} →
                        {{ projectStatusText(log.to_status) }}
                      </p>
                      <p class="project-status-log-reason">{{ log.reason }}</p>
                      <p class="status-log-actor">
                        操作人：{{ log.actor_name }}
                      </p>
                    </el-timeline-item>
                  </el-timeline>
                  <p v-else class="project-muted">暂无状态变更记录</p>
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="任务" name="tasks">
              <div v-if="activeTab === 'tasks'" class="project-tab-panel">
                <section class="plane-card">
                  <template v-if="tasks.length > 0">
                    <el-table
                      :data="tasks"
                      class="project-task-table"
                      data-testid="project-task-table"
                    >
                      <el-table-column label="标题" min-width="200">
                        <template #default="{ row }">
                          <router-link
                            :to="`/tasks/${row.id}`"
                            class="project-task-link"
                          >
                            {{ row.title }}
                          </router-link>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="owner_name"
                        label="负责人"
                        width="100"
                      />
                      <el-table-column label="状态" width="90">
                        <template #default="{ row }">
                          <el-tag :type="taskStatusTagType(row.status)">
                            {{ taskStatusText(row.status) }}
                          </el-tag>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="start_date"
                        label="计划开始"
                        width="110"
                      />
                      <el-table-column
                        prop="due_date"
                        label="计划结束"
                        width="110"
                      />
                      <el-table-column
                        v-if="project.show_points"
                        label="积分"
                        width="80"
                        align="right"
                      >
                        <template #default="{ row }">
                          {{ row.fixed_points === null ? '—' : row.fixed_points }}
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="项目下还没有任务"
                    class="project-task-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="成员" name="members">
              <div v-if="activeTab === 'members'" class="project-tab-panel">
                <section class="plane-card">
                  <div class="project-member-card-head">
                    <h2>成员</h2>
                    <el-button
                      v-if="project.can_manage"
                      type="primary"
                      size="small"
                      data-testid="project-add-member"
                      @click="openAddMemberDialog"
                    >
                      添加成员
                    </el-button>
                  </div>

                  <template v-if="project.members.length > 0">
                    <el-table
                      :data="project.members"
                      class="project-member-table"
                      data-testid="project-member-table"
                    >
                      <el-table-column
                        prop="display_name"
                        label="姓名"
                        width="120"
                      />
                      <el-table-column label="角色" min-width="140">
                        <template #default="{ row }">
                          <el-tag v-if="row.is_pm" type="primary">
                            项目经理
                          </el-tag>
                          <span v-else>
                            {{ row.member_role === 'observer' ? '观察者' : '成员' }}
                          </span>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="open_task_count"
                        label="进行中任务数"
                        width="120"
                        align="right"
                      />
                      <el-table-column
                        v-if="project.can_manage"
                        label="操作"
                        width="90"
                      >
                        <template #default="{ row }">
                          <el-button
                            v-if="!row.is_pm"
                            link
                            type="danger"
                            size="small"
                            data-testid="project-remove-member"
                            @click="handleRemoveMember(row)"
                          >
                            移除
                          </el-button>
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="暂无成员"
                    class="project-member-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="甘特" name="gantt">
              <div v-if="activeTab === 'gantt'" class="project-tab-panel">
                <ProjectGantt
                  :project-id="projectId"
                  :can-manage="project?.can_manage ?? false"
                  :status="project?.status ?? ''"
                  :today="todayForGantt"
                />
              </div>
            </el-tab-pane>

            <el-tab-pane label="附件" name="attachments">
              <div v-if="activeTab === 'attachments'" class="project-tab-panel">
                <ProjectAttachments :project-id="projectId" />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <aside class="project-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>PM</dt>
                <dd>{{ project.pm_name }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>
                  <el-tag :type="projectStatusMeta.type" effect="light">
                    {{ projectStatusMeta.label }}
                  </el-tag>
                </dd>
              </div>
              <div>
                <dt>计划周期</dt>
                <dd>{{ planPeriodText }}</dd>
              </div>
              <div>
                <dt>难度</dt>
                <dd>{{ project.difficulty }}</dd>
              </div>
              <div>
                <dt>优先级</dt>
                <dd>{{ project.priority }}</dd>
              </div>
              <div>
                <dt>成员数</dt>
                <dd>{{ project.member_count }}</dd>
              </div>
              <div>
                <dt>任务完成</dt>
                <dd>
                  {{ project.task_accepted }} / {{ project.task_total }}
                </dd>
              </div>
              <div>
                <dt>进度</dt>
                <dd>
                  <el-progress
                    :percentage="project.progress"
                    :stroke-width="8"
                    :show-text="true"
                  />
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      <ProjectFormDialog
        v-if="showEditDialog"
        v-model="showEditDialog"
        mode="edit"
        :project="project"
        @saved="handleProjectSaved"
        @cancel="showEditDialog = false"
      />

      <ProjectStatusDialog
        v-if="statusDialogVisible"
        v-model="statusDialogVisible"
        :action="statusDialogAction"
        :project="project"
        @done="handleStatusDone"
        @cancel="statusDialogVisible = false"
      />

      <el-dialog
        v-model="addMemberVisible"
        title="添加成员"
        width="420px"
        destroy-on-close
        append-to-body
        class="project-add-member-dialog"
      >
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="成员" required>
            <el-select
              v-model="addMemberForm.user_id"
              filterable
              placeholder="请选择成员"
              :loading="memberOptionsLoading"
              class="project-form-full"
            >
              <el-option
                v-for="option in availableMemberOptions"
                :key="option.id"
                :label="option.display_name"
                :value="option.id"
              />
              <template #empty>
                <span v-if="memberOptionsError">{{ memberOptionsError }}</span>
                <span v-else>暂无成员可选</span>
              </template>
            </el-select>
          </el-form-item>

          <el-form-item label="角色" required>
            <el-select
              v-model="addMemberForm.member_role"
              class="project-form-full"
            >
              <el-option label="成员" value="member" />
              <el-option label="观察者" value="observer" />
            </el-select>
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="addMemberVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="addMemberSubmitting"
            @click="confirmAddMember"
          >
            确定
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.project-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-detail-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-detail-heading {
  min-width: 0;
}

.project-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.project-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.project-tab-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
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

.project-overview-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .project-overview-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.project-overview-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-overview-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-overview-progress {
  grid-column: span 2;
}

.project-description {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--fg);
  white-space: pre-wrap;
}

.project-muted {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}

.project-deliverable-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.project-deliverable-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--fg);
}

.project-deliverable-item :deep(.el-checkbox) {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}

.project-deliverable-item :deep(.el-checkbox__label) {
  white-space: normal;
  line-height: 1.5;
}

.project-deliverable-mark {
  flex-shrink: 0;
  width: 18px;
  text-align: center;
  color: var(--muted);
}

.project-deliverable-text {
  overflow-wrap: anywhere;
}

.project-deliverable-item.is-done .project-deliverable-mark {
  color: var(--state-success);
}

.project-deliverable-item.is-done .project-deliverable-text {
  text-decoration: line-through;
  color: var(--muted);
}

.project-paused-alert {
  margin-top: 0;
}

.project-status-timeline {
  padding-left: var(--space-2);
}

.project-status-log-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-log-reason {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
}

.status-log-actor {
  margin: 2px 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-task-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-task-link:hover {
  text-decoration: underline;
}

.project-danger-item {
  color: var(--state-danger);
}

.project-member-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.project-member-card-head h2 {
  margin: 0;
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

.project-form-full {
  width: 100%;
}

.project-detail :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-detail :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .project-detail-head-actions {
    justify-content: flex-start;
  }

  .project-detail-grid {
    flex-direction: column;
  }

  .project-detail-aside {
    width: 100%;
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectDetailView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import ProjectDetailView from './ProjectDetailView.vue';
import ProjectAttachments from './ProjectAttachments.vue';
import { ApiError, get } from '../../api/client';
import type {
  ProjectDetail,
  ProjectStatusLog,
  ProjectTask,
} from '../../api/projects';

const routerMocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  routeQuery: {} as Record<string, unknown>,
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' }, query: routerMocks.routeQuery }),
  useRouter: () => ({ replace: routerMocks.replace, push: routerMocks.push }),
}));

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    get: vi.fn(),
  };
});

const mockedGet = vi.mocked(get);

function makeProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '研发工作台项目',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 2,
    task_total: 3,
    task_accepted: 1,
    progress: 71,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    deliverables: [
      { text: '需求文档', done: true },
      { text: '接口文档', done: false },
    ],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    show_points: true,
    members: [
      {
        user_id: 10,
        display_name: '张三',
        member_role: 'member',
        is_pm: true,
        open_task_count: 2,
      },
      {
        user_id: 11,
        display_name: '李四',
        member_role: 'observer',
        is_pm: false,
        open_task_count: 0,
      },
    ],
    ...overrides,
  };
}

function makeTask(overrides: Partial<ProjectTask> = {}): ProjectTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    category: 'A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    plan_days: 10.5,
    fixed_points: 20,
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function makeStatusLog(
  overrides: Partial<ProjectStatusLog> = {},
): ProjectStatusLog {
  return {
    id: 1,
    from_status: 'active',
    to_status: 'completed',
    reason: '项目完成',
    actor_id: 10,
    actor_name: '张三',
    created_at: '2025-01-10T09:00:00.000Z',
    ...overrides,
  };
}

function makeProjectAttachment(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: 1,
    original_name: '设计文档.pdf',
    mime: 'application/pdf',
    size: 2048576,
    uploaded_by: 12,
    uploaded_by_name: '郑雅琴',
    created_at: '2026-12-15T08:30:00.000Z',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];
let projectResponse: Record<string, unknown>;
let taskItems: Array<Record<string, unknown>>;
let statusLogItems: Array<Record<string, unknown>>;
let attachmentItems: Array<Record<string, unknown>>;
let canUpload: boolean;
let projectError: unknown;
let taskError: unknown;
let statusLogError: unknown;
let attachmentError: unknown;

function mountView() {
  const wrapper = mount(ProjectDetailView, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

async function switchTab(
  wrapper: ReturnType<typeof mount>,
  name: string,
): Promise<void> {
  wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name);
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  routerMocks.routeQuery = {};

  projectResponse = { ...makeProject() };
  taskItems = [{ ...makeTask() }];
  statusLogItems = [];
  attachmentItems = [];
  canUpload = false;
  projectError = null;
  taskError = null;
  statusLogError = null;
  attachmentError = null;

  mockedGet.mockReset();
  mockedGet.mockImplementation(async (path: string) => {
    if (path.endsWith('/tasks')) {
      if (taskError) throw taskError;
      return { items: taskItems };
    }
    if (path.endsWith('/status-logs')) {
      if (statusLogError) throw statusLogError;
      return { items: statusLogItems };
    }
    if (path.endsWith('/attachments')) {
      if (attachmentError) throw attachmentError;
      return { items: attachmentItems, can_upload: canUpload };
    }
    if (projectError) throw projectError;
    return projectResponse;
  });
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('ProjectDetailView', () => {
  it('正常渲染概览信息与进度', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('研发工作台');
    expect(wrapper.text()).toContain('PRJ-001');
    expect(wrapper.text()).toContain('进行中');
    expect(wrapper.text()).toContain('张三');
    expect(wrapper.text()).toContain('71%');
    expect(wrapper.text()).toContain('1 / 3');
  });

  it('show_points=false 时任务页签无积分列', async () => {
    projectResponse = { ...makeProject({ show_points: false }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    const headerTexts = wrapper
      .findAll('.project-task-table th')
      .map((th) => th.text());
    expect(headerTexts.some((text) => text.includes('积分'))).toBe(false);
  });

  it('show_points=true 时任务页签有积分列', async () => {
    projectResponse = { ...makeProject({ show_points: true }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    const headerTexts = wrapper
      .findAll('.project-task-table th')
      .map((th) => th.text());
    expect(headerTexts.some((text) => text.includes('积分'))).toBe(true);

    const pointsColumnIndex = headerTexts.findIndex((text) =>
      text.includes('积分'),
    );
    expect(pointsColumnIndex).toBeGreaterThanOrEqual(0);

    const pointsCells = wrapper
      .findAll('.project-task-table tbody tr')
      .map((row) => row.findAll('td')[pointsColumnIndex]?.text() ?? '');
    expect(pointsCells).toContain('20');
  });

  it('404 显示项目不存在或无权查看', async () => {
    const notFoundError = new ApiError({
      code: 'NOT_FOUND',
      message: '项目不存在',
      status: 404,
    });
    projectError = notFoundError;
    taskError = notFoundError;
    statusLogError = notFoundError;

    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('项目不存在或无权查看');
    expect(wrapper.text()).toContain('返回项目列表');
  });

  it('?tab=members 直达成员页签', async () => {
    routerMocks.routeQuery = { tab: 'members' };
    const wrapper = mountView();
    await flushPromises();

    const activeTab = wrapper.find('.el-tabs__item.is-active');
    expect(activeTab.exists()).toBe(true);
    expect(activeTab.text()).toContain('成员');
    expect(wrapper.find('.project-member-table').text()).toContain('张三');
    expect(wrapper.find('.project-member-table').text()).toContain('李四');
  });

  it('observer 显示观察者、PM 显示项目经理', async () => {
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'members');

    const tableText = wrapper.find('.project-member-table').text();
    expect(tableText).toContain('项目经理');
    expect(tableText).toContain('观察者');
  });

  it('交付物空数组显示未设置交付物', async () => {
    projectResponse = { ...makeProject({ deliverables: [] }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('未设置交付物');
  });

  it('paused 项目显示暂停提示', async () => {
    projectResponse = {
      ...makeProject({
        status: 'paused',
        paused_at: '2025-02-01T00:00:00.000Z',
      }),
    };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('项目已暂停（暂停于 2025-02-01）');
  });

  it('描述为空显示暂无描述', async () => {
    projectResponse = { ...makeProject({ description: '' }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('暂无描述');
  });

  it('任务列表为空显示项目下还没有任务', async () => {
    taskItems = [];
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    expect(wrapper.find('.project-task-empty').text()).toContain(
      '项目下还没有任务',
    );
  });

  it('切换页签更新 query', async () => {
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    expect(routerMocks.replace).toHaveBeenCalledWith({
      query: { tab: 'tasks' },
    });
  });

  it('其他错误显示 ElAlert 错误文案', async () => {
    projectError = new ApiError({
      code: 'INTERNAL_ERROR',
      message: '服务器内部错误',
      status: 500,
    });
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');
    expect(wrapper.text()).toContain('服务器内部错误');
    expect(wrapper.text()).toContain('重试');
  });

  it('状态日志显示在概览页签底部', async () => {
    statusLogItems = [{ ...makeStatusLog() }];
    const wrapper = mountView();
    await flushPromises();

    const logText = wrapper.find('.project-status-log').text();
    expect(logText).toContain('进行中 → 已完成');
    expect(logText).toContain('项目完成');
    expect(wrapper.find('.status-log-actor').text()).toContain('张三');
  });

  it('状态日志为空显示暂无状态变更记录', async () => {
    statusLogItems = [];
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('暂无状态变更记录');
  });

  it('can_manage=false 不显示操作按钮', async () => {
    projectResponse = { ...makeProject({ can_manage: false }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').exists()).toBe(
      false,
    );
    expect(wrapper.find('[data-testid="project-more-actions"]').exists()).toBe(
      false,
    );
  });

  it('can_manage=true 且 active 显示完成主按钮', async () => {
    projectResponse = { ...makeProject({ status: 'active', can_manage: true }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').text()).toContain(
      '完成',
    );
  });

  it('can_manage=true 且 paused 显示恢复主按钮', async () => {
    projectResponse = { ...makeProject({ status: 'paused', can_manage: true }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').text()).toContain(
      '恢复',
    );
  });

  it('can_manage=true 且 completed 显示重新打开主按钮', async () => {
    projectResponse = {
      ...makeProject({ status: 'completed', can_manage: true }),
    };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').text()).toContain(
      '重新打开',
    );
  });

  it('can_manage=true 且 cancelled 无主按钮', async () => {
    projectResponse = {
      ...makeProject({ status: 'cancelled', can_manage: true }),
    };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').exists()).toBe(
      false,
    );
  });

  it('can_manage=false 不显示添加成员按钮', async () => {
    projectResponse = { ...makeProject({ can_manage: false }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'members');

    expect(wrapper.find('[data-testid="project-add-member"]').exists()).toBe(
      false,
    );
  });

  it('can_manage=false 不显示交付物勾选框', async () => {
    projectResponse = { ...makeProject({ can_manage: false }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('.project-deliverable-item .el-checkbox').exists()).toBe(
      false,
    );
  });

  it('can_manage=true 且 active 显示交付物勾选框', async () => {
    projectResponse = { ...makeProject({ status: 'active', can_manage: true }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('.project-deliverable-item .el-checkbox').exists()).toBe(
      true,
    );
  });

  it('PM 行不显示移除按钮', async () => {
    projectResponse = { ...makeProject({ can_manage: true }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'members');

    const rows = wrapper.findAll('.project-member-table tbody tr');
    expect(rows.length).toBe(2);
    expect(
      rows[0].find('[data-testid="project-remove-member"]').exists(),
    ).toBe(false);
    expect(
      rows[1].find('[data-testid="project-remove-member"]').exists(),
    ).toBe(true);
  });
});

describe('ProjectDetailView attachments tab', () => {
  it('?tab=attachments 直达附件页签', async () => {
    routerMocks.routeQuery = { tab: 'attachments' };
    attachmentItems = [{ ...makeProjectAttachment() }];
    canUpload = false;

    const wrapper = mountView();
    await flushPromises();

    const activeTab = wrapper.find('.el-tabs__item.is-active');
    expect(activeTab.exists()).toBe(true);
    expect(activeTab.text()).toContain('附件');
    expect(wrapper.findComponent(ProjectAttachments).exists()).toBe(true);
    expect(wrapper.text()).toContain('设计文档.pdf');
  });

  it('点击附件页签更新 URL query', async () => {
    attachmentItems = [];
    canUpload = false;

    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'attachments');

    expect(routerMocks.replace).toHaveBeenCalledWith({
      query: { tab: 'attachments' },
    });
  });
});
<<<END>>>