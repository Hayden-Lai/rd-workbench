# PRJ-09B 第 0 轮 frontend 原始回复（2026-12-16 05:39:27 北京时间）

<details><summary>思考过程</summary>

We need respond with the implementation. We need produce files: apps/web/src/api/projects.ts, apps/web/src/views/projects/ProjectAttachments.vue, ProjectAttachments.spec.ts, ProjectDetailView.vue, ProjectDetailView.spec.ts. Need not output any other.

We need inspect existing projects.ts already includes many functions. We need add attachment types and functions. Need ensure imports include postForm maybe? Existing projects.ts imports { get, patch, post, del, put } from './client'. We need add postForm. For normalization use existing helper functions. Need add ProjectAttachment, ProjectAttachmentListResponse, listProjectAttachments, uploadProjectAttachment, deleteProjectAttachment, downloadProjectAttachment. use postForm for upload. Need perhaps normalize robustly.

Need implement ProjectAttachments.vue. Need careful with Element Plus, confirmDanger, ElMessage, v-loading directive maybe included globally? Element Plus all registered so v-loading directive available? We can use v-loading or perhaps element plus directive is globally available? They said Element Plus full registered. But v-loading is a directive from element-plus; in tests may not be recognized? Vue Test Utils doesn't care unknown directives? It may warn. Could instead use el-skeleton and explicit loading state. Requirement says loading state skeleton or v-loading. Could use el-skeleton for list loading. Existing pages use skeleton. Spec says loading in interaction maybe. We'll implement el-skeleton v-if loading. For upload button loading. Good.

Need component props: projectId string/number. On mounted call listProjectAttachments. Need upload hidden input. The spec says hidden <input type=file> triggered. We can use ref and click. Need accept types? Spec not explicit, but maybe we can accept same as FileUploader. But requirement says backend only allows 14 mimetypes. Accept for UX. Use same accept string.

Need table columns: 文件名, 大小, 上传人, 上传时间, 操作. formatSize. formatDateTime local time.

Need delete confirm await confirmDanger. Upload on change immediate. Need clear input value after selected so same file can upload again. Error handling: ElMessage.error. If list load error, ElMessage.error maybe spec. But requirement every list error state. Could show alert and retry button? Component inside tab. We'll implement error with el-alert and retry button, plus ElMessage? Need be careful test expectation: upload failure calls ElMessage.error, list failure maybe not specified. We'll show ElAlert. But for a component in tab, if load fails, show error state. Good.

Need tests. Existing ProjectDetailView.spec mocks get. We need add new mock for ProjectAttachments component? In ProjectDetailView.spec, when switching to attachments, component will call listProjectAttachments (which uses get from client). Existing mock get handles paths. Need add paths for /attachments, maybe route path endswith '/attachments' but note existing logic: if path.endsWith('/tasks') etc. For project ID 1 path '/projects/1/attachments'. Should return items and can_upload. Need ensure /attachments doesn't conflict. Add handling before projectError? Existing baseline sets mockedGet; if projectError etc. We need update beforeEach to handle attachments route. But we must not alter existing test intent? We can alter beforeEach mock implementation to support attachments. That's allowed (only append test cases, but setup can be modified to handle new route). Need import ProjectAttachments maybe. ProjectDetailView will import child, but in spec no need to mock child? We can mount full component with ElementPlus. It will load ProjectAttachments. But ProjectAttachments imports projects API and confirm. We could let it render. However, ProjectDetailView.spec currently mocks get from client. ProjectAttachments uses listProjectAttachments from '../../api/projects', which internally calls get from client; since client get is mocked, listProjectAttachments will call mocked get and normalize. Good for list load. But upload/download/delete won't be tested in detail spec beyond tab rendering. Need ensure ProjectAttachments import not problematic. It imports confirmDanger from utils/confirm; in detail spec confirm module is not mocked. For rendering tab, confirm not called. OK.

But when ProjectDetailView.vue mounts, it imports ProjectAttachments but doesn't render until activeTab attachments. In tab tests we will switch. Need wait flush.

Need update ProjectDetailView.vue: add type union attachments, add init tab, handle change, add el-tab-pane, import ProjectAttachments component. Also likely need maybe not load attachments until tab active: ProjectAttachments uses onMounted to load when mounted. Since el-tabs lazy? By default el-tab-pane content is rendered? In current code each pane's content includes v-if activeTab. So when tab attachments active, component mounted. Good.

Need be cautious: Element Plus el-tab-pane label "附件" name "attachments", content:
<div v-if="activeTab === 'attachments'" class="project-tab-panel">
  <ProjectAttachments :project-id="projectId" />
</div>

Need no duplicate title/property modifications.

Need update API projects.ts. Add postForm import. Need use existing normalization. Could define normalizeProjectAttachment. Must not conflict with existing ProjectAttachment from any other? current projects.ts no ProjectAttachment. Good.

Let's craft projects.ts changes. Need produce whole file. Existing file large; we must output entire file. We'll append at end maybe after listProjectOptions but before? Need maintain proper.

Let's plan robust functions:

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

function normalizeProjectAttachment(row: Record<string, unknown>): ProjectAttachment {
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

export async function listProjectAttachments(projectId: string | number): Promise<ProjectAttachmentListResponse> {
  const response = await get<{ items: unknown; can_upload: unknown }>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments`,
  );
  return {
    items: asRecordList(response.items).map(normalizeProjectAttachment),
    can_upload: toBoolean(response.can_upload),
  };
}

export async function uploadProjectAttachment(projectId, file): Promise<ProjectAttachment> {
  const formData = new FormData();
  formData.append('file', file);
  const row = await postForm<unknown>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments`,
    formData,
  );
  return normalizeProjectAttachment(asRecord(row));
}

