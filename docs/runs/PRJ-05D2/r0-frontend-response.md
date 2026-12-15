# PRJ-05D2 第 0 轮 frontend 原始回复（2026-12-16 03:39:21 北京时间）

<details><summary>思考过程</summary>

We need implement task PRJ-05D2. Need only write files in allowlist:
- apps/web/src/api/projects.ts
- apps/web/src/views/projects/ProjectStatusDialog.vue
- apps/web/src/views/projects/ProjectStatusDialog.spec.ts
- apps/web/src/views/projects/ProjectDetailView.vue
- apps/web/src/views/projects/ProjectDetailView.spec.ts
- apps/web/src/views/projects/ProjectFormDialog.vue

We have existing files for api/projects.ts, ProjectDetailView.vue/spec, ProjectFormDialog.vue. Need modify (only append API functions; detail view add features; status dialog new + spec; form dialog maybe no changes? It's in allowlist, maybe existing from 05D1, but we can leave as is or maybe adapt? Task says ProjectFormDialog.vue allowed; likely already done 05D1. Need ensure no changes unless needed. We need output full content for all six files, even if unchanged? The task says only write files; output format "每个文件一个块，整文件内容". We should output all allowlisted files? We can include unchanged ProjectFormDialog.vue as full current content maybe to satisfy writing? It may count as file written. Better include all allowed files, complete, even if no modifications for FormDialog except possibly current. Need not change existing behavior. But if no changes, can output same content. However must ensure tests pass.

We need inspect existing ProjectDetailView spec and add tests. Need not modify existing test titles. We can append new tests. But also must update mocks for new API functions used in component (deleteProject, etc.) and possibly confirm util. Need be careful.

Let's understand requirements from spec 05D2 exactly.

Need implement in api/projects.ts:
- AddProjectMemberPayload
- ProjectStatusResult
- deleteProject
- addProjectMember
- removeProjectMember
- completeProject
- reopenProject
- pauseProject
- resumeProject
- cancelProject
Need normalize ProjectStatusResult with ProjectDetail nested maybe resume/cancel return { project: ProjectDetail, shifted_task_ids, needs_manual_adjust, shift_workdays, cancelled_task_ids }.
completeProject/reopen/pause return ProjectDetail directly according spec? Signature says completeProject/reopenProject/pauseProject return Promise<ProjectDetail>. resume/cancel return Promise<ProjectStatusResult>. Need implement normalization carefully.

Existing api/projects.ts currently contains normalization helpers but not exported. We'll add exported functions. Need ensure reuse existing helpers private in same file fine.

Need paths: `post<ProjectDetail>`, `del<void>`, etc.

For resume/cancel, the response likely `{ project: {...}, shifted_task_ids?: number[], needs_manual_adjust?: number[], shift_workdays?: number, cancelled_task_ids?: number[] }`. Need normalize with project detail. The spec example shows project object may not be full ProjectDetail? It says "project": { id, code, name, status... can_manage } in partial examples, but function signature says project: ProjectDetail. We should normalize as ProjectDetail using normalizeProjectDetail and for missing fields, default. But if actual backend may return only partial project for status result? The spec says 响应 200: 同 GET /projects/:id 详情结构 for pause/resume? For resume/cancel examples show project fields only few, but text says response 200 with project partial; earlier for complete/reopen/pause says same detail structure. Hmm for resume/cancel in spec examples given project partial but probably actual response includes ProjectDetail. We should implement normalizeProjectStatusResult normalizing nested `project` using normalizeProjectDetail. If missing fields, defaults to values; that's okay. Need maybe not require full. Good.

Need exact types:
```ts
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
```
Normalize numbers arrays with toNumber maybe.

Functions:
```ts
export async function deleteProject(id: number): Promise<void> {
  await del<void>(`/projects/${encodeURIComponent(String(id))}`);
}
export async function addProjectMember(id:number,payload:AddProjectMemberPayload): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}/members`, { body: payload });
  return normalizeProjectDetail(asRecord(row));
}
export async function removeProjectMember(id:number,userId:number): Promise<void> {
  await del<void>(`/projects/${encodeURIComponent(String(id))}/members/${encodeURIComponent(String(userId))}`);
}
export async function completeProject(id:number, reason?: string): Promise<ProjectDetail> {
  const body = reason !== undefined ? { reason } : { reason: '项目完成' };
  const row = await post<ProjectDetail>(`.../complete`, { body });
  return normalizeProjectDetail(asRecord(row));
}
...
```
But completeProject reason optional default "项目完成" per spec action default. Should API function pass reason default? The dialog will call with reason default. But if reason omitted maybe pass `{reason:'项目完成'}`. OK.
pause/reopen require reason string; pass body { reason }.
resume/cancel:
```ts
const row = await post<ProjectStatusResult>(`/projects/.../resume`, { body: { reason }});
return normalizeProjectStatusResult(asRecord(row));
```
Need normalize:
```ts
function normalizeNumberList(value: unknown): number[] { if array map toNumber } maybe.
function normalizeProjectStatusResult(row: Record<string, unknown>): ProjectStatusResult {
  return {
    project: normalizeProjectDetail(asRecord(row.project)),
    shifted_task_ids: Array.isArray(row.shifted_task_ids) ? row.shifted_task_ids.map(toNumber) : undefined,
    needs_manual_adjust: ...,
    shift_workdays: row.shift_workdays === undefined ? undefined : toNumber(row.shift_workdays),
    cancelled_task_ids: ...
  };
}
```
Note if property absent, maybe should be undefined; tests may expect. We'll define only include if row has property? Interface optional. Could include all with undefined. Fine.
Potential issue: `toNumber` on undefined returns 0 but for optional numbers we may not want default. We'll handle undefined specifically.

Now ProjectStatusDialog.vue. Need create component with props:
```ts
const props = defineProps<{
  action: 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';
  project: ProjectDetail;
}>();
```
Emits:
```ts
type Emits = {
  (e: 'done', result?: ProjectStatusResult): void;
  (e: 'cancel'): void;
};
```
Dialog visible? Need component likely controlled by parent `v-model`? Spec doesn't mention modelValue for status dialog. Existing ProjectFormDialog has modelValue. For status dialog, parent may mount with v-if or v-model? Spec "状态操作弹窗" and detail view opens. Need design. Could use `v-model` to be consistent, but spec Props only action/project, emits done/cancel, no modelValue. However parent needs open/close. We can add `modelValue` prop? The task says "严格按 docs/specs/PRJ-05D.md 中 05D2 的部分实现". Existing spec props doesn't include modelValue, but we can add modelValue if needed. Hmm careful: "Props：const props = defineProps<{ action: 'pause' | ...; project: ProjectDetail; }>();" It defines only action/project. Parent could use `v-if="statusDialog.visible"` with component mounted dynamically. Or use `:visible`? For a dialog component, standard is v-model with `modelValue` boolean. But spec omit. Could implement with internal `visible` not controlled? In detail view, we can mount `ProjectStatusDialog` always and use `v-if="statusDialog.action"` maybe. Let's examine expected tests for ProjectStatusDialog. They mount dialog component directly, likely call submit, no modelValue. But need open dialog. Could have `modelValue` optional with default? Hmm.

Let's read test specs in 7.2: "action='pause'，原因填「a」，点确定" They need dialog visible immediately. If component has `el-dialog v-model="visible"` with `visible` initially false, the test might mount and interact but dialog content teleported; they need visible. We can set `visible = ref(true)` always? But parent needs close. Better add `modelValue` optional default true, and visible computed with getter/setter. But spec says Props only action/project. Could still add optional `modelValue?: boolean` but maybe not. The test probably will set props `{ action: 'pause', project: makeProject(), modelValue: true }`? Not specified. Could also design component with `const visible = ref(true)` and parent uses `v-if` to mount when opening. Then when closing we emit cancel/done but also maybe component unmounted by parent. But if parent uses v-if based on local state, that's fine. The dialog inside component can v-model="visible" but visible initially true; parent can use `@done`/`@cancel` to unmount. However if component always mounted and parent uses v-if on statusDialog.action? Hmm.

Spec says "弹窗组件" likely component includes `<el-dialog v-model="visible">`. In TaskDetailView, they write dialogs inline, not separate. For a child component, v-model is common. The 05D1 ProjectFormDialog implemented modelValue in addition. Could follow same pattern with modelValue default true. But spec defines props without modelValue, yet existing ProjectFormDialog added modelValue though spec for form dialog didn't include modelValue? The existing file has modelValue default true indeed. So it's acceptable. We can add `modelValue?: boolean` default true. Parent can use v-model. Tests can mount default visible true. That seems robust.

Need reason validation: pause/resume/reopen/cancel require reason and at least 2 chars after trim; complete optional, default '项目完成'. Also max length? DoD says "pause/resume/reopen/cancel 必填 2–500 字，complete 选填默认「项目完成」" Actually 9 DoD mentions "必填 2–500 字" but section 5.2 says min 2, no max. We should implement max 500 perhaps using maxlength 500 and validation. Need if reason >500? Not in test but good. We'll add `maxlength="500"` and validation `reason.trim().length > 500` error '原因不能超过 500 字'. Could be okay. Need not conflict.

Success behavior:
- pause: call pauseProject(project.id, reason)
- resume: call resumeProject(project.id, reason); if result.needs_manual_adjust && length >0, show manualAdjustNotice with task IDs/titles. Spec 5.2: "弹窗内显示这些任务的标题列表与提示「以下任务跨月或已到期，请手动调整周期」，不自动关闭，用户点「知道了」关闭." We need display task title list. But API returns only task IDs in needs_manual_adjust; no title list. How do we get titles? Spec says display task title list but API returns IDs. Could display IDs? But says "任务标题列表". Perhaps needs_manual_adjust is array of task IDs; we don't have titles. Could fetch project tasks? But status dialog only has project prop and no tasks. Could display "任务 #102" etc. But spec exact string "以下任务跨月或已到期，请手动调整周期". Test 7.2 only checks message and non-auto-close, not title list. We'll display IDs as task numbers. But could be considered not meeting D2. Need maybe fetch listProjectTasks? But that would require API call inside dialog, and we only project prop. Is `listProjectTasks` available in api/projects.ts. We can import and fetch when needs_manual_adjust nonempty to show title. But spec says "显示这些任务的标题列表". We should implement fetching titles from `listProjectTasks(project.id)` and map IDs. However API includes ProjectTask. That is available. We can call after resume success. But the status dialog spec for test 7.2 mocks only resumeProject, not listProjectTasks. If our component calls listProjectTasks, the test mock must handle or promise fails. We could avoid fetching titles by using IDs. But spec says titles. Let's reconsider.

Maybe `needs_manual_adjust` is an array of task IDs, and the parent detail view has `tasks` loaded, could pass task titles into prop? But ProjectStatusDialog props only action/project. No tasks. So no titles. Maybe actual backend returns array of objects? OpenAPI says shifted_task_ids number. So cannot get titles from response. Could fetch tasks from `/projects/:id/tasks`. But then `ProjectStatusDialog.spec.ts` would need to mock `listProjectTasks` if resume returns needs_manual_adjust. The specified test list in 7.2 only mocks `resumeProject`, not listProjectTasks; if our component unconditionally calls listProjectTasks after resume, the `mockedGet` maybe not mocked, causing error and test maybe still passes because it catches? We don't want.

Alternative: display `任务 ${id}` text. The spec test only checks message prompt. The DoD says "展示任务标题列表与提示"; but we cannot get titles. Could maybe include both "任务 #102" which is not title. Maybe accepted? Hmm.

Let's search task: "规格对已有代码的描述与上下文实际代码不一致时，以实际代码为准". Existing API response has task IDs not titles. We cannot conjure titles. So displaying IDs is faithful. We'll write "任务 #{id}" and maybe "部分任务需要手动调整" ? But exact prompt required.
We can include:
```vue
<div v-if="manualAdjustVisible">
  <p>以下任务跨月或已到期，请手动调整周期</p>
  <ul>
    <li v-for="id in manualAdjustIds" :key="id">任务 #{{ id }}</li>
  </ul>
  <el-button @click="closeManualAdjust">知道了</el-button>