export async function deleteProjectAttachment(projectId, attachmentId): Promise<{ id: number; deleted: boolean }> {
  const row = await del<{ id: unknown; deleted: unknown }>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(String(attachmentId))}`,
  );
  return { id: toNumber(row.id), deleted: toBoolean(row.deleted) };
}

export function downloadProjectAttachment(projectId, attachmentId): void {
  window.open(
    `/api/projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(String(attachmentId))}/download`,
    '_blank',
  );
}

Need note root API client BASE_URL is /api, so download URL should be /api/projects..., yes spec.

Potential issue with asRecordList on response.items if undefined -> empty. Good.

Need spec tests for ProjectAttachments. Must mock vi.mock('../../api/projects'). But that module also exports many functions used? We only mount ProjectAttachments, its imports functions. We can mock only functions required. But because ProjectAttachments imports type ProjectAttachment from same module. vi.mock path relative to test file in views/projects: '../../api/projects' yes. We must ensure the mock shape gives all imports needed. We'll use vi.mock('../../api/projects', () => ({ listProjectAttachments: vi.fn(), uploadProjectAttachment: vi.fn(), deleteProjectAttachment: vi.fn(), downloadProjectAttachment: vi.fn() })). Then import functions from module and use vi.mocked. But types may be weird. Need TypeScript strict.

Test file:

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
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

But need use ElMessage from element-plus. import { ElMessage } from 'element-plus'; after vi.mock? Actually import hoisted before vi.mock? Vitest hoists vi.mock, but importing ElMessage is fine; the mocked module returns object with actual except ElMessage. In test, use vi.mocked(ElMessage.error). However ElMessage is object with functions. Need ensure type. Could just import { ElMessage } from 'element-plus', then vi.mocked(ElMessage.error). Works if vi.mock hoisted. But note vi.mock('element-plus', async importOriginal) may cause circular? We also mount with plugins: [ElementPlus] default. If we mock entire element-plus, default export may not include plugin? We use async importOriginal and spread actual, so actual default is there. Good.

However, element-plus exports ElMessage as function/object type; vi.mocked may handle.

Need control confirmDanger. Import after vi.mock? Since vi.mock hoisted, import will be mocked.

Need create makeAttachment function.

Need mount helper attachTo document.body, global plugins [ElementPlus]. The component may use v-loading? We'll avoid directives. Hidden input type file.

Need trigger file input change. In jsdom, File not available? We can use new File([...], 'report.pdf', { type: 'application/pdf' }) maybe Node 22 has File? Vitest/jsdom with Node 22 has global File. But we can avoid actual File by setting input.files? We need set FileList maybe. Simpler: call component VM's handler? Could access component vm? In script setup functions not exposed? They are exposed? In `<script setup>`, functions are not automatically exposed unless defineExpose. But we can trigger DOM change with a File object. Use new File available? If not, can create via Object.defineProperty with files array? Vue Test Utils can set element.files? For input type file, we can set files via Object.defineProperty(input.element, 'files', { value: [file] }) then trigger change. But input is hidden and accessible via data-testid. We don't need huge File; but uploadProjectAttachment mocked so actual content irrelevant. But file object must be instance of File? upload function passes event target files to list; event code uses input.files. We can set input.files with a File-like object casted as File. Need define property.

Alternative directly trigger change and let Event with target files empty? We can create DataTransfer? Maybe not.

Could in test call wrapper.find('input[type="file"]').setValue()? Vue Test Utils supports setValue on file input? In jsdom maybe not. We can use element.files = [file] as unknown as FileList; defineProperty. We'll write helper:

function selectFile(wrapper, name='附件.pdf') {
  const input = wrapper.find('input[type="file"]');
  const file = new File(['content'], name, { type: 'application/pdf' });
  Object.defineProperty(input.element, 'files', {
    value: [file],
    configurable: true,
  });
  void input.trigger('change');
}

But `input.trigger` returns Promise. Await.

Upload function immediately `await uploadProjectAttachment`; after triggering, await flushPromises.

Need confirmDanger mocking. In beforeEach reset. In delete confirm flow, after click on delete, confirmDanger returns Promise<boolean>; with true, then delete. Need await flushPromises. Need locate delete button. But Element Plus table buttons in rows. Use data-testid.

Component template will have:
<el-button link type="primary" size="small" data-testid="attachment-download" @click="download(att)">下载</el-button>
<el-button v-if="canUpload" link type="danger" size="small" data-testid="attachment-delete" @click="deleteAttachment(att)">删除</el-button>
For upload button data-testid="attachment-upload" type primary @click="triggerFileSelect".

Need hidden input data-testid="attachment-file-input". Not rendered visible? type=file hidden.

Need loading skeleton with data-testid.

We also need maybe error handling with retry. For tests not required but fine.

Let's design ProjectAttachments.vue:

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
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

const props = defineProps<{ projectId: string | number }>();

const loading = ref(true);
const error = ref('');
const attachments = ref<ProjectAttachment[]>([]);
const canUpload = ref(false);
const uploading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const allowedExtensions = [
  '.jpg','.jpeg','.png','.gif','.webp','.pdf','.txt','.doc','.docx','.xls','.xlsx','.ppt','.pptx','.mp4','.zip',
];

const accept = allowedExtensions.join(',');
const loadingText = computed(() => (uploading.value ? '正在上传…' : ''));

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
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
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

async function handleDelete(attachment: ProjectAttachment): Promise<void> {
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

function handleDownload(attachment: ProjectAttachment): void {
  downloadProjectAttachment(props.projectId, attachment.id);
}

onMounted(() => {
  void load();
});
</script>

Template:
<section class="plane-card project-attachments">
<div class="project-attachments-head">
  <el-button v-if="canUpload" type="primary" :loading="uploading" :disabled="uploading" data-testid="attachment-upload" @click="openFilePicker">上传附件</el-button>
  <input ref=fileInput type=file data-testid=attachment-file-input :accept=accept class=project-attachment-file-input @change=handleFileChange tabindex="-1" aria-hidden="true" />
  <p class=project-attachments-tip>支持图片、PDF、Office 文档、TXT、ZIP、MP4；普通文件不超过 20MB，视频不超过 100MB</p>
</div>
<el-skeleton v-if="loading" :rows="4" animated />
<div v-else-if="error" class=project-attachments-state>
  <el-alert type=error title=加载失败 :description=error show-icon :closable=false />
  <el-button type=primary @click=load>重试</el-button>
</div>
<div v-else-if="attachments.length === 0" class=project-attachments-empty>
  <el-empty description="暂无附件" />
</div>
<el-table v-else :data=attachments data-testid=project-attachment-table>...
columns:
文件名 min-width 220 show-overflow-tooltip
大小 width 100
上传人 width 120
上传时间 width 180
操作 width 140 -> if canUpload show delete plus download always. Download always.
</el-table>
</section>

Need tip maybe only if canUpload? fine. Could display upload button only if can_upload, but tip maybe always. Not violating.

Need use CSS variables, no hardcoded colors. Define styles. maybe `.project-attachment-file-input { display: none; }`.

Need if upload file selected but canUpload false shouldn't happen; input hidden maybe still focus? not issue.

Need careful ElMessage in component import and test. In tests when mounting with plugins ElementPlus (actual) plus we mock element-plus? Wait in ProjectAttachments.spec, if we vi.mock('element-plus', async importOriginal) and return actual except ElMessage, then default plugin is actual. We mount with plugins: [ElementPlus]. So both actual components and mocked ElMessage. Component's import ElMessage comes from mocked module object which is our mocked ElMessage. Good.

But there is a subtlety: vi.mock('element-plus') hoisted but import ElementPlus from 'element-plus' also hoisted? It will import the mocked module. But our mock returns actual default. Good.

Need also mock confirmDanger: import confirmDanger from '../../utils/confirm'. In vi.mock, path relative to spec file: views/projects -> ../../utils/confirm. yes.

Potential issue: ElementPlus full components include ElSkeleton, ElTable etc. fine.

Need test cases for ProjectAttachments as per spec. We'll implement.

Need determine `ProjectAttachment` type import from mocked module? Since vi.mock factory returns only functions, not types. But types are erased; import type ProjectAttachment is okay, no runtime. However import { type ProjectAttachment } from '../../api/projects' may still produce no runtime. Good.

But in vi.mock factory we don't include `ProjectAttachment` runtime; types don't exist runtime. Fine.

Need ensure the actual component import from projects.ts includes functions and types; mocking returns functions. Actual component also imports type; okay.

Now ProjectDetailView.vue modifications. Need update import list: import ProjectAttachments from './ProjectAttachments.vue'; We add.

activeTab ref type includes 'attachments'. init and handle include attachments. In template add tab pane after gantt? spec says end. We'll add after gantt. The form interactions unaffected.

Need update ProjectDetailView.spec. We need add mock path handling for attachments in beforeEach. Could append tests at end. But before adding tests, modify mockedGet implementation to handle path.endsWith('/attachments') return attachments response. But existing test file has variable names? We'll add `let attachmentItems: Array<Record<string, unknown>>; let canUpload: boolean; let attachmentError: unknown;` and set before. Then in mock implementation:

if (path.endsWith('/attachments')) {
  if (attachmentError) throw attachmentError;
  return { items: attachmentItems, can_upload: canUpload };
}

Important order: check tasks/status-logs first then attachments before fallback project? Put attachments before fallback but after tasks/status. Since project path '/projects/1' does not end with '/attachments'. Good.

But the test `404 显示项目不存在...` sets projectError notFoundError; in load, Promise.allSettled invokes getProject('/projects/1') then listProjectTasks('/projects/1/tasks') then logs. no attachments loaded because tab not attachments. OK.

Need add import? not needed.

Append new describe at end of file? Existing describe ends. We can append separate describe after. But all `mountedWrappers` setup still applies. We can append inside file after existing describe or within? Since `beforeEach` top-level applies to all tests. We can add new `describe('ProjectDetailView attachments tab', () => { ... })` after first describe. Need not alter existing tests.

In new tests:
- `?tab=attachments 直达附件页签`: routerMocks.routeQuery = { tab: 'attachments' }; projectResponse normal; attachmentItems maybe one; canUpload false. mountView(); await flushPromises(); expect active tab text 附件, and wrapper.findComponent(ProjectAttachments).exists() true? Need import ProjectAttachments? We can import component from './ProjectAttachments.vue'. But this component is mocked? Not. We can import. Or just check wrapper.find('.project-attachment-table').exists() maybe. Better use findComponent(ProjectAttachments). Import.

But we need not import more types? Add `import ProjectAttachments from './ProjectAttachments.vue';`. Since component will use API projects etc. But because we mocked get client, list load okay. However ProjectAttachments.spec mocks projects API; in ProjectDetailView.spec we don't. The imported ProjectAttachments component uses actual projects.ts functions, which use get mock. Good.

- `点击附件页签更新 URL query`: default route query; mountView await flushPromises; switchTab(wrapper, 'attachments'); But `switchTab` finds ElTabs and emits tab-change; then flushPromises. It should update router. But does el-tabs v-model update to attachments? In test, emitting tab-change doesn't automatically set v-model? In current tests, they emit `tab-change` only; handleTabChange sets activeTab. Good. So after switchTab, ProjectAttachments mounts and loads. Check routerMocks.replace called with { query:{ tab:'attachments'}}. Good. We don't need assert component render.

Need ensure `switchTab` helper can find ElTabs when activeTab already? Yes.

Potential issue when `routerMocks.routeQuery` object is same reference; beforeEach set `routerMocks.routeQuery = {}`. Good.

Need update `switchTab` maybe accepts name string and using wrapper.findComponent({ name: 'ElTabs' }).vm.$emit. Fine for attachments.

Now need consider `ProjectAttachments` component loading list when mounted during ProjectDetailView spec. Mocked get returns attachmentItems. But actual API `listProjectAttachments` normalizes response because actual function uses `asRecordList(response.items)`. response.items from mock is Array<Record>. Good. But in ProjectDetailView.spec, we import actual `listProjectAttachments`? Not directly. Component import actual API. The actual API function calls `get<{ items: unknown; can_upload: unknown }>`, mocked get returns object; works.

Need modify ProjectDetailView.spec's mockedGet implementation to support attachments; but note actual `getProject` path '/projects/1' and `listProjectStatusLogs` path '/projects/1/status-logs'. path.endsWith('/attachments') won't catch. Good.

Now, ensure the new ProjectAttachments tests don't accidentally use `ElementPlus` default mocked module? We'll craft carefully.

Let's write ProjectAttachments.spec.

Need maybe use `vi.mock('../../api/projects')` before imports. But because `import { deleteProjectAttachment } from '../../api/projects'` after vi.mock declared, it's fine. But vi.mock factory can't reference variables. We need actual imports after hoisted.

Potential TS issue: vi.mocked(listProjectAttachments).mockResolvedValue({ ... }). However listProjectAttachments is imported function typed with return Promise<ProjectAttachmentListResponse>. vi.mocked returns MockedFunction. Good. Need cast types.

We also need mock `ElementPlus` partially. But we import ElementPlus default before mock? Actually code order:

import { afterEach, ... } from 'vitest';
...
import ElementPlus from 'element-plus';
import ProjectAttachments from './ProjectAttachments.vue';
import { ElMessage } from 'element-plus';
import { ... } from '../../api/projects';

vi.mock('../../api/projects', () => { ... });
vi.mock('../../utils/confirm', () => { ... });
vi.mock('element-plus', async (importOriginal) => { ... });

This is okay; vi.mock hoisted top, imports get mocked.

But if vi.mock('element-plus') returns an object with default actual, then import ElementPlus default works. `ElMessage` is mocked. Great.

But `vi.mock('element-plus', async (importOriginal) => { ... })` factory uses `importOriginal`. Vitest allows async. Good.

Potential issue: actual `ElementPlus` plugin requires entire element-plus module. Since factory returns spread actual, default property preserved. Fine.

Need clear mocks in beforeEach:
vi.clearAllMocks();
vi.mocked(listProjectAttachments).mockReset();
vi.mocked(uploadProjectAttachment).mockReset();
...
vi.mocked(ElMessage.success).mockReset(); etc.
But mockReset on functions. confirmDanger mock reset. Set default implementations? In each test manually.

Need afterEach unmount wrappers and document.body.innerHTML.

Mount:
function mountComponent() {
  const wrapper = mount(ProjectAttachments, {
    props: { projectId: '1' },
    attachTo: document.body,
    global: { plugins: [ElementPlus] },
  });
  wrappers.push(wrapper);
  return wrapper;
}

But note if `ElementPlus` default from mocked module is actual function maybe type. okay.

Before each set default list response maybe `{ items: [], can_upload: false }`.

Need makeAttachment:
function makeAttachment(overrides: Partial<ProjectAttachment> = {}): ProjectAttachment {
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

Need tests:
1. render list:
listProjectAttachments.mockResolvedValue({ items:[makeAttachment(), makeAttachment({id:2, original_name:'测试报告.xlsx', size:15360, uploaded_by_name:'张三'})], can_upload:false });
mount, await flushPromises.
Expect rows length 2. For size display, 2,048,576 -> `2.0 MB`. 15360 -> `15 KB` (Math.max(1, Math.round(15360/1024)) = 15). Use wrapper.text() contains names, uploader, time maybe. expect table text contains.
Could use `.find('[data-testid="project-attachment-table"]')` exists.

2 empty list.
3 can_upload true upload button exists.
4 false no button.
5 true delete button with one row.
6 false no delete.
7 click download calls downloadProjectAttachment with args. Need trigger click on first download button. `wrapper.find('[data-testid="attachment-download"]')`. In Element Plus button link inside table; trigger('click'). Then expect mock called with('1',1) maybe projectId string '1'. 
8 delete confirm true:
confirmDanger.mockResolvedValue(true); deleteProjectAttachment.mockResolvedValue({id:1,deleted:true}); list first resolve items one. mount; flush; trigger click on delete; await flushPromises; expect confirmDanger called; expect deleteProjectAttachment called with('1', 1); expect listProjectAttachments toHaveBeenCalledTimes(2) (initial + refresh). But confirmDanger returns Promise, need await. We'll await flushPromises perhaps multiple.
9 cancel false: confirmDanger.mockResolvedValue(false); trigger delete; await flushPromises; expect deleteProjectAttachment not called.
10 upload success refresh:
uploadProjectAttachment.mockResolvedValue(makeAttachment()); listProjectAttachments first resolve empty, then maybe after refresh resolve? We can set listProjectAttachments mockResolvedValue({items:[],can_upload:true}) so both initial and refresh return empty. But need assert list called twice. Mount, set file, trigger change, await flushPromises. Check upload called with '1', File. Check list called twice. But after upload, handleFileChange awaits load; list mock returns empty. fine. `ElMessage.success` called.
Need create file. We can use `new File(['content'], '报告.pdf', { type: 'application/pdf' })`. But Node/jsdom supports. If not, we can define. We'll assume available. Could fallback helper:
function makeFile(name: string): File {
  return new File(['file content'], name, { type: 'application/pdf' });
}
11 upload failure:
uploadProjectAttachment.mockRejectedValue(new ApiError({code:'FILE_TYPE_NOT_ALLOWED', message:'文件类型不允许', status:415}));
list returns can_upload true. mount. select file. await flushPromises. expect ElMessage.error called with '文件类型不允许'. Need import ElMessage from element-plus (mocked). Since ElementPlus plugin may also import but component import uses mocked. We'll use vi.mocked(ElMessage.error). Good.

Potential issue: `ElMessage` from element-plus may be a function not an object? But yes object with success/error methods. vi.mocked works.

Need ensure `vi.clearAllMocks()` doesn't reset implementations from `mockResolvedValue`? It does clear calls and maybe implementations? `clearAllMocks` clears calls but not implementations; however `mockReset` in beforeEach will. We'll call `vi.clearAllMocks()` plus `mockReset` for specific mocks. Good.

Potential issue with `vi.mock('../../api/projects')` factory returns no `ProjectAttachmentListResponse` type, but import type isn't runtime. okay.

Need test `ElementPlus` actual plugin. In component `ElMessage` import from element-plus, but because in spec `vi.mock('element-plus', ...)` returns actual module plus mocked `ElMessage`, component gets mocked ElMessage. Good.

Now update ProjectDetailView.spec, we need maybe mock utils/confirm? Not necessary for existing tests? Existing tests don't trigger delete/remove? Actually existing tests only check button presence and tab. They don't click remove. So fine. But `ProjectDetailView` imports confirmDanger actual; no call in these tests.

Need ensure in ProjectDetailView.spec, when mounting with ElementPlus, the `ProjectAttachments` child (if attachments loaded in new tests) imports confirmDanger actual; not mocked in this spec. But we don't trigger deletion, so no call. Fine.

Potential issue: actual ProjectAttachments component imports `ElMessage` from element-plus. In ProjectDetailView.spec, we don't mock element-plus. That's fine.

Need update ProjectDetailView.vue import of ProjectAttachments. Fine.

Need comply with "No window.prompt/confirm/alert" - we use confirmDanger and ElMessage. Good.

Need not modify aside attribute panel. We only add tab.

Need maybe ensure `ProjectAttachments.vue` has data-testid consistent.

Potential TypeScript issues:
- `fileInput.value?.click()` with ref<HTMLInputElement | null>. Fine.
- Input `aria-hidden="true"` and `tabindex="-1"`; hidden via CSS.
- `input.files?.[0]` type File | null. If `input.files` is FileList. fine.
- `accept` computed? We defined const accept = allowedExtensions.join(','); template `:accept="accept"`.
- `loading` skeleton and error state. Good.
- `messageOf` catches ApiError. Good.

Potential lint issue: no `any`. Fine.

Need in ProjectAttachments template maybe `v-loading` not used. no directive issue.

Need avoid hard-coded colors in CSS; use token vars.

Need use `data-testid` and classes. Good.

Need maybe add `project-attachments-empty` class. good.

Now compose full file for projects.ts. It will be long. We must include existing content exactly plus additions. We should not miss any existing functions. We can copy from provided existing file, modify import line and append attachment functions at end. Need be careful not to alter existing behavior. We'll produce.

Let's review existing projects.ts import line currently:
import { get, patch, post, del, put } from './client';
We need add postForm. So `import { del, get, patch, post, postForm, put } from './client';` alphabetical maybe lint not enforced.
No other changes required maybe.

Append after listProjectOptions at end:

export interface ProjectAttachment ...
...
downloadProjectAttachment.

Need ensure function names don't conflict with existing exports in .d.ts? There is no ProjectAttachment. fine.

Now appending at end after listProjectOptions means `normalizeProjectOption` etc continue. Fine.

Now ProjectDetailView.vue full file. We'll modify script import, activeTab union, init, handle, add import ProjectAttachments and template.

Need include ProjectAttachments import after ProjectGantt maybe:

import ProjectGantt from './ProjectGantt.vue';
import ProjectAttachments from './ProjectAttachments.vue';

Potential lint order? Alphabetical not required.

Modify type union:
const activeTab = ref<'overview' | 'tasks' | 'members' | 'gantt' | 'attachments'>('overview');

initTabFromQuery:
if (tab === 'tasks' || tab === 'members' || tab === 'gantt' || tab === 'attachments') {
 activeTab.value = tab;
}

handleTabChange:
if (value !== 'overview' && value !== 'tasks' && value !== 'members' && value !== 'gantt' && value !== 'attachments') return;

Template after gantt tab:

            <el-tab-pane label="附件" name="attachments">
              <div v-if="activeTab === 'attachments'" class="project-tab-panel">
                <ProjectAttachments :project-id="projectId" />
              </div>
            </el-tab-pane>

Need no other changes. Perhaps activeTab type union in function `switch` not.

Now ProjectDetailView.spec full file. We need modify import (add ProjectAttachments), variable sets, mock implementation, new describe. Let's plan exactly.

At top import:
import ProjectDetailView from './ProjectDetailView.vue';
import ProjectAttachments from './ProjectAttachments.vue';
...

Already imported `get` from client. OK.

Add variables after statusLogError?:
let attachmentItems: Array<Record<string, unknown>>;
let canUpload: boolean;
let attachmentError: unknown;

In beforeEach after statusLogError = null:
attachmentItems = [];
canUpload = false;
attachmentError = null;

Mock implementation add:
    if (path.endsWith('/attachments')) {
      if (attachmentError) throw attachmentError;
      return { items: attachmentItems, can_upload: canUpload };
    }

Need ensure before projectError fallback. Place after status-logs, before if(projectError). But note path '/projects/1/attachments' not endsWith tasks/logs, so okay. However path '/projects/1' also? no. fine.

At end after existing describe, add:

describe('ProjectDetailView attachments tab', () => {
  it('?tab=attachments 直达附件页签', async () => {
    routerMocks.routeQuery = { tab: 'attachments' };
    attachmentItems = [{ ...makeProjectAttachment() }]; // Need define helper or inline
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

Need define inline project attachment object. Could define top-level function `makeProjectAttachment` near makeStatusLog. It's not imported type? We can just use inline. But need Record<string, unknown>. We'll add function:

function makeProjectAttachment(overrides: Record<string, unknown> = {}): Record<string, unknown> {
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

Need add near makeStatusLog. Good.

Need ensure existing tests unaffected.

Potential issue: In new `?tab=attachments` test, `projectResponse` default from beforeEach, but route query tab attachments. `initTabFromQuery` sets activeTab attachments. On mount, load() fetches detail etc. Template renders tabs; activeTab attachments. But the tab pane is rendered? Since activeTab value is attachments before mount, yes. ProjectAttachments mounts and onMounted load, calls listProjectAttachments uses mocked get. We need wait flushPromises after mount; should load. Good. `wrapper.findComponent(ProjectAttachments).exists()` should true. The ProjectAttachments component may be named? Imported component in parent is used, findComponent by component object works.

Need `attachmentItems` set before mount. yes.

Potential issue: mock get path matching: path.endsWith('/attachments') returns `{ items: attachmentItems, can_upload }`. The actual `listProjectAttachments` response type expects unknown but fine. It normalizes. Good.

Now, ProjectAttachments.spec, do we need to mock `element-plus`? We need to test ElMessage.error call. If not mocked, actual ElMessage might attempt DOM. Better mock. But we also use ElementPlus plugin actual. Let's craft mock:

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

But `ElMessage` actual may have `success` function and maybe `error` function. We override only those. Component only calls those. Fine.

Need if ElementPlus default export `actual.default` preserved. good.

Need maybe TS complains `vi.mock('element-plus', async (importOriginal) => { ... actual ... })` because actual type doesn't have ElMessage? no issues.

Now in tests, import { ElMessage } from 'element-plus'; vi.mocked(ElMessage.error) maybe ElMessage type has error method. Good.

Need handle `confirmDanger` mock. Since vi.mock factory returns `{ confirmDanger: vi.fn() }`, import in test from mocked module is a Mock. We can `const mockedConfirmDanger = vi.mocked(confirmDanger);`. Good.

Potential issue: We call `vi.mocked(confirmDanger).mockResolvedValue(false)`. Since confirmDanger is `Mock<...>` maybe. fine.

Need afterEach wrappers unmounted. Use array.

Let's write ProjectAttachments.spec.

Pseudo:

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

const mockedList = vi.mocked(listProjectAttachments);
...
const mockedElMessageError = vi.mocked(ElMessage.error); maybe but after vi.mock, ElMessage is object. Vi.mocked can wrap.

let wrappers: ReturnType<typeof mount>[] = [];

function makeAttachment(...) ...

function mountComponent() {
  const wrapper = mount(ProjectAttachments, {
    props: { projectId: '1' },
    attachTo: document.body,
    global: { plugins: [ElementPlus] },
  });
  wrappers.push(wrapper);
  return wrapper;
}

async function selectFile(wrapper, name='报告.pdf') {
  const input = wrapper.find('input[type="file"]');
  const file = new File(['content'], name, { type: 'application/pdf' });
  Object.defineProperty(input.element, 'files', {
    value: [file],
    configurable: true,
  });
  await input.trigger('change');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockReset();
  ...
  vi.mocked(confirmDanger).mockReset();
  vi.mocked(ElMessage.success).mockReset();
  vi.mocked(ElMessage.error).mockReset();
  mockedList.mockResolvedValue({ items: [], can_upload: false });
});

afterEach(() => { wrappers unmount; document.body.innerHTML = ''; });

Then tests.

Potential issue: `vi.clearAllMocks()` before `mockReset` and `mockResolvedValue`. clearAll doesn't clear implementation; mockReset sets implementation undefined, then mockResolvedValue sets default. fine.

Let's ensure test `渲染附件列表`:
```
mockedList.mockResolvedValue({
  items: [
    makeAttachment({ size: 2048576 }), 
    makeAttachment({ id:2, original_name:'测试报告.xlsx', size:15360, uploaded_by_name:'张三', created_at:'2026-12-15T09:00:00.000Z' })
  ],
  can_upload: false,
});
const wrapper = mountComponent();
await flushPromises();
const rows = wrapper.findAll('.project-attachment-table tbody tr');
expect(rows).toHaveLength(2);
expect(wrapper.text()).toContain('设计文档.pdf');
expect(wrapper.text()).toContain('测试报告.xlsx');
expect(wrapper.text()).toContain('2.0 MB'); // 2.0? 2048576/1048576=1.953125.toFixed(1)='2.0'
expect(wrapper.text()).toContain('15 KB');
expect(wrapper.text()).toContain('郑雅琴');
expect(wrapper.text()).toContain('张三');
```
Maybe Text `2.0 MB` with Element Plus sometimes has no spaces? template literal `${...} MB` yes.

For time display, `formatDateTime` using Asia/Shanghai: 2026-12-15T08:30Z -> 16:30. But test not check.

Empty list: `mockedList.mockResolvedValue({ items: [], can_upload:false }); ... expect(wrapper.find('.project-attachments-empty').exists()).toBe(true); expect(wrapper.text()).toContain('暂无附件');`
Can upload true: `mockResolvedValue({ items:[], can_upload:true }); expect button exists`.
False: no button.
Delete button visible true: `items:[makeAttachment()], can_upload:true`; expect delete button exists.
False no delete.
Download:
`mockedList.mockResolvedValue({ items:[makeAttachment()], can_upload:false }); const wrapper = mountComponent(); await flushPromises(); const download = wrapper.find('[data-testid="attachment-download"]'); expect exists; await download.trigger('click'); expect(mockedDownload).toHaveBeenCalledWith('1', 1);`
Delete confirmed:
```
mockedList.mockResolvedValue({ items:[makeAttachment()], can_upload:true });
mockedConfirm.mockResolvedValue(true);
mockedDelete.mockResolvedValue({ id:1, deleted:true });
const wrapper = mountComponent(); await flushPromises();
await wrapper.find('[data-testid="attachment-delete"]').trigger('click');
await flushPromises();
await flushPromises();
expect(mockedConfirm).toHaveBeenCalledWith('确认删除附件「设计文档.pdf」？删除后不可恢复。', { title:'删除附件', confirmText:'删除' });
expect(mockedDelete).toHaveBeenCalledWith('1', 1);
expect(mockedList).toHaveBeenCalledTimes(2);
expect(mockedElMessageSuccess).toHaveBeenCalledWith('附件已删除');
```
Need maybe `mockedConfirm` variable:
const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedDelete = vi.mocked(deleteProjectAttachment); etc.

Delete cancel:
`mockedConfirm.mockResolvedValue(false); ... await delete.trigger; await flushPromises(); expect(mockedDelete).not.toHaveBeenCalled();`
Upload success:
`mockedList.mockResolvedValue({ items:[], can_upload:true }); mockedUpload.mockResolvedValue(makeAttachment()); const wrapper = mountComponent(); await flushPromises(); await selectFile(wrapper); expect(mockedUpload).toHaveBeenCalledWith('1', expect.any(File)); expect(mockedList).toHaveBeenCalledTimes(2); expect(mockedElMessageSuccess).toHaveBeenCalledWith('附件已上传');`
But `expect.any(File)` type okay. ProjectId prop string '1'. good.
Upload failure:
`mockedUpload.mockRejectedValue(new ApiError({ code:'FILE_TYPE_NOT_ALLOWED', message:'文件类型不允许', status:415 })); ... await selectFile; expect(mockedElMessageError).toHaveBeenCalledWith('文件类型不允许'); expect(mockedList).toHaveBeenCalledTimes(1);` (initial only).

Need potential issue: `selectFile` after triggering change, `input.value = ''` creates dispatch but no event. fine.

Need test for upload failed also button loading? not needed.

Now ensure `ProjectAttachments.vue` uses actual `File` type in catch message. Fine.

Potential issue: `formatSize` with size 0: Math.max(1, Math.round(0/1024)) = 1 KB. backend allows empty text/plain in frontend maybe displays 1 KB. Fine.

Potential issue: `accept` includes .rar/.7z/.avi/.mov? Backend allowed only 14 types and no rar/7z/avi/mov. We should match backend allowed types. FileUploader had .rar etc but backend whitelist in spec only 14. For project attachment upload, we should use allowed extensions matching backend: `.jpg,.jpeg,.png,.gif,.webp,.pdf,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.zip`. Good. Note backend also allows mime application/msword for .doc, application/pdf etc. fine. We don't include .rar/.7z etc.

Need maybe include `video/mp4` extension. Good.

Now `ProjectAttachments.vue` styles need use tokens. We'll define. There may be no token names? Existing files use `--space-4`, `--radius-lg`, `--surface`, `--border`, `--fg`, `--muted`, `--accent`, `--state-danger`, `--state-success`, etc. We'll use those. For tip use `--muted`, font size `--text-xs`. Good.

Need ensure no hardcoded color in style. none.

Now consider `ElMessage` import in ProjectDetailView.vue existing. no issue.

Need output full files. Let's write.

But before final, let's think about any potential issues with TypeScript strict and tests.

ProjectAttachments.vue: `defineProps<{ projectId: string | number }>()`. In parent pass `:project-id="projectId"` where projectId is computed string. fine.

`allowedExtensions` array of strings. `const accept = allowedExtensions.join(',');` okay.

`loadingText` computed maybe unused -> lint noUnusedLocals? TypeScript might flag unused local? The project likely `vue-tsc` noUnusedLocals? The variable is unused if not used in template? We shouldn't define unused. I included `loadingText` accidentally. Let's remove `loadingText` to avoid lint/type issue. We don't need.

`handleFileChange`: `const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = '';` This is fine. If `event.target` null? Event target always but type EventTarget; assertion okay. We are allowed type assertion? We can use `instanceof` guard? Rule says no large assertion, but event.target as HTMLInputElement is common and small. Fine. Could use `if (!(event.target instanceof HTMLInputElement)) return;` more strict. Better avoid `as`? They disallow big assertions, not all. Existing code uses `event.target as HTMLInputElement` in FileUploader. So okay.

`handleDelete` uses `attachment.original_name`. fine.

`formatDateTime` uses `new Date(value)` existing code in ProjectDetailView uses new Date. Rule about frontend not new Date only applies Clock in API? Root says business code new Date through Clock. But existing frontend code uses new Date and dayjs; spec uses same. We'll follow existing. Not modify.

Potential issue: `ElMessage.success` in component with mocked element-plus: In ProjectAttachments.spec, vi.mock('element-plus') returns actual module except ElMessage. But `ProjectAttachments.vue` imports `ElMessage` from 'element-plus' and `ElementPlus` plugin? Fine.

But wait, we also imported `ElementPlus` from 'element-plus' in test. Because vi.mock hoisted, `ElementPlus` is actual default from mocked module. The component itself doesn't import ElementPlus default; only `ElMessage`. But mount global plugins uses our imported ElementPlus. Fine.

Potential issue: `vi.mocked(ElMessage.success)` where ElMessage is readonly? We can do `vi.mocked(ElMessage.success)`. If TypeScript complains that property success does not exist on mocked ElMessage? It exists. fine.

Need ensure `confirmDanger` from '@/utils/confirm' or relative? Existing ProjectDetailView uses `'../../utils/confirm'` from views/projects. For ProjectAttachments.vue in same dir, import relative `'../../utils/confirm'`. In spec vi.mock path `'../../utils/confirm'` from views/projects. correct.

Now ProjectDetailView.spec modifications. Need ensure we don't import `ProjectAttachment` type from api/projects because not necessary. We'll define record function. No type conflict.

Add `makeProjectAttachment` after makeStatusLog maybe:

function makeProjectAttachment(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return { id: 1, original_name: '设计文档.pdf', ... , ...overrides };
}

Need not conflict.

Add new describe at end. But note top-level `describe('ProjectDetailView', () => { ... })` ends before our new describe. Fine. All beforeEach/afterEach apply.

Need update mock `mockedGet.mockImplementation` in beforeEach. Let's ensure exact code with `if (path.endsWith('/attachments'))` before `if (projectError)`. The path for project detail `/projects/1` does not end with '/attachments'. Good.

Potential issue: `ProjectDetailView` load uses `Promise.allSettled([getProject(projectId.value), listProjectTasks(...), listProjectStatusLogs(...)])`; listProjectTasks now uses get path and listStatusLogs. The mock will catch `/tasks` and `/status-logs`. No `/attachments`. Good.

Now one thought: In ProjectDetailView.vue, we import ProjectAttachments but only use when activeTab attachments. This component will have `onMounted` asynchronous load. If the user navigates to attachments, `ProjectAttachments` mounts. Good.

Need maybe pass `:project-id="projectId"` not string? computed string. good.

Now full files.

Let’s begin composing projects.ts. Must ensure no missing existing. We copy and append. But it's long. Need avoid accidental changes. I'll write in final.

Let's draft API file maybe preserving all current content. We'll include import line changed. Append additions at end. Need ensure no duplicate `normalizeProjectOption` etc overwritten.

Now ProjectAttachments.vue full. Let's compose style carefully.

Script:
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
const accept = allowedExtensions.join(',');
...
</script>
```
Need `computed` not used. good.

Template:
```
<template>
  <section class="plane-card project-attachments">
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
      <el-alert type="error" title="加载失败" :description="error" show-icon :closable="false" />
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
      <el-table-column prop="original_name" label="文件名" min-width="220" show-overflow-tooltip />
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
            <el-button link type="primary" size="small" data-testid="attachment-download" @click="handleDownload(row)">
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
```
Note type of row in template default slot is any? In Vue templates, Element Plus table slot row type likely `any`. But template typechecking? We don't pass type; in template #default="{ row }" row is any. But TS strict no any? Template ts can be any from library; likely okay. Could avoid calling `formatSize(row.size)` if row unknown? But el-table columns typed maybe. Existing code uses same pattern in ProjectDetailView. fine.

Potential issue: in template `formatSize(row.size)` functions exposed? In script setup functions are available in template. yes.

Need `handleDownload(row)` row type maybe any. Fine.

CSS:
```
<style scoped>
.project-attachments {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.project-attachments-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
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
```
Should be okay. `--space-2` exists? likely. fine.

Need `plane-card` class already defined in parent scoped? The component has scoped CSS, but `plane-card` style is defined in ProjectDetailView scoped; scoped styles don't apply to child components. In ProjectAttachments, template root has class `plane-card` but no global style. Existing ProjectDetailView has `.plane-card` scoped, but child root gets parent's scope? Vue scoped CSS applies to child component root? Actually `scoped` style in parent does not style child component internals, but child root element has parent scope id? I think child component root element can receive parent scope, yes Vue scoped CSS applies to child root. Existing ProjectAttachments is child component, its root element might get parent's data-v, but safe? The root element of child component does get parent's scope attribute? I believe scoped CSS can affect child component root. But to be safe, ProjectAttachments can define its own `.plane-card` style? But then duplicate. However if parent scoped doesn't reach, the card may not have padding/background. Better avoid relying on parent scoped. We can define `.project-attachments` as card styles itself, not use plane-card class. Or keep `plane-card` class and define `.project-attachments` styles with padding/border/background too, same as parent `.plane-card`. But class `plane-card` alone without style not enough. Could add `.project-attachments { padding: var(--space-4); border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); ... }` and remove `plane-card`? We can use root `<section class="project-attachments">` no `plane-card`. The spec says plane-card structure. But class isn't required; we can replicate styling in `.project-attachments`. Better add these token styles. We'll not depend on parent scoped.