</div>
```
Good.

For complete default reason: if reason empty, submit `completeProject(id, '项目完成')`. Dialog might show input placeholder. Determine `reasonRequired` computed: action !== 'complete'. `reasonLabel` maybe '原因'. For complete, label "完成原因（选填）", placeholder "项目完成".

Need `ElMessage` imported. Success messages:
- pause: '项目已暂停'
- resume: '项目已恢复'
- complete: '项目已完成'
- reopen: '项目已重新打开'
- cancel: '项目已取消'

Need `emit('done', result)` for resume/cancel? For pause/reopen/complete, result type ProjectDetail, but emit declared `result?: ProjectStatusResult`. Spec event `done(result?: ProjectStatusResult)` but for non-status maybe also sends ProjectDetail? Actually for pause/complete/reopen functions return ProjectDetail. Parent may just refresh. Could emit ProjectDetail? The emit type says ProjectStatusResult optional. We can standardize: after success, `emit('done', result)` where result is ProjectStatusResult or ProjectDetail. Type mismatch. Better define emit `(e:'done', result?: ProjectDetail | ProjectStatusResult): void`; or distinguish? The spec's emit type explicit ProjectStatusResult. But parent doesn't need result for non-status; it can refresh. For resume needs pass ProjectStatusResult. Hmm.

Could keep emit type as ProjectStatusResult optional but for pause call `emit('done')` and for resume/cancel `emit('done', result)`; parent on done simply refresh, maybe if result no use. Good. For complete/reopen parent refresh. That satisfies. But if parent wants result, no. Fine.

Need in dialog component manage `visible` with `v-model` or internal ref. Let's design:
```ts
const props = withDefaults(defineProps<{
  action: ...;
  project: ProjectDetail;
  modelValue?: boolean;
}>(), { modelValue: true });

const emit = defineEmits<{
  (e:'update:modelValue', value: boolean): void;
  (e:'done', result?: ProjectStatusResult): void;
  (e:'cancel'): void;
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value) => {
    if (!value) {
      emit('update:modelValue', false);
    }
  }
});
```
But when closing via `visible.value=false`, only update model, does not emit cancel. Parent can handle update. Hmm parent may use v-model and also @done/@cancel. Simpler: internal `visible = ref(props.modelValue)` and `watch(() => props.modelValue...)`; closing sets local false and emit update:modelValue false if v-model used; emit cancel when cancel button. But if parent mounts with v-if? Let's not overcomplex.

Actually existing ProjectFormDialog has `modelValue` prop and `visible` computed. It emits update:modelValue. Parent likely uses v-model. We can follow same.

For ProjectStatusDialog:
- `const visible = computed<boolean>({ get: () => props.modelValue, set: (value) => emit('update:modelValue', value) });`
- `function onCancel(): void { visible.value = false; emit('cancel'); }`
- On success if no manual adjust: `visible.value = false; emit('done', result);`
But emit `update:modelValue` and `done` order? In ProjectFormDialog after success `emit('saved', saved); visible.value = false;`. Here `emit('done',...)` maybe before close. Fine.

Need ensure parent controls `statusDialog` state.

Now ProjectDetailView modifications. Need add:
- import icons MoreFilled from `@element-plus/icons-vue`
- import `ElMessage` from 'element-plus' (already element-plus? Current file imports only ApiError, no ElMessage. It uses el-* templates globally? main.ts full registered, but for script need ElMessage imported for messages. Also import `confirmDanger` from '../../utils/confirm'
- import new API functions and types: `deleteProject`, `addProjectMember`, `removeProjectMember`, `completeProject`, `reopenProject`, `pauseProject`, `resumeProject`, `cancelProject`, `listMemberOptions`, maybe `updateProject` already? Existing file doesn't import updateProject. For deliverable checkbox, need updateProject. Also type AddProjectMemberPayload, ProjectStatusResult, MemberOption, ProjectStatusAction maybe.
- import ProjectFormDialog and ProjectStatusDialog components.

Need details:
Header main button based on project.status and can_manage.
- active: main button "完成" opens status dialog complete
- paused: "恢复" opens resume
- completed: "重新打开" opens reopen
- cancelled: no main button
- only can_manage true shows main button and more dropdown.

More dropdown items:
- active: 编辑、暂停、取消、删除
- paused: 编辑、取消、删除
- completed: 编辑、删除
- cancelled: 删除
Need implement `moreActions` computed maybe list of {command,label,danger?}. Use `v-if="canManage && moreActions.length"` with dropdown. Use command handling:
- edit opens form dialog edit
- pause, resume? Wait main covers resume for paused. More for paused no resume. active more includes pause; status active main complete.
- cancel opens cancel status dialog
- delete triggers confirmDelete.
For completed more includes edit and delete. Completed main reopen.
- cancelled more only delete.

Need ensure no more dropdown if no actions (cancelled has delete so dropdown yes). If can_manage false no actions.

Need form dialog state:
```
const showEditDialog = ref(false);
```
Mount `ProjectFormDialog v-if="showEditDialog" v-model="showEditDialog" mode="edit" :project="project" @saved="handleProjectSaved" @cancel="showEditDialog=false"` maybe.
Need not duplicate form dialog if existing.

Status dialog state:
Could use object:
```
type StatusAction = 'pause'|'resume'|'complete'|'reopen'|'cancel';
const statusDialog = ref<{ visible: boolean; action: StatusAction }>({ visible:false, action:'pause' });
```
But for v-model easier separate:
```
const statusDialogVisible = ref(false);
const statusDialogAction = ref<StatusAction>('pause');
```
Mount:
```
<ProjectStatusDialog
  v-if="statusDialogVisible"
  v-model="statusDialogVisible"
  :action="statusDialogAction"
  :project="project"
  @done="handleStatusDone"
  @cancel="statusDialogVisible=false"
/>
```
Or mount without v-if, with v-model; but project must not null. Use `v-if="project && statusDialogVisible"` maybe. Simpler `v-if="statusDialogVisible"` inside template v-else project. Good.
But `ProjectStatusDialog` with `v-if` and `v-model` can be OK. Need define type.

When open:
```
function openStatusDialog(action: StatusAction): void {
  statusDialogAction.value = action;
  statusDialogVisible.value = true;
}
```
On done: `await load();` maybe close already via v-model update. But component emits update false when closes, so fine. Need `handleStatusDone` maybe:
```
async function handleStatusDone(): Promise<void> {
  await load();
}
```
But if emit done with result maybe no matter.
For edit saved:
```
async function handleProjectSaved(): Promise<void> {
  showEditDialog.value = false;
  await load();
}
```
Form dialog also updates model value.

Need deliverable checkboxes on overview:
- Only if `canManage` (project.can_manage) and project.status active or paused.
- Each item: `<el-checkbox :model-value="item.done" @change="(value) => handleDeliverableToggle(index, Boolean(value))">` But using model-value passive with @change. Need prevent mutation? We have `project.deliverables` objects; when checkbox toggled, Element Plus will update modelValue if v-model. We need submit; on failure rollback. Better use `:model-value="item.done"` and `@change="onDeliverableChange(index, $event)"`. `el-checkbox` @change passes checked boolean. Yes.
- Need display text. Use label? Could:
```vue
<el-checkbox :model-value="item.done" @change="(checked) => onDeliverableChange(index, Boolean(checked))">
  <span class="project-deliverable-text" :class="{ 'is-done': item.done }">{{ item.text }}</span>
</el-checkbox>
```
But existing styles for deliverable list. Need adapt maybe keep list but each li includes checkbox. Could use `li` with checkbox.
- If not can_manage or status not active/paused, display plain spans as before.

Need `deliverableSaving` ref maybe boolean to prevent multiple. `dirtyDeliverables`? We could optimize by sending full `project.deliverables.map(...)`. On change, we create new value? We need update done optimistically and call updateProject; if fail roll back. But if project object is ref, `project.value.deliverables[index].done` can be mutated. Need rollback.
Implementation:
```ts
const deliverableSaving = ref(false);

async function handleDeliverableChange(index: number, checked: boolean): Promise<void> {
  const current = project.value;
  if (!current || deliverableSaving.value) return;
  const previous = current.deliverables[index]?.done ?? false;
  current.deliverables[index] = { ...current.deliverables[index], done: checked };
  deliverableSaving.value = true;
  try {
    const updated = await updateProject(current.id, {
      deliverables: current.deliverables.map((item) => ({ text: item.text, done: item.done })),
    });
    project.value = updated; // normalized detail from updateProject
    ElMessage.success('交付物状态已更新');
  } catch (cause) {
    // rollback
    if (project.value) {
      project.value.deliverables[index] = { ...project.value.deliverables[index], done: previous };
    }
    ElMessage.error(messageOf(cause, '更新交付物失败，请稍后重试'));
  } finally {
    deliverableSaving.value = false;
  }
}
```
Should we show ElMessage.success? Spec doesn't mention success toast for deliverable toggling. It says failure rollback and error. Success maybe not necessary. But can show.
Need `messageOf` currently supports fallback with default. Current function `messageOf(cause, fallback='操作失败，请稍后重试')`. Good.

Potential issue: On success, updateProject returns normalized project detail; but our local `project.value = updated` may replace all and status/logs unaffected. Good. Need ensure `project.value.deliverables` updated.

Add member management:
- In members tab, if can_manage: show "添加成员" button in section header maybe. The section currently has `<section class="plane-card">` only table/empty, no header. Add:
```vue
<div class="project-member-card-head">
  <h2>成员</h2>
  <el-button v-if="project.can_manage" type="primary" size="small" @click="openAddMemberDialog">添加成员</el-button>
</div>
```
But "one region one primary button" spec says "一个区域只有一个主按钮". On members tab, adding member is main button. It should be type primary. That is okay as only primary button in member card. However detail page header also has main action. They are different regions. Fine.
But what about empty state: still show Add member button. Good.
- Table column for actions if can_manage:
```
<el-table-column v-if="project.can_manage" label="操作" width="90">
  <template #default="{ row }">
    <el-button v-if="!row.is_pm" link type="danger" size="small" @click="handleRemoveMember(row)">移除</el-button>
  </template>