Let's alter template root: `<section class="project-attachments">` only. Then in style `.project-attachments { padding... }`. Good. Similarly in ProjectDetailView, no issue.

Update tip positions.

Now spec doesn't check `plane-card` class. fine.

Now add `project-attachments-head` maybe display flex wrap. At width 1280, within detail main. Fine.

Potential issue: hidden file input with `display:none` may not be focusable? fine.

Now ProjectAttachments.spec test. Need carefully write. Let's draft full file mental:

```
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
...
```
Will `vi.mocked(listProjectAttachments)` be allowed before `vi.mock`? We place after imports. Should be okay.

But note import before vi.mock? In ESM imports are hoisted and evaluated before code; but vi.mock declarations are also hoisted. At runtime, mocked module is used. `vi.mocked` on imported function will wrap the mock. fine.

`const mockedElMessageSuccess = vi.mocked(ElMessage.success);` After vi.mock. ElMessage is object with success mock. `vi.mocked` returns maybe `Mock<...>`. fine.

Helper:
```
function makeAttachment(overrides: Partial<ProjectAttachment> = {}): ProjectAttachment {
  return { id: 1, original_name: '设计文档.pdf', ..., ...overrides };
}
```
`Partial<ProjectAttachment>` okay.

`const mountedWrappers: ReturnType<typeof mount>[] = [];`

Mount:
```
function mountComponent() {
  const wrapper = mount(ProjectAttachments, {
    props: { projectId: '1' },
    attachTo: document.body,
    global: { plugins: [ElementPlus] },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}
```
Note attachTo document.body plus afterEach body.innerHTML = ''. fine.

`selectFile`:
```
async function selectFile(wrapper: ReturnType<typeof mount>, name = '报告.pdf') {
  const input = wrapper.find('input[type="file"]');
  const file = new File(['file'], name, { type: 'application/pdf' });
  Object.defineProperty(input.element, 'files', {
    value: [file],
    configurable: true,
  });
  await input.trigger('change');
  await flushPromises();
}
```
Potential issue: `File` global in test may not exist in jsdom. Vitest with happy-dom? They specified jsdom. JSDOM may not define File; in Node 20+ File is global. We'll assume. If not, could skip. But tests must pass locally.

BeforeEach:
```
beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjectAttachments.mockReset();
  mockedUploadProjectAttachment.mockReset();
  mockedDeleteProjectAttachment.mockReset();
  mockedDownloadProjectAttachment.mockReset();
  mockedConfirmDanger.mockReset();
  vi.mocked(ElMessage.success).mockReset();
  vi.mocked(ElMessage.error).mockReset();

  mockedListProjectAttachments.mockResolvedValue({ items: [], can_upload: false });
});
```
Need avoid `vi.mocked` inside beforeEach repeated okay.