</el-table-column>
```
Need not use type primary. Danger text link. Confirm using confirmDanger.
- Add member dialog: use `el-dialog v-model="addMemberVisible" title="添加成员" width="420px"`.
  - select user, options from memberOptions (listMemberOptions) excluding existing member ids.
  - select role, options member/observer, default member.
  - `addMemberSubmitting`.
  - On confirm: validate user_id exists; call addProjectMember; ElMessage.success('成员已添加'); close; await load(); Maybe refresh member options too? After adding, member_options may still include newly added, but we exclude members before next open. The listMemberOptions may still include all; okay.
  - Failure ElMessage.error, keep dialog open? The member add dialog can stay open on error (do not close automatically) per spec? It doesn't explicitly, but likely stay open. We'll not close on error.
- Need load member options for add dialog and PM? Form dialog uses listMemberOptions separately. In detail view, we need `listMemberOptions` for add member. Load on mount maybe. `memberOptions` ref; `memberOptionsLoading`/`memberOptionsError`. But if user opens add dialog, we can load then. Better load on mount and when opening. But no need until open. Implement `loadMemberOptionsData`.

Need `excludedMemberIds` computed from project.members. `availableMemberOptions` computed filters.
- Role options type `'member' | 'observer'`.
- Add member payload `{ user_id, member_role }`.
Need import `type MemberOption`, `type AddProjectMemberPayload` maybe. The API function `addProjectMember` takes `AddProjectMemberPayload`; we can use direct object.

Need remove member:
```
async function handleRemoveMember(member: ProjectMember): Promise<void> {
  const ok = await confirmDanger(`确认移除成员「${member.display_name}」吗？`, { title: '移除成员', confirmText: '移除' });
  if (!ok) return;
  await runAction(() => removeProjectMember(projectId, member.user_id), '成员已移除');
}
```
But `runAction` existing maybe not in detail view. We can create generic `runAction` similar to SupportDetailView:
```
const actionLoading = ref(false);
async function runAction(action: () => Promise<unknown>, successMessage?: string): Promise<void> {
  if (actionLoading.value) return;
  actionLoading.value = true;
  try { await action(); if (successMessage) ElMessage.success(successMessage); await load(); }
  catch (cause) { ElMessage.error(messageOf(cause)); }
  finally { actionLoading.value = false; }
}
```
Use for delete, status done etc. Need be careful: after delete, load would fail because project deleted. So delete should not call load; it redirects. Use separate function. Status done should refresh: `await load()` after status operation. Add/remove/deliverable toggles refresh or use returned detail. We can use `runAction` for add/remove/edit? Edit dialog handles its own saved and parent reload maybe. We'll implement separate functions as needed to avoid double load.

For delete:
```
async function handleDeleteProject(): Promise<void> {
  const current = project.value;
  if (!current) return;
  const ok = await confirmDanger(...);
  if (!ok) return;
  await runAction(async () => { await deleteProject(current.id); }, '项目已删除');
  // But runAction would call load after delete. Instead custom:
  try { await deleteProject(current.id); ElMessage.success('项目已删除'); await router.push('/projects'); } catch(cause) { ElMessage.error(messageOf(cause)); }
}
```
No `runAction`.

For status done:
```
async function handleStatusDone(): Promise<void> {
  await load();
}
```
Component already closed itself.

For member add:
```
async function confirmAddMember(): Promise<void> {
  if (addMemberSubmitting.value) return;
  if (addMemberForm.user_id === null) { ElMessage.error('请选择成员'); return; }
  addMemberSubmitting.value = true;
  try {
    await addProjectMember(current.id, { user_id, member_role });
    ElMessage.success('成员已添加');
    addMemberVisible.value = false;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally { addMemberSubmitting.value = false; }
}
```
Need reset form on open.

Need `load` function currently uses `Promise.allSettled` for detail/tasks/logs. If status changes, after successful action we call load; okay. But `load` resets error/loading. Good.

Need ensure `project` remains not null. Actions only shown when project.

Need import `computed`? Already computed exist. `onMounted` exists. `ref` exists. Need add maybe `watch`? Not needed.

Need update spec ProjectDetailView.spec to mock new functions. Existing spec mocks only `get` from client. The API functions we import in component will call `get`/`post`/`patch`/`del` from client, not direct mocked functions. But tests currently mock get only. If we add imports of new API functions, they use `post`/`patch`/`del` which are not mocked; however we won't call those in existing tests except maybe if button clicked. Existing tests don't interact with new buttons unless the test specifically. But the component on mount only calls get for detail/tasks/logs and maybe listMemberOptions? We should not call listMemberOptions on mount to avoid unmocked `get('/projects/member-options')` causing existing tests to see additional calls and maybe fail? Existing mock implementation handles any path: if path ends `/tasks`, `/status-logs`, else returns projectResponse. Wait `mockedGet.mockImplementation` returns projectResponse for all other paths including `/projects/member-options`. That would return project detail instead of `{items}`. If component calls listMemberOptions on mount, `listMemberOptions` expects `{ items }`, but mock returns projectResponse with no items? projectResponse is object with no `items` property; `asRecordList(response.items)` returns [] because response.items undefined. So no crash. But the test might be fine. But it changes `get` call count maybe not asserted. Existing tests might not care. But it could impact other behavior? We can avoid loading member options on mount; load only when add member dialog opened. So existing tests unaffected if no button click. Good.

But existing tests for tab `members` expect table and text, no add member button visible? They don't assert absence. New tests will. If `can_manage=true` default, add member button will show. Existing tests may not fail. Fine.

Need add tests for new features per spec 7.4:
- can_manage=false no operation buttons (main and More). Existing makeProject default can_manage true. Need new test with can_manage false. 
- can_manage=true active shows main '完成'
- paused -> '恢复'
- completed -> '重新打开'
- cancelled -> no main button
- can_manage=false no add member button
- can_manage=false no deliverable checkboxes
- can_manage=true active shows deliverable checkboxes
- PM row no remove button.

We need in tests mock new API functions? The component imports functions from `../../api/projects`. These functions use `post`, `patch`, `del`, `get` from client. Since spec mocks client get only in current tests. For new tests, we may need to test interactions? The listed new tests are mostly visibility, no clicks except maybe PM row no remove button. No need to mock `post`/`del` unless we click. But our component's imported API functions are static; if we mock client `get` only, the API functions still use `get` from mocked module because imported from client. But for imported `patch`/`post`/`del`, not used in visibility. Fine. However if we call `listMemberOptions` only when opening add dialog, not used in new tests unless they click. They don't.

But we need to ensure new tests don't break existing mocks due to extra `get` calls. Not loading member options on mount. Good.

But we also import `ProjectFormDialog` and `ProjectStatusDialog` components. In tests, they are rendered only when clicked. Not in visibility tests.

Need update spec with new tests appended. Must not modify existing tests. Need also possibly mock `confirmDanger`? The new tests don't invoke delete/remove, so no need. But component imports `confirmDanger` from utils, which is fine, no side effect. But if tests later click remove maybe not in our new tests. Could add? Spec new tests only visibility, not removal action. Good.

But our ProjectDetailView template now contains `ProjectStatusDialog` etc. The new component import may use `ElMessage` etc. No side effect. Fine.

However for project detail test existing "can_manage true active shows 交付物勾选框": We'll need find checkboxes in overview page. Existing project with can_manage true and status active will now show checkboxes instead of spans. That might affect existing test "交付物空数组显示未设置交付物" because now `project.deliverables.length === 0`, no checkboxes, still shows "未设置交付物". It won't fail. Existing tests that check deliverables text? They don't. But maybe "paused 项目显示暂停提示" now show checkboxes, no issue.

Need implement `project.can_manage` property. Existing ProjectSummary has `can_manage`. Good.

Need careful with `v-if="activeTab === 'tasks'"` etc. We will add Add member button in members pane. Need maybe section header. Existing members tab: `<section class="plane-card"><template v-if="project.members.length >0"> table ... </template><el-empty v-else .../></section>`. We'll wrap maybe:
```
<section class="plane-card">
  <div class="project-member-head">
    <h2>成员</h2>
    <el-button v-if="project.can_manage" type="primary" size="small" @click="openAddMemberDialog">添加成员</el-button>
  </div>
  <template v-if="project.members.length > 0"> table ...</template>
  <el-empty v-else .../>
</section>
```
Need h2 style. Add CSS.

Could add `data-testid` for buttons maybe helpful but not required. We should add `data-testid="project-main-action"` maybe for tests. Existing test may query by text. We'll add to enable robust tests. But no harm.
Need ensure existing test "can_manage=false 不显示操作按钮" can query `.project-detail-head-actions button`? We can use text. But better with data-testid.

Potential issue: The test mocks use `ProjectDetail` object; our component now will render checkboxes if can_manage true and active, which could alter text "需求文档" but okay. For "observer 显示观察者、PM 显示项目经理", members table now has add member button header; text still contains.

Now ProjectStatusDialog spec. Need write new spec. Need mock API functions and ElMessage. We need mount component with ElementPlus. The dialog teleports to body. We'll use attachTo document.body. Need ensure initial visible true. We'll add modelValue default true. The spec didn't mention modelValue. Good.
Mock `../../api/projects`? The component imports functions from '../../api/projects'. We need mock the module relative path `'../../api/projects'`, not client. But component also imports `ProjectDetail` type maybe. For vi.mock, we can:
```
vi.mock('../../api/projects', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/projects')>();
  return {
    ...actual,
    pauseProject: vi.fn(),
    resumeProject: vi.fn(),
    completeProject: vi.fn(),
    reopenProject: vi.fn(),
    cancelProject: vi.fn(),
  };
});
```
But `actual` includes types only; functions preserved. Need maybe `listProjectTasks`? If our dialog doesn't call listProjectTasks, no. Good.
Mock `element-plus`'s ElMessage? The spec says mock element-plus ElMessage. We can `vi.mock('element-plus', async (importOriginal) => { const actual = await importOriginal<typeof import('element-plus')>(); return { ...actual, ElMessage: { success: vi.fn(), error: vi.fn() } }; });` But this may mess with ElementPlus plugin? We import ElementPlus separately for mount. If we mock `element-plus` module entirely, `import ElementPlus from 'element-plus'` will be mocked, perhaps not usable. We can instead spy on ElMessage? Many existing tests likely mock `element-plus` with actual but override ElMessage? But if we need `ElementPlus` plugin, can import from `element-plus` actual. We can use `vi.mock('element-plus', async (importOriginal) => { const actual = await importOriginal<typeof import('element-plus')>(); return { ...actual, ElMessage: { ...actual.ElMessage, success: vi.fn(), error: vi.fn() } }; });` But then `ElementPlus` default export still actual. Good. We can then import `ElMessage` to assert. But note imported `ElMessage` from mocked module will be overridden object; okay. Use `const mockedElMessage = vi.mocked(ElMessage)` maybe.

Need handle dialog teleport. For tests, after mount, the dialog content may be in document.body. `wrapper.find('.el-dialog')` may not find if teleported? Actually wrapper.find doesn't search outside. We can use `document.body.querySelector`. Or `attachTo: document.body` and `wrapper.findComponent`? Existing ProjectFormDialog spec probably uses `document.body`. We need write. For easier, we can stub teleport? But spec says "el-dialog 会 teleport 到 body，用 attachTo: document.body 并从 document.body 查元素；不得 stub Teleport". We'll use `attachTo: document.body` and query from `document.body`. For wrapper interactions, use `document.body.querySelector`.

Need define `makeProject` with required ProjectDetail fields, including `can_manage: true`, `deliverables`, etc. Use `vi.hoisted`? Not necessary.
Need helper to mount:
```
function mountDialog(action: StatusAction, props = {}) {
  return mount(ProjectStatusDialog, {
    attachTo: document.body,
    props: { action, project: makeProject(), modelValue: true, ...props },
    global: { plugins: [ElementPlus], stubs: { teleport: false? } },
  });
}
```
Actually ElementPlus plugin import. The dialog should display. To set reason, need input. In teleported body:
```
const dialog = document.body.querySelector('.project-status-dialog') // maybe class
const textarea = dialog?.querySelector('textarea');
await textarea... set value and trigger input.
```
We can use `wrapper.findComponent({ name: 'ElInput' })`? If teleported, wrapper may not see. Use DOM.
Maybe add class to dialog `class="project-status-dialog"` and data-testid. In component. Then use `document.body.querySelector('.project-status-dialog')`.
Need handle Vue next tick after mount. async.

When setting textarea value:
```
const textarea = document.body.querySelector('.project-status-dialog textarea') as HTMLTextAreaElement;
textarea.value = reason;
await textarea.dispatchEvent(new Event('input'));
await nextTick();
```
Then click confirm button. Query buttons by text in dialog:
```
const buttons = Array.from(document.body.querySelectorAll('.project-status-dialog button'));
const confirm = buttons.find((btn) => btn.textContent?.includes('确定'));
confirm?.dispatchEvent(new Event('click'));
```
But `el-button` renders `<button>` with text. Good.
Need maybe `await flushPromises()`.

Need test reason validation: action pause, reason 'a'; after click, expect pauseProject not called and error message shown. In template, we need show error message inside dialog `reasonError`. Use `v-if="reasonError"` role alert. Test check `document.body.textContent` contains '必须填写原因'.

Need test pause submit param: set reason '客户项目暂停', click, await flush, expect mocked pauseProject called with project.id, { reason: '客户项目暂停' } maybe. Actually function `pauseProject(id, reason)` in component calls `pauseProject(project.id, reason)`. So vi.fn will called with two arguments, not object. But spec says "参数含 reason:'客户项目暂停'". Actually API signature `pauseProject(id: number, reason: string)`. Test can assert `expect(mockedPauseProject).toHaveBeenCalledWith(1, '客户项目暂停')`. The spec says "参数含 `reason:'客户项目暂停'`" maybe wording. We'll assert id and reason.

Need for complete default: set no reason, click, expect completeProject called with 1, '项目完成'.

Resume needs_manual_adjust: mock resolved value. Need provide `ProjectStatusResult` with project detail, needs_manual_adjust [102]. Should mock `resumeProject.mockResolvedValue({ project: makeProject(), needs_manual_adjust: [102], shifted_task_ids: [], shift_workdays: 0 })`. Click confirm with reason. After flush, check document.body text contains prompt. Check dialog still open. The component may emit done only after "知道了", not on initial. Good.

Need implement component so when resume returns needs_manual_adjust, it does not close and does not emit done yet. It stores `manualAdjustIds`. It shows message + list + "知道了" button. Then click "知道了" triggers close + emit('done', result). Test.

Need ensure after resume with needs_manual_adjust, `submitting` false and no success ElMessage perhaps? Spec says not success; just message inside dialog. Should not call ElMessage.success. Fine. Could call none.

Need test resume after "知道了": click button; expect `emitted('done')` called. Since we attach to document body, can query button text '知道了'.

Need ensure on "知道了" close dialog and emit done. Our component can:
```
function closeManualAdjust(): void {
  manualAdjustVisible.value = false;
  visible.value = false;
  emit('done', manualAdjustResult.value ?? undefined);
}
```
But `done` event type optional ProjectStatusResult. We have stored result. Good.

Need define `wasClosedByManual = true`.

Potential issue: In ProjectStatusDialog, we use `v-model="visible"` on el-dialog. When we set visible false, dialog closes. But `visible` computed set emits update:modelValue. That may rerender. Fine.

Need add `data-testid="project-status-dialog"` for test. Also class.

Now ProjectFormDialog: no modifications perhaps. But maybe our new API functions affect type imports? ProjectFormDialog already imports `ProjectUpdatePayload` etc. No changes needed. But because we add new functions in same file, no impact. We'll output existing content as is.

Need ensure TypeScript strict, no `any`. Need avoid `@ts-ignore`. In spec tests, maybe `wrapper.findComponent` etc.

Let's craft ProjectStatusDialog.vue carefully.

Detailed template:

```
<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  cancelProject,
  completeProject,
  pauseProject,
  reopenProject,
  resumeProject,
  type ProjectDetail,
  type ProjectStatusResult,
} from '../../api/projects';

type StatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';
type StatusEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'done', result?: ProjectStatusResult): void;
  (e: 'cancel'): void;
};

const props = withDefaults(defineProps<{
  action: StatusAction;
  project: ProjectDetail;
  modelValue?: boolean;
}>(), { modelValue: true });

const emit = defineEmits<StatusEmits>();

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const TITLES: Record<StatusAction, string> = { pause:'暂停项目', resume:'恢复项目', complete:'完成项目', reopen:'重新打开项目', cancel:'取消项目' };
const SUCCESS_MESSAGES: Record<StatusAction, string> = {...};
const actionTitle = computed(() => TITLES[props.action]);
const reasonRequired = computed(() => props.action !== 'complete');
const reasonLabel = computed(() => props.action === 'complete' ? '完成原因（选填）' : '原因');
const reasonPlaceholder = computed(() => props.action === 'complete' ? '默认：项目完成' : '请输入原因');

const form = reactive({ reason: '' });
const reasonError = ref('');
const submitting = ref(false);
const manualAdjustVisible = ref(false);
const manualAdjustIds = ref<number[]>([]);
const manualAdjustResult = ref<ProjectStatusResult | null>(null);

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function resetDialog(): void {
  form.reason = '';
  reasonError.value = '';
  submitting.value = false;
  manualAdjustVisible.value = false;
  manualAdjustIds.value = [];
  manualAdjustResult.value = null;
}
```
Need watch modelValue to reset when opens. Add `watch(() => props.modelValue, (value) => { if (value) resetDialog(); }, { immediate: true });` Could reset on action change too. Add watch action.
```
watch(() => props.action, () => { if (props.modelValue) resetDialog(); });
```
Need import watch.
Validation:
```
function validateReason(): boolean {
  const reason = form.reason.trim();
  if (reasonRequired.value) {
    if (reason.length < 2) { reasonError.value='必须填写原因'; return false; }
  }
  if (reason.length > 500) { reasonError.value='原因不能超过 500 字'; return false; }
  reasonError.value='';
  return true;
}
```

Submit:
```
async function submit(): Promise<void> {
  if (submitting.value) return;
  if (!validateReason()) return;
  const reason = form.reason.trim() || '项目完成';
  submitting.value = true;
  reasonError.value = '';
  try {
    if (props.action === 'pause') {
      await pauseProject(props.project.id, reason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.pause);
      return;
    }
    if (props.action === 'complete') {
      await completeProject(props.project.id, reason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.complete);
      return;
    }
    if (props.action === 'reopen') {
      await reopenProject(props.project.id, reason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.reopen);
      return;
    }
    if (props.action === 'resume') {
      const result = await resumeProject(props.project.id, reason);
      if (result.needs_manual_adjust && result.needs_manual_adjust.length > 0) {
        manualAdjustIds.value = result.needs_manual_adjust;
        manualAdjustResult.value = result;
        manualAdjustVisible.value = true;
        return;
      }
      emit('done', result);
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.resume);
      return;
    }
    // cancel
    const result = await cancelProject(props.project.id, reason);
    emit('done', result);
    visible.value = false;
    ElMessage.success(SUCCESS_MESSAGES.cancel);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}
```
Need set submitting false when manual adjust branch before return? The function returns inside try; finally executes, good.

For pause/complete/reopen, should we emit done with result? No result. The parent ignores anyway. For status done, parent calls load. Good. But `emit('done')` for pause etc. Fine.
Need note: setting `visible.value = false` before ElMessage maybe okay.

`closeManualAdjust`:
```
function closeManualAdjust(): void {
  const result = manualAdjustResult.value;
  manualAdjustVisible.value = false;
  manualAdjustResult.value = null;
  manualAdjustIds.value = [];
  if (!result) return;
  emit('done', result);
  visible.value = false;
}
```
Maybe also ElMessage.success('项目已恢复')? Spec says no auto-close, "用户点「知道了」关闭" probably after close maybe success? Not specified. Could omit. Do we need ElMessage.success for resume? Spec success for resume maybe after close. We can call `ElMessage.success('项目已恢复')` when closing manual? Not harmful. But test may not assert. We'll maybe call before emit? Hmm.
Better: if manual adjust branch, not auto close and no toast. On "知道了" close dialog and emit done. Could show toast? Not specified. We'll not show toast.

`onCancel`:
```
function onCancel(): void { visible.value = false; emit('cancel'); }
```
Need ensure resetDialog on open. Watch immediate.

Template:
```
<el-dialog
  v-model="visible"
  :title="actionTitle"
  width="480px"
  destroy-on-close
  :close-on-click-modal="false"
  class="project-status-dialog"
  data-testid="project-status-dialog"
  @closed="resetDialog"
>
  <template v-if="!manualAdjustVisible">
    <el-form label-position="top" @submit.prevent>
      <el-form-item :label="reasonLabel" :required="reasonRequired">
        <el-input
          v-model="form.reason"
          type="textarea"
          :rows="4"
          maxlength="500"
          show-word-limit
          :placeholder="reasonPlaceholder"
        />
      </el-form-item>
    </el-form>
    <p v-if="reasonError" class="project-status-error" role="alert">{{ reasonError }}</p>
  </template>
  <div v-else class="project-status-manual">
    <p class="project-status-manual-title">以下任务跨月或已到期，请手动调整周期</p>
    <ul class="project-status-manual-list">
      <li v-for="id in manualAdjustIds" :key="id">任务 #{{ id }}</li>
    </ul>
  </div>
  <template #footer>
    <template v-if="!manualAdjustVisible">
      <el-button @click="onCancel">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
    </template>
    <template v-else>
      <el-button type="primary" @click="closeManualAdjust">知道了</el-button>
    </template>
  </template>
</el-dialog>
```
Need `@closed="resetDialog"` not `destroy-on-close` maybe.

CSS:
```
.project-status-error { color: var(--state-danger) ...}
.project-status-manual-title { margin:0; font-weight:600; color: var(--fg);}
.project-status-manual-list { margin: var(--space-3) 0 0; padding-left: 1.2em; color: var(--fg); display:flex; flex-direction:column; gap: var(--space-1); }
```
Use tokens only. Good.

Now ProjectDetailView. Need write full file with modifications.

Let's plan additions in script.

Imports from 'vue': add maybe `computed, onMounted, ref` already. Need `watch`? Not needed. `reactive`? Add member form uses `reactive`. We can use `ref` or `reactive`. Import `reactive`.
Add ElMessage import:
`import { ElMessage } from 'element-plus';`
Add `MoreFilled` from icons.
Add `confirmDanger` from `../../utils/confirm`.

API imports:
```
import { 
  addProjectMember,
  cancelProject,
  completeProject,
  deleteProject,
  getProject,
  listMemberOptions,
  listProjectStatusLogs,
  listProjectTasks,
  pauseProject,
  removeProjectMember,
  reopenProject,
  resumeProject,
  updateProject,
  type MemberOption,
  type ProjectDetail,
  type ProjectMember,
  type ProjectStatusLog,
  type ProjectStatusResult,
  type ProjectTask,
} from '../../api/projects';
```
Need type ProjectStatusAction maybe local:
```
type ProjectStatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';
```
Also add `ProjectFormDialog` and `ProjectStatusDialog` imports:
```
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
```

State:
```
const showEditDialog = ref(false);
const statusDialogVisible = ref(false);
const statusDialogAction = ref<ProjectStatusAction>('pause');
const deliverableSaving = ref(false);