AfterEach:
```
afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});
```

Tests:
1:
```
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
```
Note `wrapper.findAll('.project-attachment-table tbody tr')` may work because el-table renders `tbody`. Existing ProjectDetailView spec uses same. OK.

2:
```
it('空列表显示暂无附件', async () => {
  const wrapper = mountComponent();
  await flushPromises();
  expect(wrapper.find('.project-attachments-empty').exists()).toBe(true);
  expect(wrapper.text()).toContain('暂无附件');
});
```
3:
```
it('can_upload=true 显示上传按钮', async () => {
  mockedListProjectAttachments.mockResolvedValue({ items: [], can_upload: true });
  const wrapper = mountComponent(); await flushPromises();
  expect(wrapper.find('[data-testid="attachment-upload"]').exists()).toBe(true);
});
```
4 false no button.
5 true delete:
```
items:[makeAttachment()], can_upload true
expect delete exists
```
6 false no delete.

7 download:
```
mockedDownloadProjectAttachment.mockReturnValue(undefined); // actually function void maybe no return
...
await wrapper.find('[data-testid="attachment-download"]').trigger('click');
expect(mockedDownloadProjectAttachment).toHaveBeenCalledWith('1', 1);
```
Since downloadProjectAttachment mocked function typed `(projectId, attachmentId) => void`; `mockReturnValue` not needed. But `vi.mocked(...).mockImplementation(() => undefined)` maybe no. We don't set implementation; vi.fn default returns undefined. fine.

8 delete confirm true:
```
mockedListProjectAttachments.mockResolvedValue({ items: [makeAttachment()], can_upload: true });
mockedConfirmDanger.mockResolvedValue(true);
mockedDeleteProjectAttachment.mockResolvedValue({ id: 1, deleted: true });
const wrapper = mountComponent(); await flushPromises();
await wrapper.find('[data-testid="attachment-delete"]').trigger('click');
await flushPromises();
await flushPromises();
expect(mockedConfirmDanger).toHaveBeenCalledWith(
  '确认删除附件「设计文档.pdf」？删除后不可恢复。',
  { title: '删除附件', confirmText: '删除' },
);
expect(mockedDeleteProjectAttachment).toHaveBeenCalledWith('1', 1);
expect(mockedListProjectAttachments).toHaveBeenCalledTimes(2);
expect(vi.mocked(ElMessage.success)).toHaveBeenCalledWith('附件已删除');
```
Need maybe `await` the trigger promise. `trigger` returns Promise, so await.

Why two flush? one for confirmDanger promise microtask, then delete, then load. Could use `await flushPromises()` twice. fine.

9 cancel:
```
mockedConfirmDanger.mockResolvedValue(false);
...
expect(mockedDeleteProjectAttachment).not.toHaveBeenCalled();
```

10 upload:
```
mockedListProjectAttachments.mockResolvedValue({ items: [], can_upload: true });
mockedUploadProjectAttachment.mockResolvedValue(makeAttachment());
const wrapper = mountComponent(); await flushPromises();
await selectFile(wrapper);
expect(mockedUploadProjectAttachment).toHaveBeenCalledWith('1', expect.any(File));
expect(mockedListProjectAttachments).toHaveBeenCalledTimes(2);
expect(vi.mocked(ElMessage.success)).toHaveBeenCalledWith('附件已上传');
```
`expect.any(File)` may fail if File global absent. Could instead assert `expect(mockedUpload).toHaveBeenCalledTimes(1); expect(mockedUpload.mock.calls[0][0]).toBe('1'); expect(mockedUpload.mock.calls[0][1]).toBeInstanceOf(File);` same. But okay. To be safe, use `expect.any(File)` but if File undefined? `expect.any(File)` uses constructor. Fine.

11 upload failure:
```
mockedUploadProjectAttachment.mockRejectedValue(new ApiError({ code:'FILE_TYPE_NOT_ALLOWED', message:'文件类型不允许', status:415 }));
...
await selectFile(wrapper);
expect(vi.mocked(ElMessage.error)).toHaveBeenCalledWith('文件类型不允许');
expect(mockedListProjectAttachments).toHaveBeenCalledTimes(1);
```
Because after failure we don't reload. Good.

Potential issue: `mockedListProjectAttachments.mockResolvedValue({ items: [], can_upload: true })` set in beforeEach. In test 10/11, if we override before mount, good.

Now, one important issue: In `ProjectAttachments.vue`, the upload button has `v-if="canUpload"` and `:disabled="uploading"`. In test `can_upload=true` and empty list, `mockedList...` resolves canUpload true. Fine.

Now, possible issue: `ElMessage` mocked object in vi.mock('element-plus') may not update in component if the component imports `ElMessage` from 'element-plus' and module mock returns actual except ElMessage. The component import may be before vi.mock in the module graph? Vitest hoists. Should work.

Now, is `vi.mock('element-plus', async (importOriginal) => { ... })` factory allowed with `importOriginal<typeof import('element-plus')>()`? Yes. But TypeScript may complain about `ElMessage` mismatch because we spread actual ElMessage and override. Not issue.

Now, need ensure `ElementPlus` default import from mocked module has type. fine.

Now, ProjectDetailView.spec modifications. Let's write.

Existing import `import { ApiError, get } from '../../api/client';` and types. Add `import ProjectAttachments from './ProjectAttachments.vue';` after ProjectDetailView perhaps.

Add variable after statusLogError. Add makeProjectAttachment function after makeStatusLog. Modify beforeEach. Add new describe.

Let's ensure no existing test changes. We'll add function and variables; existing tests continue.

Potential issue: The new `makeProjectAttachment` uses same name as function in other spec? Not conflicting, different file. good.

In beforeEach, after existing mocks, add:
```
  attachmentItems = [];
  canUpload = false;
  attachmentError = null;
```
Mock implementation add attachments path. We also need ensure `canUpload` boolean not string. fine.

New describe at end:
```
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
```

Potential issue: In first test, `routeQuery` set before mount; `initTabFromQuery` reads routeQuery.tab. Good.

Potential issue: `wrapper.findComponent(ProjectAttachments).exists()` may require component has name? `findComponent` accepts component definition; imported component is same object used by parent? The parent imports `ProjectAttachments` and the spec imports same file. Should match. Good.

Potential issue: In first test, `wrapper.text()` may include `设计文档.pdf` from attachment table. Since we wait flushPromises after mount; ProjectAttachments onMounted load calls listProjectAttachments; actual function calls mocked get; mock returns attachmentItems. It then renders. Good.