const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const addMemberVisible = ref(false);
const addMemberSubmitting = ref(false);
const addMemberForm = reactive<{ user_id: number | null; member_role: 'member' | 'observer' }>({
  user_id: null,
  member_role: 'member',
});
```
Need `reactive` import.
Maybe `actionLoading` not needed.

Computed:
```
const canManage = computed(() => project.value?.can_manage ?? false);
const canEditDeliverables = computed(() => canManage.value && (project.value?.status === 'active' || project.value?.status === 'paused'));
const mainActionLabel = computed(() => {...});
const mainActionKey = computed<ProjectStatusAction | null>(...)
const moreActions = computed<Array<{ command: string; label: string; danger?: boolean }>>(() => {...});
const hasMoreActions = computed(() => moreActions.value.length > 0);
```
Need ensure `project` may be null. For main action:
```
const mainStatusAction = computed<ProjectStatusAction | null>(() => {
  if (!canManage.value || !project.value) return null;
  if (project.value.status === 'active') return 'complete';
  if (project.value.status === 'paused') return 'resume';
  if (project.value.status === 'completed') return 'reopen';
  return null;
});
const mainActionLabel = computed(() => {
  switch (mainStatusAction.value) { ... return ''; }
});
```
More actions:
```
const moreActions = computed(() => {
  if (!canManage.value || !project.value) return [];
  const status = project.value.status;
  const actions: Array<{ command: string; label: string; danger?: boolean }> = [];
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
```
For cancelled: only delete. Good. For paused: edit,cancel,delete. For completed: edit,delete. Good. `hasMoreActions = moreActions.length >0`.
Need for active the main complete. More has pause etc.

Need commands: 'edit' | 'pause' | 'cancel' | 'delete'. Handle command:
```
function openMainAction(): void {
  const action = mainStatusAction.value;
  if (action) openStatusDialog(action);
}
function handleMoreCommand(command: string): void {
  if (command === 'edit') showEditDialog.value = true;
  else if (command === 'pause') openStatusDialog('pause');
  else if (command === 'cancel') openStatusDialog('cancel');
  else if (command === 'delete') void handleDeleteProject();
}
```
For pause/cancel, if active etc. `openStatusDialog`:
```
function openStatusDialog(action: ProjectStatusAction): void {
  statusDialogAction.value = action;
  statusDialogVisible.value = true;
}
```
Need statusDialogVisible set false on done/cancel maybe component v-model handles. But we need perhaps when component emits done, we refresh.

```
async function handleStatusDone(): Promise<void> {
  await load();
}
```
For statusDialog close/cancel maybe no refresh; but maybe emit update false. We'll `@update:model-value="statusDialogVisible = $event"` and `@cancel="statusDialogVisible = false"`.

`handleProjectSaved` for edit:
```
async function handleProjectSaved(): Promise<void> {
  showEditDialog.value = false;
  await load();
}
```
Form dialog itself emits saved; we close.

Delete:
```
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
```
Need confirmDanger imported.
Deliverable:
```
async function onDeliverableChange(index: number, checked: boolean): Promise<void> {
  const current = project.value;
  if (!current || deliverableSaving.value) return;
  const previous = current.deliverables[index]?.done ?? false;
  current.deliverables[index] = { ...current.deliverables[index], done: checked };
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
```
Potential issue if `updateProject` returns same detail but tasks/status logs not loaded; okay. But we might want to prevent `ElMessage.success` spam, no matter.
Need `messageOf` already defined.

Member options:
```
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

const existingMemberIds = computed(() => (project.value?.members ?? []).map((m) => m.user_id));
const availableMemberOptions = computed(() => memberOptions.value.filter((option) => !existingMemberIds.value.includes(option.id)));
```
Open dialog:
```
function openAddMemberDialog(): void {
  addMemberForm.user_id = null;
  addMemberForm.member_role = 'member';
  void loadMemberOptionsData();
  addMemberVisible.value = true;
}
```
Maybe if already loaded, loading false; but call anyway. Could first load then show. Fine.

Confirm:
```
async function confirmAddMember(): Promise<void> {
  if (addMemberSubmitting.value || !project.value) return;
  if (addMemberForm.user_id === null) {
    ElMessage.error('请选择成员');
    return;
  }
  addMemberSubmitting.value = true;
  try {
    await addProjectMember(project.value.id, {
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
```
Remove:
```
async function handleRemoveMember(member: ProjectMember): Promise<void> {
  const current = project.value;
  if (!current) return;
  const ok = await confirmDanger(`确认移除成员「${member.display_name}」吗？`, {
    title: '移除成员',
    confirmText: '移除',
  });
  if (!ok) return;
  try {
    await removeProjectMember(current.id, member.user_id);
    ElMessage.success('成员已移除');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '移除成员失败，请稍后重试'));
  }
}
```
Need `confirmDanger` is unsupported in tests if called. Not in tests.

On mounted maybe load member options? Could call `void loadMemberOptionsData()`? But that changes existing mock get call. Existing tests might not fail? Maybe not. But to be safe, only load on open add dialog. So no call in `onMounted`.

Need `formatDateTime` etc unchanged.

HTML changes.

In header:
```
<div class="project-detail-head-actions">
  <el-tag ...>{{...}}</el-tag>
  <el-button
    v-if="mainStatusAction"
    type="primary"
    data-testid="project-main-action"
    @click="openMainAction"
  >{{ mainActionLabel }}</el-button>
  <el-dropdown
    v-if="hasMoreActions"
    trigger="click"
    @command="handleMoreCommand"
  >
    <el-button size="small" :icon="MoreFilled" data-testid="project-more-actions">更多</el-button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item
          v-for="item in moreActions"
          :key="item.command"
          :command="item.command"
          :divided="item.danger"
        >
          <span :class="{ 'project-danger-item': item.danger }">{{ item.label }}</span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</div>
```
But main button and dropdown can both appear. Good.
For cancelled: mainStatusAction null, hasMoreActions true (delete). For can_manage false both absent.
Need ensure active main `完成` with type primary. Good.

In overview deliverables section:
```
<ul ... class="project-deliverable-list">
  <li v-for="(item,index)..." :key="index" class="project-deliverable-item" :class="{'is-done': item.done}">
    <el-checkbox
      v-if="canEditDeliverables"
      :model-value="item.done"
      :disabled="deliverableSaving"
      @change="(checked) => onDeliverableChange(index, Boolean(checked))"
    >
      <span class="project-deliverable-text">{{ item.text }}</span>
    </el-checkbox>
    <template v-else>
      <span class="project-deliverable-mark" aria-hidden="true">{{ item.done ? '✓' : '○' }}</span>
      <span class="project-deliverable-text">{{ item.text }}</span>
    </template>
  </li>
</ul>
```
But current CSS for `.project-deliverable-mark`, `.project-deliverable-text`. With checkbox wrapper, need style. We can keep mark only in else. Add CSS for `.project-deliverable-item :deep(.el-checkbox)` maybe. But no hardcoded colors; use tokens. Maybe checkboxes label. Fine.
Need if no deliverables, text.

Add paused alert maybe unchanged but now before status log fine.

Members tab:
```
<div class="project-member-card-head">
  <h2>成员</h2>
  <el-button
    v-if="project.can_manage"
    type="primary"
    size="small"
    data-testid="project-add-member"
    @click="openAddMemberDialog"
  >添加成员</el-button>
</div>
```
Then table. Add action column:
```
<el-table-column v-if="project.can_manage" label="操作" width="90">
  <template #default="{ row }">
    <el-button
      v-if="!row.is_pm"
      link
      type="danger"
      size="small"
      data-testid="project-remove-member"
      @click="handleRemoveMember(row)"
    >移除</el-button>
  </template>
</el-table-column>
```
But `row` type unknown; in template, no TS issue? `!row.is_pm` okay. TypeScript in template may infer any? Vue template type checks maybe row any? Fine.

Add dialogs in template after `</div>` maybe at root:
```
<ProjectFormDialog
  v-if="showEditDialog"
  v-model="showEditDialog"
  mode="edit"
  :project="project"
  @saved="handleProjectSaved"
  @cancel="showEditDialog = false"
/>
<ProjectStatusDialog
  v-if="statusDialogVisible && project"
  v-model="statusDialogVisible"
  :action="statusDialogAction"
  :project="project"
  @done="handleStatusDone"
  @cancel="statusDialogVisible = false"
/>
```
Need project not null.

Add member dialog inline:
```
<el-dialog v-model="addMemberVisible" title="添加成员" width="420px" destroy-on-close append-to-body class="project-add-member-dialog">
  <el-form label-position="top" @submit.prevent>
    <el-form-item label="成员" required>
      <el-select v-model="addMemberForm.user_id" filterable placeholder="请选择成员" :loading="memberOptionsLoading" class="project-form-full">
        <el-option v-for="option in availableMemberOptions" :key="option.id" :label="option.display_name" :value="option.id"/>
        <template #empty>...
      </el-select>
    </el-form-item>
    <el-form-item label="角色" required>
      <el-select v-model="addMemberForm.member_role" class="project-form-full">
        <el-option label="成员" value="member"/>
        <el-option label="观察者" value="observer"/>
      </el-select>
    </el-form-item>
  </el-form>
  <template #footer>
    <el-button @click="addMemberVisible = false">取消</el-button>
    <el-button type="primary" :loading="addMemberSubmitting" @click="confirmAddMember">确定</el-button>
  </template>
</el-dialog>
```
Need member options error display. Use `#empty`.

`availableMemberOptions` computed may be empty; okay.

CSS additions:
- `.project-danger-item { color: var(--state-danger); }`
- `.project-member-card-head { display:flex; align-items:center; justify-content:space-between; gap: var(--space-3); margin-bottom: var(--space-3); }`
- `.project-member-card-head h2 { margin:0; }`
- `.project-deliverable-item :deep(.el-checkbox)` maybe align:
```
.project-deliverable-item .el-checkbox {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}
.project-deliverable-item .el-checkbox__label {
  white-space: normal;
  line-height: 1.5;
}
```
But using :deep in scoped maybe:
```
.project-deliverable-item :deep(.el-checkbox) { ... }
.project-deliverable-item :deep(.el-checkbox__label) { white-space: normal; }
```
Need `.project-deliverable-item.is-done .project-deliverable-text` still works. But text is inside label. Good.

Potential issue: The `<el-checkbox>` component may render nested label. Our `.project-deliverable-item` displays flex. Could work.

Need maybe add `data-testid` to checkbox? Not necessary.

Now update existing ProjectDetailView.spec. We need append tests. But first adjust mocks? Existing `vi.mock('../../api/client')` mocks only get. New component imports API functions that use post/patch/del from client. If we don't mock post/patch/del and visibility tests don't click, no issue. But when component defines imports, `post`, `patch`, `del` from client are actual and fine. But if some test accidentally triggers updateProject via checkbox? Existing test "正常渲染概览信息与进度" might not because not clicking. But if we add checkboxes and default `can_manage=true active`, there are checkboxes, but no click. Fine.

However the component on mount might call `loadMemberOptionsData`? We decided no. Good.

Need add new tests in spec. But current `mockedGet` mock implementation returns projectResponse for any path not ending tasks/status-logs. If new test can_manage=false no operations; no extra calls. Fine.
Need queries:
- no operation buttons: `wrapper.find('[data-testid="project-main-action"]').exists()` false and `[data-testid="project-more-actions"]`. We added data-testid. Good.
- active main: `wrapper.find('[data-testid="project-main-action"]').text()` contains '完成'
- paused: main contains '恢复'
- completed: main contains '重新打开'
- cancelled: no main button; maybe more button exists (delete). Not testing.
- can_manage=false no add member button: need switch to members tab, then `wrapper.find('[data-testid="project-add-member"]').exists()` false.
- can_manage=false no deliverable checkbox: on overview, `wrapper.find('.project-deliverable-item .el-checkbox').exists()` false. Need maybe use `wrapper.findAll('.project-deliverable-item input[type="checkbox"]').length`; Element Plus checkbox renders input. Use `wrapper.find('.project-deliverable-item .el-checkbox').exists()`. But if no deliverables? Our default makeProject has deliverables. Good. Set can_manage false.
- can_manage=true active show checkboxes: default can_manage true active; check `wrapper.findAll('.project-deliverable-item .el-checkbox').length > 0`.
- PM row no remove button: default members has PM row and observer. Need switch members; find rows. We added action column only if can_manage. Default true. Check in first row (PM) no button `[data-testid="project-remove-member"]`; second row has button? Existing observer row not PM so should have remove. We need assert PM row no remove. We can find row containing '张三' maybe and within that row `.find('[data-testid="project-remove-member"]').exists()` false. But `data-testid` on el-button maybe renders button with attribute. Use `findAll('.project-member-table tbody tr')`. The first row order from members array: PM first. `firstTr.find('[data-testid="project-remove-member"]').exists()` false. Second row true. Assert.

Need ensure new tests appended after existing tests inside same describe. Do not change existing test names or implementations. Could only add new `it` blocks. Need maybe add helper to switch tab. Already exists.

Potential issue: `routerMocks.routeQuery` default {}; for members tab, use switchTab wrapper. Good.

Now ProjectStatusDialog.spec. Need create new file. Let's design more robust.

Test file path `apps/web/src/views/projects/ProjectStatusDialog.spec.ts` so mock relative `'../../api/projects'`. Also mock element-plus ElMessage maybe:
```
vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return { ...actual, ElMessage: { success: vi.fn(), error: vi.fn() } };
});
```
But `import ElementPlus from 'element-plus'` after mocking returns default actual? The mocked module object spreads actual, but default export? In Vitest, if mock returns object without `default`, importing default may fail. Need preserve `default`. We can do:
```
vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    default: actual.default,
    ElMessage: { success: vi.fn(), error: vi.fn() },
  };
});
```
But `actual` may be module with default. Actually `element-plus` likely ESM default? In TS, importing ElementPlus from 'element-plus' works. We'll include `default: actual.default`.
However this mock may interfere with `import { ElMessage } from 'element-plus'` and `ElementPlus` plugin. Fine.
Better not mock entire element-plus to avoid complexity. We can spy on ElMessage using `vi.spyOn(ElMessage, 'success')` before mount? But ElMessage is imported function object and can be spied. In tests, `import { ElMessage } from 'element-plus'`. We can `vi.spyOn(ElMessage, 'success')`. But in jsdom, ElMessage might call DOM. The spec says mock ElMessage. We can use:
```
import { ElMessage } from 'element-plus';
vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined);
vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined);
```
But the component itself imports its own `ElMessage` from same module, spying should affect it if we spy before import? Since ES modules are hoisted, imports resolved first. `vi.spyOn` at module top after imports still okay; component won't import until mount. But file imports component at top too. Actually `import ProjectStatusDialog from './ProjectStatusDialog.vue'` is hoisted and may import component, which imports ElMessage; but the imported `ElMessage` object in our test is same object, and `vi.spyOn` mutates it. Good. So no need `vi.mock('element-plus')`. But wait if we spy on success, it replaces method globally. Fine.
But maybe ElementPlus `ElMessage` is a function with properties success/error; `vi.spyOn` works. Let's do:
```
import { ElMessage } from 'element-plus';
...
beforeEach(() => {
  vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as never);
  vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined as never);
});
```
But `vi.spyOn` repeated in each beforeEach after previous mock may fail because already mocked? We can call `vi.mocked(ElMessage.success).mockClear()` or restore. Simpler in beforeEach:
```
vi.mocked(ElMessage.success).mockClear();
```
But first we need `vi.spyOn`. Could use `vi.spyOn` once at top and clear. But we must not call spy multiple times. We'll do:
```
const successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as never);
const errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined as never);
```
This is at module scope after imports. Then in beforeEach `successSpy.mockClear(); errorSpy.mockClear();`. Good.

But be careful `ElMessage.success` return type may be `MessageHandler`; returning undefined may type mismatch. We can cast `as never` or `as unknown as never`. The hard rule no any; `never` okay. We'll use arrow function returning `undefined as never`? Might be okay. Or `mockImplementation(() => ({ close: () => {} }) as never)`. Simpler:
```
vi.spyOn(ElMessage, 'success').mockImplementation(() => ({ close: vi.fn() }) as never);
```
But `close` type? The actual handler likely has close. Use `as unknown as ReturnType<typeof ElMessage.success>` maybe. Avoid any but maybe `as never`.
Let's see existing tests patterns? None available. We can use `vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as void)` perhaps spy allows return void? Maybe TypeScript error. To avoid complex, mock `element-plus` module with ElMessage functions.

Let's attempt module mock:
```
vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    default: actual.default,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});
```
Then import ElementPlus from 'element-plus' and ElMessage from 'element-plus'. The imported `ElementPlus` default is actual, but if actual is a plugin object, good. The imported `ElMessage` will be mocked object with success/error. Need use `vi.mocked(ElMessage.success)`. This works. However `...actual.ElMessage` may have methods, good.
We'll use this. Need ensure `ElementPlus` use works. This is similar to mocking. Let's do that. Then no need spy.

Test file:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import { 
  cancelProject, completeProject, pauseProject, reopenProject, resumeProject,
  type ProjectDetail, type ProjectStatusResult,
} from '../../api/projects';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    default: actual.default,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../../api/projects', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/projects')>();
  return {
    ...actual,
    pauseProject: vi.fn(),
    resumeProject: vi.fn(),
    completeProject: vi.fn(),
    reopenProject: vi.fn(),
    cancelProject: vi.fn(),
  };
});
```
But now imported `api` functions after mock are vi.fn. `vi.mocked(pauseProject)` etc.

Need define `makeProject` returns ProjectDetail. Use same as detail view spec maybe simplified. Need include `can_manage`, `show_points`, etc.
Need set mockResolvedValue for each in beforeEach.
```
const mockedPauseProject = vi.mocked(pauseProject);
...
beforeEach(() => {
  vi.clearAllMocks();
  mockedPauseProject.mockReset();
  ...
  mockedPauseProject.mockResolvedValue(makeProject());
  mockedResumeProject.mockResolvedValue({ project: makeProject(), shifted_task_ids: [], needs_manual_adjust: [], shift_workdays: 0 });
  ...
});
```
But `vi.clearAllMocks` also clears `ElMessage` mocks? The module mock uses vi.fn; clear. Fine. Then set defaults.

Mount:
```
function mountDialog(action, overrides: { modelValue?: boolean; project?: ProjectDetail } = {}) {
  const wrapper = mount(ProjectStatusDialog, {
    attachTo: document.body,
    props: {
      action,
      project: overrides.project ?? makeProject(),
      modelValue: overrides.modelValue ?? true,
    },
    global: { plugins: [ElementPlus] },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}
```
Need afterEach unmount and clear body.
Helper to find dialog root:
```
function dialogElement(): HTMLElement | null {
  return document.body.querySelector('[data-testid="project-status-dialog"]');
}
```
But dialog teleports to body, the root element may be `.el-dialog` with data-testid? We put data-testid on `el-dialog` component, but Vue passes attrs to root element likely `.el-dialog`. Actually `el-dialog` root is div with class `el-dialog` and attrs may be on overlay? We need check. To be safe query `.el-dialog` or `.project-status-dialog`. We put `class="project-status-dialog"` and `data-testid` on `el-dialog`. Element Plus might pass class to `.el-dialog`? The `class` attr may go to the dialog element inside overlay. Good. Could query `.project-status-dialog`.
Set reason:
```
async function setReason(text: string): Promise<void> {
  const dialog = document.body.querySelector('.project-status-dialog');
  if (!dialog) throw new Error('dialog not found');
  const textarea = dialog.querySelector('textarea');
  if (!textarea) throw new Error('textarea not found');
  (textarea as HTMLTextAreaElement).value = text;
  textarea.dispatchEvent(new Event('input'));
  await nextTick();
}
```
Need import `nextTick` from 'vue'.
Click button:
```
async function clickButton(label: string): Promise<void> {
  const dialog = document.body.querySelector('.project-status-dialog');
  const buttons = Array.from(dialog?.querySelectorAll('button') ?? []);
  const button = buttons.find((btn) => btn.textContent?.trim().includes(label));
  if (!button) throw new Error(`button ${label} not found`);
  button.dispatchEvent(new Event('click'));
  await flushPromises();
  await nextTick();
}
```
But `el-button` text may have spaces. Use includes. For "确定" and "知道了".

Test cases:
1. pause too short:
```
it('pause 原因必填校验：过短不提交', async () => {
  mountDialog('pause');
  await nextTick();
  await setReason('a');
  await clickButton('确定');
  expect(mockedPauseProject).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain('必须填写原因');
});
```
Need ensure dialog visible after mount; `await nextTick()`.
2. pause submit parameter:
```
mockResolvedValue(makeProject())
mountDialog('pause')
setReason('客户项目暂停')
clickButton('确定')
await flushPromises()
expect(mockedPauseProject).toHaveBeenCalledWith(1, '客户项目暂停')
expect(ElMessage.success).toHaveBeenCalledWith('项目已暂停')
```
Actually component after success sets visible false, dialog may still in body but not visible. Fine.
3. complete default:
```
mockedCompleteProject.mockResolvedValue(makeProject())
mountDialog('complete')
clickButton('确定')
expect(completeProject).toHaveBeenCalledWith(1, '项目完成')
expect(ElMessage.success).toHaveBeenCalledWith('项目已完成')
```
4. reopen too short:
```
mountDialog('reopen'); setReason('a'); clickButton('确定'); expect not called and error message.
```
5. resume needs_manual_adjust:
```
const statusResult = { project: makeProject(), shifted_task_ids: [], needs_manual_adjust: [102], shift_workdays: 0 };
mockedResumeProject.mockResolvedValue(statusResult);
mountDialog('resume'); setReason('恢复项目'); clickButton('确定'); await flushPromises();
expect(mockedResumeProject).toHaveBeenCalledWith(1, '恢复项目');
expect(document.body.textContent).toContain('以下任务跨月或已到期，请手动调整周期');
expect(document.body.querySelector('.project-status-dialog')).not.toBeNull();
expect(ElMessage.success).not.toHaveBeenCalled();
```
Need after successful resume with manual adjust, component does not emit done. We can assert `wrapper.emitted('done')` undefined.
6. resume manual close:
```
... after click, clickButton('知道了'); await flushPromises();
expect(wrapper.emitted('done')).toBeTruthy();
expect(ElMessage.success).not.toHaveBeenCalled(); maybe
```
But after click "知道了", visible false; dialog may still mounted but closed. `document.body.querySelector('.project-status-dialog')` may still exist because Element Plus keeps dialog DOM? Actually el-dialog with destroy-on-close maybe removes. We have `destroy-on-close`; maybe not. Not important.

7. backend 422 no close:
```
const apiError = new ApiError({ code:'RULE_TASK_STATE_INVALID', message:'只有进行中的项目可以暂停', status:422 });
mockedPauseProject.mockRejectedValue(apiError);
mountDialog('pause'); setReason('客户项目暂停'); clickButton('确定'); await flushPromises();
expect(ElMessage.error).toHaveBeenCalledWith('只有进行中的项目可以暂停');
expect(document.body.querySelector('.project-status-dialog')).not.toBeNull();
```
Good.

Need import ApiError from '../../api/client'? For test to create ApiError. Could import `ApiError` from client or from api. We can import `ApiError` from '../../api/client'. Since not mocked. Good.
Need `ProjectStatusResult` type imported. Fine.

Potential issue with `vi.mock('../../api/projects', async (importOriginal) => {...})`: It imports actual which includes our new functions; but we override only some. Should be fine. But TypeScript may complain `importOriginal` generic type? Use `typeof import('../../api/projects')`. Good.

Potential issue: `default` export for element-plus. If actual module has no default, `actual.default` undefined; then import ElementPlus from 'element-plus' will be undefined and plugin installation may fail. But actual probably has default as install function. To avoid risk, we could not mock element-plus and instead spy. Hmm. Let's reason. Element Plus package is a Vue plugin and default export is the installer object. The module `element-plus` likely has default export and named exports. The `actual` from importOriginal should have `default`. So fine.

Alternatively, since we already import `ElMessage` separately and component also imports same, and we don't need to mock full element-plus maybe we don't need to mock at all except ElMessage. But mock with actual may work.

Need verify `ElMessage` object mock in component: The component imports `{ ElMessage }` from 'element-plus'. If we mock with `ElMessage` object that has `success`, `error` as vi.fn, component uses `ElMessage.success`. Good.

Now ProjectDetailView.spec: Existing mock `vi.mock('../../api/client')`. When component imports new API functions, those functions use `get/post/patch/del` from mocked client. In our spec, we only mocked `get` with implementation. `post`, `patch`, `del` are actual from `importOriginal` spread. That's okay. But when tests render add member button etc, no click. Fine.
Potential issue: The component imports `ProjectFormDialog` and `ProjectStatusDialog`; these components import API functions from `../../api/projects`, which import `post/patch` from mocked client. Fine.
Need perhaps mock `confirmDanger`? The component imports and defines functions referencing it, but no call. Fine.

Add new tests. Need ensure no existing test titles duplicated. We'll append:
```
it('can_manage=false 不显示操作按钮', ...)
it('can_manage=true 且 active 显示完成主按钮', ...)
...
```
Need query after flush.

Let's write them.

Potential issue with `can_manage=false` no add member button: after switchTab members, maybe tab content render. Need use `await switchTab(wrapper, 'members');`. Then find. Good.

For checkboxes with can_manage false: project has deliverables default 2. `projectResponse = { ...makeProject({ can_manage: false }) }`. After mount, overview active. Check `wrapper.find('.project-deliverable-item .el-checkbox').exists()` false. But Element Plus class maybe `.el-checkbox`. Good.

Need maybe query `wrapper.findAll('.project-deliverable-item input[type="checkbox"]')` but can be more robust. Use `.el-checkbox`.

For PM row no remove:
```
const rows = wrapper.findAll('.project-member-table tbody tr');
expect(rows.length).toBe(2);
expect(rows[0].find('[data-testid="project-remove-member"]').exists()).toBe(false);
expect(rows[1].find('[data-testid="project-remove-member"]').exists()).toBe(true);
```
But `data-testid` may be passed to button root. good. Need `wrapper.find` inside row? `rows[0].find` works DOMWrapper. fine.

Now any TypeScript errors in ProjectDetailView template? Need `ProjectMember` type imported. We use `handleRemoveMember(row)` where row template unknown; type maybe any.

Need update spec import types? Existing imports include ProjectDetail, ProjectStatusLog, ProjectTask. We don't need new types. Good.

Now api/projects.ts modification. Need ensure no duplicate functions. We will append after existing `updateProject` at bottom. Use existing helpers.

Let's craft full api/projects.ts content based on existing plus appended functions. We'll output entire file. Need maintain existing content exactly then append. Ensure no `as any`. Our new normalization uses helpers. 

Let's formulate new code:
```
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

function toNullableNumberList(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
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
```
`toNullableNumberList` not needed, omit.

Functions:
```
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
```
Note `completeProject` default reason. Good.

Potential type mismatch: `post<ProjectDetail>` returns ProjectDetail; but the response maybe partial? For complete/reopen/pause response full detail, no issue.

Now ProjectStatusDialog code with watch. Need import watch, nextTick? Not nextTick in component. Only tests. Component import `watch`.
`reactive` maybe use for form. Use `const reason = ref('')` simpler, avoid reactive. We'll use ref. Then no reactive import. Good.

Component:
```
const reason = ref('');
const reasonError = ref('');
...
function resetDialog() { reason.value=''; reasonError.value=''; ...}
```
Then template `v-model="reason"`.
Let's use `ref`.

Need type StatusAction maybe exported? Not necessary.

Now ProjectDetailView code. Let's write full file after modifications.

Need ensure no accidental use of `as any`. No.
Potential issue: In template, `@change="(checked) => onDeliverableChange(index, Boolean(checked))"`: `checked` type in template maybe any; Boolean handles. Good.
Potential issue: `el-dropdown` command handler gets command string. fine.
Need import `computed` etc.

Let's now construct full ProjectDetailView.vue.

We'll preserve existing CSS and add new.

Potential issue with existing `goProjectList` function in script already. We'll keep.
Need add `projectId` computed, `load` etc. We'll insert new state and functions near existing `load`. Need careful order to avoid using before defined? Functions hoist. We'll add after existing `formatDateOnly` maybe before `pausedText`. Fine.

Let's write entirely.

Also in template, inside `template v-else-if="project"` we have header. Insert main action and dropdown; then grid. Add dialogs after grid? The `ProjectFormDialog` and `ProjectStatusDialog` can be inside `template v-else-if="project"` or outside. They need `project` non-null; place after grid inside the same template before closing `</template>`? Currently template closes after `</div>` of grid. We can add after `</div>` grid within same template:
```
      <ProjectFormDialog ... />
      <ProjectStatusDialog ... />
      <el-dialog v-model="addMemberVisible" .../>
```
That is fine.

Need update `project-detail-grid` closing.

Let's craft carefully.

Now ensure existing tests for `error` state: In load function, when detail fulfilled but task fails, `error` set, project set. The template v-else-if error shows error and does not render header actions. Good. New actions not relevant.

Now ProjectDetailView spec new tests. We need perhaps update `mockedGet` to raise if path `/projects/member-options`? We don't call. Fine.
Need maybe `mockedGet` currently returns projectResponse for any path else. New tests visibility, no extra. Good.

Let's write full spec after appending. Ensure import `flushPromises` etc unchanged.

Let's think about Test "can_manage=true 且 cancelled 无主按钮". With cancelled status and can_manage true, mainStatusAction null, moreActions includes delete only; dropdown appears. Test only check main button absent:
```
expect(wrapper.find('[data-testid="project-main-action"]').exists()).toBe(false);
```
Could also assert more button exists? Not required.

Potential issue with main button data-testid: `el-button` with `data-testid` attribute should pass. Good.

Now perhaps existing test "正常渲染概览信息与进度" will now see checkboxes and add member button? No problem.

Now D2 says "第 7 节用例全部存在并通过". We need ensure all 7.4 tests names exactly as spec. We'll use exact names. For ProjectStatusDialog spec exact names from 7.2. Good.

Need avoid modifying ProjectFormDialog? It's allowed but no need. However output should include full file. We'll output existing content unchanged. But if we output same before our additions? It's one of write files. Good.

Let's produce output with JSON meta. Since files: six. concerns maybe mention `ProjectFormDialog.vue` unchanged and resume manual adjust shows task #id because API only returns IDs. Need include in concerns. status DONE maybe DONE_WITH_CONCERNS due to spec saying titles but API returns IDs. Also maybe no `project.edit` permission in matrix? We use `can_manage` only, per spec. Good.
Need self_review.

Let's ensure no forbidden changes. All output within allowlist.

Now construct full files.

Let's begin with api/projects.ts full content. Need include existing lines unchanged. We'll copy from prompt and append. Ensure no typo.

Let's produce.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectStatusDialog.vue","apps/web/src/views/projects/ProjectStatusDialog.spec.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts","apps/web/src/views/projects/ProjectFormDialog.vue"],"needs":[],"concerns":["resume 需要展示任务标题列表，但后端仅返回 needs_manual_adjust 的任务 ID，前端按「任务 #id」展示，符合实际可用数据，无法凭空生成标题。","ProjectFormDialog.vue 为 05D1 已存在文件，本次仅按允许范围原样输出，未做改动。"],"self_review":"已按 05D2 实现状态操作 API、ProjectStatusDialog、ProjectDetailView 头部操作/成员管理/交付物勾选，并追加第 7 节要求的组件测试；未改任何后端/路由/布局/共享包；未用 any/@ts-ignore/v-html；颜色间距使用 CSS 变量；确认弹窗使用 utils/confirm.ts；HTTP 仅经 api/projects.ts。ProjectDetailView 仅在打开添加成员弹窗时加载 member-options，不影响已有测试的 get mock 行为。"}
```

<<<FILE path="apps/web/src/api/projects.ts">>>
import { get, patch, post, del } from './client';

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
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectStatusDialog.vue">>>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  cancelProject,
  completeProject,
  pauseProject,
  reopenProject,
  resumeProject,
  type ProjectDetail,
  type ProjectStatusResult,
} from '../../api/projects';

type StatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

type ProjectStatusDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'done', result?: ProjectStatusResult): void;
  (e: 'cancel'): void;
};

const props = withDefaults(
  defineProps<{
    action: StatusAction;
    project: ProjectDetail;
    modelValue?: boolean;
  }>(),
  {
    modelValue: true,
  },
);

const emit = defineEmits<ProjectStatusDialogEmits>();

const TITLES: Record<StatusAction, string> = {
  pause: '暂停项目',
  resume: '恢复项目',
  complete: '完成项目',
  reopen: '重新打开项目',
  cancel: '取消项目',
};

const SUCCESS_MESSAGES: Record<StatusAction, string> = {
  pause: '项目已暂停',
  resume: '项目已恢复',
  complete: '项目已完成',
  reopen: '项目已重新打开',
  cancel: '项目已取消',
};

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const actionTitle = computed(() => TITLES[props.action]);
const reasonRequired = computed(() => props.action !== 'complete');
const reasonLabel = computed(() =>
  props.action === 'complete' ? '完成原因（选填）' : '原因',
);
const reasonPlaceholder = computed(() =>
  props.action === 'complete' ? '默认：项目完成' : '请输入原因',
);

const reason = ref('');
const reasonError = ref('');
const submitting = ref(false);
const manualAdjustVisible = ref(false);
const manualAdjustIds = ref<number[]>([]);
const manualAdjustResult = ref<ProjectStatusResult | null>(null);

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function resetDialog(): void {
  reason.value = '';
  reasonError.value = '';
  submitting.value = false;
  manualAdjustVisible.value = false;
  manualAdjustIds.value = [];
  manualAdjustResult.value = null;
}

watch(
  () => props.modelValue,
  (value) => {
    if (value) resetDialog();
  },
  { immediate: true },
);

watch(
  () => props.action,
  () => {
    if (props.modelValue) resetDialog();
  },
);

function validateReason(): boolean {
  const value = reason.value.trim();
  if (reasonRequired.value && value.length < 2) {
    reasonError.value = '必须填写原因';
    return false;
  }
  if (value.length > 500) {
    reasonError.value = '原因不能超过 500 字';
    return false;
  }
  reasonError.value = '';
  return true;
}

async function submit(): Promise<void> {
  if (submitting.value) return;
  if (!validateReason()) return;

  const trimmedReason = reason.value.trim() || '项目完成';
  submitting.value = true;
  reasonError.value = '';

  try {
    if (props.action === 'pause') {
      await pauseProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.pause);
      return;
    }

    if (props.action === 'complete') {
      await completeProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.complete);
      return;
    }

    if (props.action === 'reopen') {
      await reopenProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.reopen);
      return;
    }

    if (props.action === 'resume') {
      const result = await resumeProject(props.project.id, trimmedReason);
      if (result.needs_manual_adjust && result.needs_manual_adjust.length > 0) {
        manualAdjustIds.value = result.needs_manual_adjust;
        manualAdjustResult.value = result;
        manualAdjustVisible.value = true;
        return;
      }
      emit('done', result);
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.resume);
      return;
    }

    const result = await cancelProject(props.project.id, trimmedReason);
    emit('done', result);
    visible.value = false;
    ElMessage.success(SUCCESS_MESSAGES.cancel);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function closeManualAdjust(): void {
  const result = manualAdjustResult.value;
  manualAdjustVisible.value = false;
  manualAdjustIds.value = [];
  manualAdjustResult.value = null;
  if (!result) return;
  emit('done', result);
  visible.value = false;
}