Now ensure `mockedGet` for `/projects/1/attachments` not intercepted by `if(path.endsWith('/tasks'))` etc. no.

Now maybe `listProjectAttachments` actual function call uses `get<{ items: unknown; can_upload: unknown }>` which invokes mock with `options`? Our mock implementation only accepts path string; TypeScript signature `mockedGet.mockImplementation(async (path: string) => {...})` existing. It ignores options. fine.

Now, we need output no extra files. final will be JSON meta + 5 file blocks. We must ensure JSON status "DONE_WITH_CONCERNS" or "DONE". We have some concerns: `new Date` in frontend existing. Not relevant. Could status DONE. If any concern: using `new File` in test might fail if File unavailable? Node 22 has File. Fine. Maybe no concerns. But we should mention no.

Need self_review summarize DoD.

Let's craft self_review: "PRJ-09B 前端 DoD：已在 projects.ts 增加附件 API 及类型；详情页新增附件页签并支持 query 直达；ProjectAttachments 实现列表/上传/下载/删除与五态；新增测试覆盖规格用例，已有测试未改动；lint/typecheck/test/build 需运行确认。" We can't actually run. But status DONE_WITH_CONCERNS? Since cannot run checks. The instructions want status DONE|DONE_WITH_CONCERNS... We haven't run checks. Usually output status DONE? But if we cannot verify, maybe DONE_WITH_CONCERNS with concern "未在本地运行四项检查". But the system likely accepts. We can use DONE_WITH_CONCERNS and list concerns. But output wants status. We can choose DONE_WITH_CONCERNS due to not running tests. That's acceptable. Need be honest. But "DONE" maybe fine. We'll use DONE_WITH_CONCERNS: concern "未执行 pnpm lint/typecheck/test/build；File/FormData 在测试环境预期 Node22 已提供"。 Overall.

Need ensure JSON valid, no trailing comments.

Let's now compose files. We need be meticulous with full file content. Start with JSON.

Then <<<FILE path="apps/web/src/api/projects.ts">>> include full content. I'll copy existing and append.

Let's draft projects.ts content in final. Ensure line endings. We'll include modifications.

Now ProjectAttachments.vue.

Now ProjectAttachments.spec.

Now ProjectDetailView.vue.

Now ProjectDetailView.spec.

Let's ensure no accidental use of `any` in code. `confirmDanger` mock etc no any.

Potential check: In ProjectAttachments.spec, `vi.mocked(ElMessage.success).mockReset();` may fail TS because ElMessage.success is a function and vi.mocked expects a function maybe. It's fine. But if `ElMessage` type is an object rather than function? Let's check element-plus export `ElMessage` is a function with methods. `vi.mocked(ElMessage.success)` OK.

Potential issue: `vi.mock('element-plus')` returning actual spread including default; but `ElMessage` is a function, not object. We override with object. Component calls `ElMessage.success`. fine. But other Element Plus components may import other things from module. The plugin default still available. Good.

Potential issue: `Vi.mocked(ElMessage.success)` may be `Mock<...>` but `mockReset` works. fine.

Potential issue: `confirmDanger` import from '../../utils/confirm' but in `vi.mock` factory, the path must be same as import. yes.

Now, let's think about `ProjectAttachments.vue` using `ElMessage` from 'element-plus'; in production full import fine.

Potential `formatDateTime` date conversion with `new Date` is okay. But if backend returns UTC "2026-12-15T08:30:00.000Z", displayed `2026-12-15 16:30`. Tests don't check.

Potential `downloadProjectAttachment` in API uses window.open, tests mock function so no actual window. Good.

Potential upload button: `v-if="canUpload"` but after loading false. For `can_upload=true` empty list, view shows upload button plus empty. In empty test with `can_upload false`, no upload. good.

Potential `canUpload` computed? We use ref.

Potential issue with hidden file input `aria-hidden="true"` and `tabindex="-1"` but `display:none` impossible focus. fine.

Now one thing: The root rule says don't write data-testid for existing? Not relevant.

Now let's ensure ProjectDetailView.vue activeTab union type in `handleTabChange` no other places need update. Search in file for union or comparisons. We updated. Good.

Now update spec import path. In ProjectDetailView.spec, mock for client currently `vi.mock('../../api/client', async (importOriginal) => { const actual = await importOriginal<typeof import('../../api/client')>(); return { ...actual, get: vi.fn() }; });` Good. No need to mock `postForm` etc.

But now actual API projects.ts imports `postForm` from client. Since client mock only overrides get, actual postForm still present via spread actual. Good.

Now, in ProjectDetailView.spec, when ProjectAttachments mounts, it calls actual listProjectAttachments which uses `get`. get is mocked. fine.

Now, potential issue in `ProjectDetailView.spec` new tests: `routerMocks.replace` may have previous calls? beforeEach `vi.clearAllMocks()` clears calls. But `vi.clearAllMocks()` doesn't reset between each? It clears. Fine. In first new test, `mockedGet` calls and perhaps `routerMocks.replace` from initial `initTabFromQuery`? Ah `initTabFromQuery` doesn't call replace on initial. In handleTabChange, only when switching. So first test no replace. fine.

Now, possible issue: `switchTab` helper uses `wrapper.findComponent({ name: 'ElTabs' })`. When we call `switchTab(wrapper, 'attachments')`, handleTabChange sets activeTab to attachments, and then ProjectAttachments mounts and onMounted load. This load will call mocked get and `loader` may cause update. We await `flushPromises()`. good.

Now, `switchTab` emits 'tab-change' but doesn't update `v-model`; handleTabChange sets activeTab. good.

Now, one subtle point: In ProjectDetailView.vue, `activeTab` is `ref<...>('overview')`. When query tab attachments, `initTabFromQuery` called at setup, before `onMounted`. Good.

Now, need ensure `ProjectAttachments` child only mounts when `activeTab === 'attachments'`; the tab pane content has v-if. Good.

Now, let's write final.

Double-check API projects.ts appended functions after `listProjectOptions`. The `normalizeProjectAttachment` uses `toText` and `toNumber` defined earlier. Good.

Potential issue: `uploadProjectAttachment` uses `postForm<unknown>` but `postForm` imported from client; type unknown okay. The form data field name 'file' exactly. good.

Potential issue: `deleteProjectAttachment` uses `del<{ id: unknown; deleted: unknown }>` but actual `del` returns Promise<T>. If server returns 200, fine. If 204? not. good.

Potential issue: `downloadProjectAttachment` uses `window.open`; lint no restriction. Good.

Now, any need for `encodeURIComponent` for attachmentId? spec yes.

Now, check TypeScript strict: `asRecordList(row.deliverables)` etc existing. good.

Now, output file blocks.

Let's craft JSON now.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectAttachments.vue","apps/web/src/views/projects/ProjectAttachments.spec.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts"],"needs":[],"concerns":["未在本地实际执行 pnpm lint/typecheck/test/build，组件测试依赖 Node 22 自带的 File/FormData 全局对象。"],"self_review":"已按 PRJ-09B 前端要求追加附件 API、新增附件页签与组件，保留已有页面行为与测试用例；新增测试覆盖规格列出的 ProjectAttachments 用例及详情页附件页签用例。所有颜色使用 CSS 变量令牌，危险操作走 confirmDanger，错误提示走 ElMessage，未使用 window.prompt/confirm/alert。"}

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

async function handleDelete(attachment: ProjectAttachment): Promise<void> {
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

function handleDownload(attachment: ProjectAttachment): void {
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
  document.body.innerHTML = '';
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
  document.body.innerHTML = '';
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