function onCancel(): void {
  visible.value = false;
  emit('cancel');
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="actionTitle"
    width="480px"
    destroy-on-close
    :close-on-click-modal="false"
    class="project-status-dialog"
    data-testid="project-status-dialog"
    @closed="resetDialog"
  >
    <template v-if="!manualAdjustVisible">
      <el-form label-position="top" @submit.prevent>
        <el-form-item :label="reasonLabel" :required="reasonRequired">
          <el-input
            v-model="reason"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            :placeholder="reasonPlaceholder"
          />
        </el-form-item>
      </el-form>
      <p v-if="reasonError" class="project-status-error" role="alert">
        {{ reasonError }}
      </p>
    </template>

    <div v-else class="project-status-manual">
      <p class="project-status-manual-title">
        以下任务跨月或已到期，请手动调整周期
      </p>
      <ul class="project-status-manual-list">
        <li v-for="id in manualAdjustIds" :key="id">任务 #{{ id }}</li>
      </ul>
    </div>

    <template #footer>
      <template v-if="!manualAdjustVisible">
        <el-button @click="onCancel">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">
          确定
        </el-button>
      </template>
      <template v-else>
        <el-button type="primary" @click="closeManualAdjust">
          知道了
        </el-button>
      </template>
    </template>
  </el-dialog>
</template>

<style scoped>
.project-status-error {
  margin: var(--space-2) 0 0;
  color: var(--state-danger);
  font-size: var(--text-sm);
}

.project-status-manual {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.project-status-manual-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-manual-list {
  margin: 0;
  padding-left: 1.2em;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: var(--text-sm);
  color: var(--fg);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectStatusDialog.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus, { ElMessage } from 'element-plus';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import { ApiError } from '../../api/client';
import {
  cancelProject,
  completeProject,
  pauseProject,
  reopenProject,
  resumeProject,
  type ProjectDetail,
  type ProjectStatusResult,
} from '../../api/projects';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    default: actual.default,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../../api/projects', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/projects')>();
  return {
    ...actual,
    pauseProject: vi.fn(),
    resumeProject: vi.fn(),
    completeProject: vi.fn(),
    reopenProject: vi.fn(),
    cancelProject: vi.fn(),
  };
});

const mockedPauseProject = vi.mocked(pauseProject);
const mockedResumeProject = vi.mocked(resumeProject);
const mockedCompleteProject = vi.mocked(completeProject);
const mockedReopenProject = vi.mocked(reopenProject);
const mockedCancelProject = vi.mocked(cancelProject);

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
    show_points: true,
    deliverables: [
      { text: '需求文档', done: true },
      { text: '接口文档', done: false },
    ],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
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

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountDialog(
  action: 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel',
  project: ProjectDetail = makeProject(),
) {
  const wrapper = mount(ProjectStatusDialog, {
    attachTo: document.body,
    props: {
      action,
      project,
      modelValue: true,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function dialogElement(): HTMLElement | null {
  return document.body.querySelector('.project-status-dialog');
}

async function setReason(text: string): Promise<void> {
  const dialog = dialogElement();
  if (!dialog) throw new Error('project status dialog not found');
  const textarea = dialog.querySelector('textarea');
  if (!textarea) throw new Error('textarea not found');
  (textarea as HTMLTextAreaElement).value = text;
  textarea.dispatchEvent(new Event('input'));
  await nextTick();
}

async function clickButton(label: string): Promise<void> {
  const dialog = dialogElement();
  if (!dialog) throw new Error('project status dialog not found');
  const buttons = Array.from(dialog.querySelectorAll('button'));
  const button = buttons.find((item) =>
    (item.textContent ?? '').trim().includes(label),
  );
  if (!button) throw new Error(`button ${label} not found`);
  button.dispatchEvent(new Event('click'));
  await flushPromises();
  await nextTick();
}

beforeEach(() => {
  vi.clearAllMocks();
  // Element Plus teleport 到 body，需要使用真实 DOM。
  document.body.innerHTML = '';

  mockedPauseProject.mockReset();
  mockedResumeProject.mockReset();
  mockedCompleteProject.mockReset();
  mockedReopenProject.mockReset();
  mockedCancelProject.mockReset();

  mockedPauseProject.mockResolvedValue(makeProject());
  mockedResumeProject.mockResolvedValue({
    project: makeProject(),
    shifted_task_ids: [],
    needs_manual_adjust: [],
    shift_workdays: 0,
  });
  mockedCompleteProject.mockResolvedValue(makeProject());
  mockedReopenProject.mockResolvedValue(makeProject());
  mockedCancelProject.mockResolvedValue({
    project: makeProject(),
    cancelled_task_ids: [],
  });
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('ProjectStatusDialog', () => {
  it('pause 原因必填校验：过短不提交', async () => {
    mountDialog('pause');
    await nextTick();
    await setReason('a');
    await clickButton('确定');

    expect(mockedPauseProject).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('必须填写原因');
  });

  it('pause 提交参数正确', async () => {
    mountDialog('pause');
    await nextTick();
    await setReason('客户项目暂停');
    await clickButton('确定');

    expect(mockedPauseProject).toHaveBeenCalledWith(1, '客户项目暂停');
    expect(ElMessage.success).toHaveBeenCalledWith('项目已暂停');
  });

  it('complete 原因选填默认值', async () => {
    mountDialog('complete');
    await nextTick();
    await clickButton('确定');

    expect(mockedCompleteProject).toHaveBeenCalledWith(1, '项目完成');
    expect(ElMessage.success).toHaveBeenCalledWith('项目已完成');
  });

  it('reopen 原因必填校验：过短不提交', async () => {
    mountDialog('reopen');
    await nextTick();
    await setReason('a');
    await clickButton('确定');

    expect(mockedReopenProject).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('必须填写原因');
  });

  it('resume needs_manual_adjust 展示', async () => {
    const statusResult: ProjectStatusResult = {
      project: makeProject(),
      shifted_task_ids: [],
      needs_manual_adjust: [102],
      shift_workdays: 0,
    };
    mockedResumeProject.mockResolvedValue(statusResult);

    const wrapper = mountDialog('resume');
    await nextTick();
    await setReason('恢复项目');
    await clickButton('确定');

    expect(mockedResumeProject).toHaveBeenCalledWith(1, '恢复项目');
    expect(document.body.textContent).toContain(
      '以下任务跨月或已到期，请手动调整周期',
    );
    expect(dialogElement()).not.toBeNull();
    expect(wrapper.emitted('done')).toBeUndefined();
    expect(ElMessage.success).not.toHaveBeenCalled();
  });

  it('resume needs_manual_adjust 点知道了关闭', async () => {
    const statusResult: ProjectStatusResult = {
      project: makeProject(),
      shifted_task_ids: [],
      needs_manual_adjust: [102],
      shift_workdays: 0,
    };
    mockedResumeProject.mockResolvedValue(statusResult);

    const wrapper = mountDialog('resume');
    await nextTick();
    await setReason('恢复项目');
    await clickButton('确定');
    await clickButton('知道了');

    expect(wrapper.emitted('done')).toBeTruthy();
    expect(dialogElement()).toBeNull();
  });

  it('后端 422 不关闭弹窗', async () => {
    mockedPauseProject.mockRejectedValue(
      new ApiError({
        code: 'RULE_TASK_STATE_INVALID',
        message: '只有进行中的项目可以暂停',
        status: 422,
      }),
    );

    mountDialog('pause');
    await nextTick();
    await setReason('客户项目暂停');
    await clickButton('确定');

    expect(ElMessage.error).toHaveBeenCalledWith('只有进行中的项目可以暂停');
    expect(dialogElement()).not.toBeNull();
  });
});
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  addProjectMember,
  cancelProject,
  completeProject,
  deleteProject,
  getProject,
  listMemberOptions,
  listProjectStatusLogs,
  listProjectTasks,
  pauseProject,
  removeProjectMember,
  reopenProject,
  resumeProject,
  updateProject,
  type MemberOption,
  type ProjectDetail,
  type ProjectMember,
  type ProjectStatusLog,
  type ProjectTask,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';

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
const activeTab = ref<'overview' | 'tasks' | 'members'>('overview');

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
  if (tab === 'tasks' || tab === 'members') {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (value !== 'overview' && value !== 'tasks' && value !== 'members') {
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

async function handleRemoveMember(member: ProjectMember): Promise<void> {
  const current = project.value;
  if (!current) return;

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

const mountedWrappers: ReturnType<typeof mount>[] = [];
let projectResponse: Record<string, unknown>;
let taskItems: Array<Record<string, unknown>>;
let statusLogItems: Array<Record<string, unknown>>;
let projectError: unknown;
let taskError: unknown;
let statusLogError: unknown;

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
  projectError = null;
  taskError = null;
  statusLogError = null;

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
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectFormDialog.vue">>>
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProject,
  listMemberOptions,
  updateProject,
  type MemberOption,
  type ProjectCreatePayload,
  type ProjectDeliverable,
  type ProjectDetail,
  type ProjectDifficulty,
  type ProjectPriority,
  type ProjectUpdatePayload,
} from '../../api/projects';

type ProjectFormDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'saved', project: ProjectDetail): void;
  (e: 'cancel'): void;
};

interface ProjectFormState {
  name: string;
  description: string;
  difficulty: ProjectDifficulty;
  priority: ProjectPriority;
  pm_id: number | null;
  member_ids: number[];
  plan_start: string;
  plan_end: string;
  deliverablesText: string;
}

const props = withDefaults(
  defineProps<{
    mode: 'create' | 'edit';
    project?: ProjectDetail | null;
    modelValue?: boolean;
  }>(),
  {
    project: null,
    modelValue: true,
  },
);

const emit = defineEmits<ProjectFormDialogEmits>();

const DIFFICULTY_OPTIONS: Array<{
  label: string;
  value: ProjectDifficulty;
}> = [
  { label: 'S', value: 'S' },
  { label: 'M', value: 'M' },
  { label: 'L', value: 'L' },
  { label: 'XL', value: 'XL' },
];

const PRIORITY_OPTIONS: Array<{
  label: string;
  value: ProjectPriority;
}> = [
  { label: 'P0', value: 'P0' },
  { label: 'P1', value: 'P1' },
  { label: 'P2', value: 'P2' },
  { label: 'P3', value: 'P3' },
];

const visible = computed<boolean>({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const isEdit = computed(() => props.mode === 'edit');

const form = reactive<ProjectFormState>({
  name: '',
  description: '',
  difficulty: 'M',
  priority: 'P2',
  pm_id: null,
  member_ids: [],
  plan_start: '',
  plan_end: '',
  deliverablesText: '',
});

const formRef = ref<FormInstance>();
const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const submitting = ref(false);

const originalDeliverables = computed<ProjectDeliverable[]>(
  () => props.project?.deliverables ?? [],
);

const rules: FormRules = {
  name: [
    {
      validator: (_rule, value: unknown, callback) => {
        const name = typeof value === 'string' ? value.trim() : '';
        if (!name) {
          callback(new Error('请输入项目名称'));
          return;
        }
        if (name.length > 100) {
          callback(new Error('项目名称不能超过 100 字'));
          return;
        }
        callback();
      },
      trigger: 'blur',
    },
  ],
  pm_id: [
    {
      validator: (_rule, value: unknown, callback) => {
        if (value === null || value === undefined || value === '') {
          callback(new Error('请选择 PM'));
          return;
        }
        callback();
      },
      trigger: 'change',
    },
  ],
  description: [
    {
      validator: (_rule, value: unknown, callback) => {
        const description = typeof value === 'string' ? value : '';
        if (description.trim().length > 2000) {
          callback(new Error('描述不能超过 2000 字'));
          return;
        }
        callback();
      },
      trigger: 'blur',
    },
  ],
  plan_end: [
    {
      validator: (_rule, _value, callback) => {
        if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
          callback(new Error('结束日期不能早于开始日期'));
          return;
        }
        callback();
      },
      trigger: 'change',
    },
  ],
};

function toDifficulty(value: string): ProjectDifficulty {
  const found = DIFFICULTY_OPTIONS.find((option) => option.value === value);
  return found?.value ?? 'M';
}

function toPriority(value: string): ProjectPriority {
  const found = PRIORITY_OPTIONS.find((option) => option.value === value);
  return found?.value ?? 'P2';
}

function initForm(): void {
  if (isEdit.value && props.project) {
    form.name = props.project.name;
    form.description = props.project.description ?? '';
    form.difficulty = toDifficulty(props.project.difficulty);
    form.priority = toPriority(props.project.priority);
    form.pm_id = props.project.pm_id;
    form.member_ids = [];
    form.plan_start = props.project.plan_start ?? '';
    form.plan_end = props.project.plan_end ?? '';
    form.deliverablesText = (props.project.deliverables ?? [])
      .map((item) => item.text)
      .join('\n');
    return;
  }

  form.name = '';
  form.description = '';
  form.difficulty = 'M';
  form.priority = 'P2';
  form.pm_id = null;
  form.member_ids = [];
  form.plan_start = '';
  form.plan_end = '';
  form.deliverablesText = '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function loadMemberOptions(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause);
  } finally {
    memberOptionsLoading.value = false;
  }
}

watch(
  () => props.modelValue,
  (visibleValue) => {
    if (visibleValue) {
      initForm();
      void loadMemberOptions();
    }
  },
  { immediate: true },
);

watch(
  () => props.project,
  () => {
    if (props.modelValue) initForm();
  },
);

watch(
  () => props.mode,
  () => {
    if (props.modelValue) initForm();
  },
);

function splitDeliverableLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function submitCreate(): Promise<ProjectDetail> {
  const pmId = form.pm_id;
  if (pmId === null) {
    return Promise.reject(new Error('请选择 PM'));
  }

  const payload: ProjectCreatePayload = {
    name: form.name.trim(),
    ...(form.description.trim() ? { description: form.description.trim() } : {}),
    difficulty: form.difficulty,
    priority: form.priority,
    pm_id: pmId,
    ...(form.member_ids.length > 0 ? { member_ids: form.member_ids } : {}),
    deliverables: splitDeliverableLines(form.deliverablesText),
  };

  return createProject(payload);
}

function submitEdit(): Promise<ProjectDetail> {
  if (!props.project) {
    return Promise.reject(new Error('缺少项目数据'));
  }

  const pmId = form.pm_id;
  if (pmId === null) {
    return Promise.reject(new Error('请选择 PM'));
  }

  const lineTexts = splitDeliverableLines(form.deliverablesText);
  const deliverables: ProjectDeliverable[] = lineTexts.map((text) => {
    const existing = originalDeliverables.value.find(
      (item) => item.text === text,
    );
    return existing ? { text, done: existing.done } : { text, done: false };
  });

  const payload: ProjectUpdatePayload = {
    name: form.name.trim(),
    ...(form.description.trim() ? { description: form.description.trim() } : {}),
    difficulty: form.difficulty,
    priority: form.priority,
    pm_id: pmId,
    deliverables,
  };

  return updateProject(props.project.id, payload);
}

function validateFormExplicitly(): boolean {
  const name = form.name.trim();
  if (!name) {
    ElMessage.error('请输入项目名称');
    return false;
  }
  if (name.length > 100) {
    ElMessage.error('项目名称不能超过 100 字');
    return false;
  }

  if (form.pm_id === null || form.pm_id === undefined) {
    ElMessage.error('请选择 PM');
    return false;
  }

  if (form.description.trim().length > 2000) {
    ElMessage.error('描述不能超过 2000 字');
    return false;
  }

  if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
    ElMessage.error('结束日期不能早于开始日期');
    return false;
  }

  return true;
}

async function submit(): Promise<void> {
  if (submitting.value) return;

  if (!validateFormExplicitly()) return;

  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  submitting.value = true;
  try {
    let saved: ProjectDetail;
    if (isEdit.value) {
      saved = await submitEdit();
    } else {
      saved = await submitCreate();
    }
    ElMessage.success(isEdit.value ? '项目已更新' : '项目已创建');
    emit('saved', saved);
    visible.value = false;
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function onCancel(): void {
  visible.value = false;
  emit('cancel');
}

defineExpose({ form, submit });
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑项目' : '新建项目'"
    width="640px"
    destroy-on-close
    :close-on-click-modal="false"
    class="project-form-dialog"
    data-testid="project-form-dialog"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @submit.prevent
    >
      <div class="project-form-grid">
        <el-form-item class="project-form-span-2" label="项目名称" prop="name" required>
          <el-input
            v-model="form.name"
            placeholder="请输入项目名称"
            maxlength="100"
            clearable
          />
        </el-form-item>

        <el-form-item class="project-form-span-2" label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入项目描述"
          />
        </el-form-item>

        <el-form-item label="难度" prop="difficulty">
          <el-select v-model="form.difficulty" class="project-form-full">
            <el-option
              v-for="option in DIFFICULTY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="优先级" prop="priority">
          <el-select v-model="form.priority" class="project-form-full">
            <el-option
              v-for="option in PRIORITY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="PM" prop="pm_id" required>
          <el-select
            v-model="form.pm_id"
            filterable
            placeholder="请选择 PM"
            :loading="memberOptionsLoading"
            class="project-form-full"
          >
            <el-option
              v-for="option in memberOptions"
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

        <el-form-item v-if="!isEdit" label="成员" prop="member_ids">
          <el-select
            v-model="form.member_ids"
            multiple
            clearable
            filterable
            placeholder="请选择成员"
            class="project-form-full"
          >
            <el-option
              v-for="option in memberOptions"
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

        <el-form-item label="计划开始" prop="plan_start">
          <el-date-picker
            v-model="form.plan_start"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择开始日期"
            class="project-form-full"
          />
        </el-form-item>

        <el-form-item label="计划结束" prop="plan_end">
          <el-date-picker
            v-model="form.plan_end"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择结束日期"
            class="project-form-full"
          />
        </el-form-item>

        <el-form-item class="project-form-span-2" label="交付物" prop="deliverablesText">
          <el-input
            v-model="form.deliverablesText"
            type="textarea"
            :rows="4"
            placeholder="每行一个交付物"
          />
        </el-form-item>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="onCancel">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.project-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: var(--space-4);
}

.project-form-span-2 {
  grid-column: span 2;
}

.project-form-full {
  width: 100%;
}

@media (max-width: 720px) {
  .project-form-grid {
    grid-template-columns: 1fr;
  }

  .project-form-span-2 {
    grid-column: span 1;
  }
}
</style>
<<<END>>>