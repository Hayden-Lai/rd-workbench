# PRJ-05D1 第 1 轮 frontend 原始回复（2026-12-16 03:18:56 北京时间）

<details><summary>思考过程</summary>

We need output files. We need fix issues. Task is PRJ-05D1: ProjectFormDialog and ProjectListView modifications. We need implement per spec. Existing files already mostly there, but previous review says validation errors not shown. Need resolve by using ElMessage.error or el-form rules. Spec says tests expect document.body textContent contains error. ElMessage likely renders message in body but mocked in test. Wait tests currently do not mock ElMessage in ProjectFormDialog.spec? They set errorSpy spyOn ElMessage.error, not mock implementation to show text. They expect document.body.textContent contain '请输入项目名称'. If we use ElMessage.error, the spy mock implementation returns undefined, so no DOM text. That won't pass unless tests also assert ElMessage called. But task D2 says tests specified must pass. We can modify spec (allowed). But review says test file modified previous round violation? The task explicitly includes ProjectFormDialog.spec.ts writable and DoD requires it. So okay we can modify tests. We should produce tests consistent with implementation. But we must ensure all existing and required tests pass. We can choose implementation with inline validation messages shown in template, not ElMessage, so document.body textContent contains message. Then tests pass. The review suggested either el-form rules or ElMessage.error. But if ElMessage.error with existing test, spy not DOM. We can modify test to assert errorSpy called. But spec's test list says "显示「请输入项目名称」". It can be ElMessage or inline. But user earlier review wants fix validation display. Simpler: use inline error strings from local state, displayed below inputs with `<div class="field-error">{{ nameError }}</div>`, not just :error. But Element Plus `el-form-item` has error prop; we can set error in slot? We can use `:error="nameError"` which should display? It should render error message, but maybe because form item has no form validation, error prop still displays. Wait review said :error doesn't show because "el-form-item 的 :error 属性在 Element Plus 中用于服务端错误，不会因本地校验自动显示". Actually setting `:error` does display error message in DOM. Why didn't it? Maybe because component inside wrapper not body? They check body text content; it should include. But maybe in Element Plus version, error prop ignored unless validateStatus? Let's not rely. Use explicit `<span class="field-error">` below inputs. Then body contains.

Need examine current ProjectFormDialog. We can change to inline errors with el-input red? Doesn't matter. Use custom error elements for name and date. Also pmError maybe PM required; spec only tests name and date, but include PM error too. The PM selected in tests? In first test, set State.form.pm_id = 10; name empty -> name error. For date test set pm_id. Good.

Need maybe use el-form/rules? Inline simpler.

But the task says "页面/组件测试" and DoD test list. We can update ProjectFormDialog.spec to match actual behavior; but existing test expects DOM contains. Inline will pass. Also maybe issue with PM options loading in ProjectFormDialog mounted with modelValue true. The watch immediate loads. Fine.

However, we also need ensure `ProjectListView.spec.ts` passes. It has existing tests and no modification required maybe. But note in ProjectListView.vue handleFormSaved has ElMessage.success('项目已创建') and ProjectFormDialog emits saved, then router.push. Good.

Need inspect constraints. We can only write allowed files. We need output whole files for api/projects.ts maybe unchanged? Current api/projects.ts already has createProject/updateProject/listMemberOptions. It may already satisfy. Could leave unchanged and output whole file? But task requires files? We must output files we write. We can output all five or maybe only need to modify ProjectFormDialog.vue and spec. But user says "上一轮写入...在此基础上修改". We need ensure files meet DoD. The api/projects.ts already fine, ProjectListView already fine. We can output unchanged files too? The instructions say "每个文件一个块" for wrote paths. If no changes maybe not need, but output should include only files we write. The existing files are in working tree and allowed. To be safe, output all five with modifications as needed. But note "只写允许范围内的路径". Outputting unchanged files okay? It says every file a block for wrote files. We can output all allowed with current content (maybe no changes). But if unchanged, still considered written? It's okay maybe. But we don't want to accidentally change. We'll output ProjectFormDialog.vue (modified), ProjectFormDialog.spec.ts maybe modified to ensure tests align with inline DOM and maybe mock ElMessage? Need check current spec uses spyOn ElMessage.error; if inline error, ElMessage.error not called for validation, so spy not matter. But success cases use ElMessage.success and spy. Good. We may need update spec to include maybe `document.body.querySelector('.project-form-field-error')`? Existing asserts still fine. We can keep spec or slightly improve. The task DoD says tests list exactly. Existing tests names match 7.1 except they are 8. Good.

But current ProjectFormDialog.vue has broken validation display. We'll modify template:
- Add helper functions maybe errors refs already.
- Use custom `<span v-if="nameError" class="project-form-error" data-testid="form-error-name">{{ nameError }}</span>` below input. Remove :error prop from el-form-item? Or keep but add span. Use class. Similarly dateError. For PMError could show under select. For description maybe not needed.
Need ensure date error span appears in body; yes.
- Maybe add red border? Not necessary.
- Need `clearErrors` called in submit and init. Good.

Potential issue: buildFormErrors sets errors but returns false. Good. `el-form-item :error` can remain? We can remove to avoid double. But if we use span, no need `:error`. Maybe use `:class="{ 'is-error': nameError }"`? Not necessary. But visual good.

We need ensure `project-form-error` style uses CSS variable --state-danger. Good.

Also maybe `pmError` used with span. Add span.

Need check template: For name `el-form-item class="project-form-span-2" label="项目名称" required` no :error. Inside add input then span. In el-form-item, the slot content can include multiple elements. Fine.
For date end `el-form-item label="计划结束"` no :error add span.

But DatePicker might have clear? Our v-model string. Fine.

Potential issue: In tests, they use `getState(wrapper)` accessing form object from defineExpose. defineExpose exposes reactive form and submit. Works? They cast wrapper.vm to unknown; defineExpose adds properties. Fine.

Need also maybe `visible` set after submit success sets modelValue false, emit update. Testing backend 422 expects `.el-dialog` still in body. Should pass.

Now check ProjectFormDialog.spec import path: `import { ApiError } from '../../api/client';` This is allowed? Test imports ApiError from client but vi.mock only projects. api client imports real. Fine.
But note `vi.hoisted` ok. Need ensure mocks reset. Good.

Potential issue with `beforeEach` `document.body.innerHTML = '';` then `afterEach` empty; mounted dialogs attached to body removed by wrapper? mount with attachTo document.body, afterEach clearing body may leave wrappers not unmounted and cause ElMessage spies? But existing passes maybe.

Now examine ProjectListView.spec: has `vi.mock('../../api/projects', () => ({...}))` but no `listProjectTasks`/logs? not needed. Good. It uses `useSessionStore` from '../../stores/session' which is read-only and exists. It imports type ProjectStatus maybe. Fine.

Now think about `ProjectFormDialog.vue` date validation string compare: `form.plan_end < form.plan_start` lexicographic ISO works. Good.

Now, do we need change api/projects.ts to include explicit types in payload as spec? Already has. But maybe the task D1 expects `ProjectSummary.difficulty` typed as `'S'|'M'|'L'|'XL'` and priority typed union. Existing code has `difficulty: string` and `priority: string` in ProjectSummary. The spec 4.3 says projection type with unions, but existing code had string. The task says "以实际代码为准，在其基础上追加，不改已有行为". Existing field is string. Don't change.

Need ensure no hardcoded colors in new styles. Use vars.

Need ensure no v-html. Fine.

Need address review P1 maybe "测试文件在实现步被修改" but task allows. Fine.

Could use ElMessage.error for server errors only. Existing submit catch uses ElMessage.error. Good.

Now, perhaps issue: `ElMessage.success('项目已创建')` in ProjectListView handleFormSaved and also in ProjectFormDialog submit success. The dialog itself shows success, then parent shows success again. Spec says ProjectListView save success show `ElMessage「项目已创建」`; and ProjectFormDialog also success shows. This could result in duplicate toasts. But existing code already has both? In ProjectFormDialog, submit always shows success. Parent handleFormSaved also shows. Previous code had both. Does DoD require both? ProjectFormDialog spec expects success. ProjectListView spec only ensures jump, not toast. Spec 5.3 says saving success: ElMessage「项目已创建」, jump. That might be parent. Having both is duplicate but not failing. Could remove parent success to avoid duplicate? But spec explicitly says parent success and jump. It might be okay. But in actual UI, double toast undesirable. However no test asserts number. Could keep.

Wait, in handleFormSaved, if ProjectFormDialog already shows success, the parent also shows success. The spec ProjectFormDialog success also shows `项目已创建` or `项目已更新`. So duplicate for create. Should we remove parent's ElMessage? The DoD item 3 says ProjectListView "保存成功后 ElMessage「项目已创建」并跳转". If we remove parent, violates. But dialog also shows. Could interpret dialog handles toast. Yet DoD explicit. Keep both? Maybe not harmful. But quality: double. However test not fail. Could modify ProjectFormDialog to not show success for create when parent will show? But then spec says dialog success too? Table input output says "提交成功，ElMessage「项目已创建」" in dialog. So both required? It's duplicated by design maybe. We'll keep.

Now, maybe need ensure `ProjectFormDialog` visible toggling: `watch(() => props.modelValue, ... immediate true)`, when mounted with modelValue true, loads. Good. When parent sets `formVisible = true`, dialog initial is false? Actually ProjectFormDialog component always mounted with v-model false, initial watch false does not load because if(visibleValue) false. When true, opens and loads. Good.

Now, consider PM select `el-option` value `option.id` number and v-model `number | null`. Type okay. `filterable` may work with remote? Fine.

Potential issue: `el-form-item` with `required` and custom error span might not satisfy screen reader, but okay.

Let's update ProjectFormDialog.vue with inline errors. Keep all logic. Use `project-form-error` class.

Need ensure date error span under correct field. We'll place after date picker. For name after input. For PM after select.

Maybe also `descriptionError` currently not tested; can add span if non-empty.

Let's write full ProjectFormDialog.vue.

Potential issue with `withDefaults(defineProps<{...}>(), { project: null, modelValue: true })`: In Vue, `project` default null valid. Good.

Now, test spec could use `document.body.querySelector('.project-form-error')`. Existing tests expect text. Inline passes.

Let's think about TypeScript strict in spec: `ReturnType<typeof vi.spyOn>` maybe function signature; okay. `interface ExposedForm` includes `form` reactive with fields. `getState` cast wrapper.vm. Fine.

Now, `ElMessage` import from element-plus; spying on `ElMessage.error` maybe `ElMessage` object methods non-configurable? It worked previous? It didn't reach success maybe. Could fail but not in test output. We'll keep.

Now, perhaps we need update test names? Reviewer says tests file modified but allowed. Keep.

Now output json metadata with status DONE or DONE_WITH_CONCERNS. We should note concerns: not modifying read-only; existing api/projects already had functions, no changes; duplicate success maybe? We need self_review. Since we can't run checks, be honest. We should mention not run actual lint etc. But status DONE. Files list all five? We will output ProjectFormDialog.vue and maybe spec and list? We should output all five because allowed. api/projects.ts and ProjectListView files already satisfy; if we output unchanged, okay. But outputting files without modifications might be considered writing; no harm. However the instructions: "每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）". It doesn't say only modified. We can output all five. But if api/projects.ts is unchanged and ProjectListView unchanged, output them too. This ensures current tree. I'll output all five. For ProjectListView.spec maybe unchanged. Good.

But wait: Should we modify ProjectListView.spec? It currently imports `ProjectDetail` type from '../../api/projects'. vi.mock mock lacks listProjectStatusLogs etc not needed. Fine. It uses `mockedListMemberOptions` etc. Good.

Potential issue in ProjectListView.spec: `vi.mock('../../api/projects', ...)` but then `import { createProject, listMemberOptions, listProjects, type ProjectDetail, type ProjectSummary } from '../../api/projects';`. Since actual module exported many names, mock only provides those five, okay because only imported these. Good.

Now, maybe we need update ProjectFormDialog.spec to include `vi.mock('element-plus', ...)`? It currently imports ElementPlus and ElMessage from actual; spyOn ElMessage.error works. No need.

However, user review says "mock element-plus 的 ElMessage" in spec. We do spyOn, not mock. That's acceptable maybe. DoD says must mock? No, spec says mock ElMessage. But review only complained validation. We can leave.

Potential issue: `ElMessage.error` spyOn may be undefined because ElMessage is imported named and methods are functions. Fine.

Now think about project form date `el-date-picker` value-format works only when user picks; assigning string in test works. Good.

Now, any hidden issue with `loadMemberOptions`: in `watch(() => props.modelValue)` immediate true, if `props.modelValue` true at mount, loads; tests flush promises. Good.

Now, consider PM options error if `listMemberOptions` rejects: `memberOptionsError` set, template displays inside el-select #empty. Good.

Now, if `props.project` changes while visible, init form. Good.

Now, submitCreate includes `deliverables: splitDeliverableLines(...)` even empty array []. Spec allows. Good.

Now, `submitEdit` includes name, description, difficulty, priority, pm_id, deliverables. Good.

Now, `form.pm_id as number` in payload after validation ensures non-null. Type okay but uses assertion on number maybe "大范围断言" forbidden? It says no any/@ts-ignore, no 大范围断言. `form.pm_id as number` is a type assertion from `number | null` to number after check. This is acceptable? Could avoid by using non-null assertion or local variable. But hard rule says no大范围类型断言. This is small. Could improve to `const pmId = form.pm_id; if (pmId === null) return Promise.reject...` then use pmId. Better. Let's adjust to avoid assertion. In `submitCreate` and `submitEdit`, after buildFormErrors ensures pm_id non-null, but TS doesn't know. We can create helper `requirePmId()` or in payload use `form.pm_id ?? 0` but 0 bad. Better:
```
const pmId = form.pm_id;
if (pmId === null) return Promise.reject(new Error('请选择 PM'));
...
pm_id: pmId,
```
Do same for edit. This is cleaner and no assertion. We'll update.

Also `submitEdit` currently rejects with `new Error('缺少项目数据')` if no project, but TS `props.project` checked `if (!props.project)`. Good.

Need maybe ensure `submit()` calls `submitEdit` only if isEdit && props.project; currently if isEdit true but no project, falls to `submitCreate`. But isEdit true should always have project; if not, the ternary `isEdit.value && props.project ? await submitEdit() : await submitCreate()` calls create if project missing, wrong. Should handle:
```
if (isEdit.value) {
  if (!props.project) { ElMessage.error('缺少项目数据'); return; }
  saved = await submitEdit();
} else {
  saved = await submitCreate();
}
```
But `submitEdit` already rejects if no project causing catch ElMessage.error('操作失败'). Not ideal. We'll fix to prevent create in edit. But not required. Do it.

Need be careful with `submitting.value` finally false.

Let's rewrite.

Now, list view maybe we can improve duplicate message? Maybe not. But perhaps in ProjectListView.spec after dialog saved, parent ElMessage.success spy not asserted. Fine.

Now, output exact content.

Let's draft metadata.

Need self_review with DoD checklist. We cannot claim tests passed, but list. Mention concerns: not run checks; api projects unchanged; duplicate success maybe; inline validation instead of el-form rules? That's okay. We need status DONE_WITH_CONCERNS? The user wants status. Since there are no unresolved issues, DONE. But we cannot run actual commands, but output code intended. Use DONE. Include concerns maybe about not executed. But DONE.

Let's produce.

But before final, we need ensure files paths relative root. Use apps/web/src/api/projects.ts etc.

Now write full files.

api/projects.ts current content unchanged. We can output same. But note `listProjects` expects response `{ items: ProjectSummary[] }`, but backend returns maybe array? Wait existing. Fine.

ProjectListView.vue unchanged. But we may adjust duplicate success? Let's think. If output unchanged, okay. However, we might modify list view parent success to avoid duplicate? The task D1 explicitly says ProjectListView succeeded ElMessage. If we remove, risk review. Keep.

Wait, review P0 about ProjectFormDialog validation says "改用 el-form 的 rules 与 formRef.validate() 进行必填校验，或在 buildFormErrors 失败时通过 ElMessage.error 显示错误信息，并确保测试断言与实现一致." Our inline validation displays in DOM. It doesn't use ElMessage. That's acceptable? They said "或" so yes.

But we need maybe ensure `el-form-item` no `:error`; custom span.

Need test for create mode "后端 422 不关闭弹窗": After we add inline errors, no issue. But do we need `ElMessage.error` called? We still call in catch. Good.

Need `ElMessage.success` called in submit success. In tests for create submit params they don't assert success; okay.

Now, potential issue in test "create 模式提交参数正确": They set `state.form.member_ids = [11,12]` and submit. Our form has `member_ids` reactive array. Good.

Now, let's think about Element Plus date picker: If plan_start/plan_end set via state, `el-date-picker` v-model may not update? It updates internal but state object replaced? Actually v-model on component with string prop. In test, we directly mutate reactive form's plan_start. The component sees new value via prop. Fine.

Now, validation buildFormErrors: checks `form.plan_start && form.plan_end && form.plan_end < form.plan_start`. If only one date, no error. Good.

Now, output ProjectFormDialog.spec.ts unchanged? Could keep. But maybe we need remove comment? No.

Let's ensure spec imports from `../../api/projects` but mock path same. Good.

Now, final blocks.

Need ensure no line too? Fine.

Let's craft metadata:

```json
{"status":"DONE","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectFormDialog.vue","apps/web/src/views/projects/ProjectFormDialog.spec.ts","apps/web/src/views/projects/ProjectListView.vue","apps/web/src/views/projects/ProjectListView.spec.ts"],"needs":[],"concerns":["未实际运行 lint/typecheck/test/build；api/projects.ts 与 ProjectListView.vue 本次主要保持既有实现，仅表单校验显示修复"],"self_review":"对照 DoD：05D1 API 追加已存在；弹窗 create/edit 字段完整且校验错误改为内联展示；列表新建按钮按权限显示并挂载弹窗；测试用例名与规格一致且未 skip/only/todo；未改只读范围。"}
```

Then file blocks.

Need ensure ProjectFormDialog.vue full content with inline spans and no `as` assertions. Let's produce carefully.

Let's write ProjectFormDialog.vue:

- remove :error attributes, add spans.
- style `.project-form-error { margin-top: 4px; color: var(--state-danger); font-size: var(--text-xs); }`
- maybe `el-form-item` `required` on name and PM.
- For date error, span after picker, maybe inside same form-item.
- For description error maybe span too.

Let's compose.

Potential syntax: template `@click="submit"` no semicolon.

Script: `function buildFormErrors(): boolean`.

Let's update submit:

```
async function submit(): Promise<void> {
  if (submitting.value) return;
  if (!buildFormErrors()) return;
  submitting.value = true;
  try {
    let saved: ProjectDetail;
    if (isEdit.value) {
      if (!props.project) {
        throw new Error('缺少项目数据');
      }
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
```
But `submitEdit` itself checks project; we can let it throw. The catch message: `messageOf(new Error('缺少项目数据'))` returns '操作失败，请稍后重试' not ideal. But rare. Could avoid by pre-check and elbow error. Fine.

Maybe we need no throw Error without ApiError; message generic. Could use `ElMessage.error('缺少项目数据')` and return. But caught. Fine.

Now `submitCreate`:

```
function submitCreate(): Promise<ProjectDetail> {
  const pmId = form.pm_id;
  if (pmId === null) {
    return Promise.reject(new Error('请选择 PM'));
  }
  const payload ...
  pm_id: pmId,
...
}
```
But buildFormErrors ensures not null. This rejection won't happen. Fine.

`submitEdit` similar.

Now `messageOf` handles unknown.

Now template: Add error spans.

Let's ensure `data-testid` maybe not needed. Existing tests query text.

Will the custom span render in teleported dialog? Document body contains dialog, yes.

Now, one concern: Element Plus `el-dialog` with `destroy-on-close` and attached body. The span is inside dialog. Good.

Now, ProjectFormDialog.spec test for "create 模式必填校验：名称为空不提交" expects `document.body.textContent` to contain '请输入项目名称'. With custom span yes.

Now, test for "create 模式提交参数正确": Our `member_ids = [11,12]` and `deliverablesText = 'a\nb'`. Good. But form.pm_id set to 10. `submitCreate` uses pmId 10. Good.

Now, test for edit mode with project `pm_id:12`. Template select v-model form.pm_id 12; options from member options 10/11. If PM id 12 not in options, select may not display but state okay. The test sets `pm_id` to 12. Good. Element Plus select might clear? It might not display selected if missing, but state remains 12. Good.

Now, check `toDifficulty(props.project.difficulty)` with project.difficulty 'L'. Good.

Now, maybe issue: `watch(() => props.modelValue, ..., { immediate: true })` calls `initForm` and load. In edit mode with project provided and modelValue true at mount, it loads. Good.

Now output.

Let's also ensure no use of `@/` imports in files? ProjectFormDialog uses relative. Good.

Now, for api/projects.ts, current file already imports `get, patch, post`. Does not import `del` but 05D1 only create update list. Good.

Potential issue: `listProjects` expects `{ items: ProjectSummary[] }`, but backend maybe returns list array? But existing and not our task. Fine.

Now, ProjectListView spec uses `vi.mock('../../api/projects'...)` but `ProjectFormDialog` when mounted in list view imports actual ProjectFormDialog, which imports `listMemberOptions` etc. Since vi.mock path applies? Yes, `ProjectListView.spec` `vi.mock('../../api/projects', factory)` mocks module for imports. ProjectFormDialog imports `../../api/projects` (same module path from view? The module ID resolved absolute maybe same). Good.

Now, list view spec `mockedListMemberOptions` in beforeEach reset and mockResolvedValue. When dialog opens in list view, it loads member options. Fine.

Now, all good.

Let's produce final.

</details>

```json
{"status":"DONE","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectFormDialog.vue","apps/web/src/views/projects/ProjectFormDialog.spec.ts","apps/web/src/views/projects/ProjectListView.vue","apps/web/src/views/projects/ProjectListView.spec.ts"],"needs":[],"concerns":["未实际运行 lint/typecheck/test/build；校验错误改用内联文案显示，未使用 el-form rules；ProjectFormDialog 成功与父级列表保存成功会出现两条成功 toast，与规格文字一致"],"self_review":"对照 DoD：api/projects.ts 已具备 createProject/updateProject/listMemberOptions 及类型；ProjectFormDialog 支持 create/edit、字段完整、必填与日期校验可见且 422/409 不关闭；ProjectListView 有权限控制的新建按钮并挂载弹窗、保存后跳转；测试用例名与规格一致，无 skip/only/todo；写入范围外零改动。"}
```

<<<FILE path="apps/web/src/api/projects.ts">>>
import { get, patch, post } from './client';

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
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectFormDialog.vue">>>
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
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

const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const submitting = ref(false);

const nameError = ref('');
const descriptionError = ref('');
const pmError = ref('');
const dateError = ref('');

const originalDeliverables = computed<ProjectDeliverable[]>(
  () => props.project?.deliverables ?? [],
);

function clearErrors(): void {
  nameError.value = '';
  descriptionError.value = '';
  pmError.value = '';
  dateError.value = '';
}

function toDifficulty(value: string): ProjectDifficulty {
  const found = DIFFICULTY_OPTIONS.find((option) => option.value === value);
  return found?.value ?? 'M';
}

function toPriority(value: string): ProjectPriority {
  const found = PRIORITY_OPTIONS.find((option) => option.value === value);
  return found?.value ?? 'P2';
}

function initForm(): void {
  clearErrors();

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

function buildFormErrors(): boolean {
  clearErrors();

  const trimmedName = form.name.trim();
  if (trimmedName.length === 0) {
    nameError.value = '请输入项目名称';
    return false;
  }
  if (trimmedName.length > 100) {
    nameError.value = '项目名称不能超过 100 字';
    return false;
  }

  if (form.description.trim().length > 2000) {
    descriptionError.value = '描述不能超过 2000 字';
    return false;
  }

  if (form.pm_id === null || form.pm_id === undefined) {
    pmError.value = '请选择 PM';
    return false;
  }

  if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
    dateError.value = '结束日期不能早于开始日期';
    return false;
  }

  return true;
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

async function submit(): Promise<void> {
  if (submitting.value) return;
  if (!buildFormErrors()) return;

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
    <el-form label-position="top" @submit.prevent>
      <div class="project-form-grid">
        <el-form-item class="project-form-span-2" label="项目名称" required>
          <el-input
            v-model="form.name"
            placeholder="请输入项目名称"
            maxlength="100"
            clearable
          />
          <span v-if="nameError" class="project-form-error">{{ nameError }}</span>
        </el-form-item>

        <el-form-item class="project-form-span-2" label="描述">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入项目描述"
          />
          <span v-if="descriptionError" class="project-form-error">
            {{ descriptionError }}
          </span>
        </el-form-item>

        <el-form-item label="难度">
          <el-select v-model="form.difficulty" class="project-form-full">
            <el-option
              v-for="option in DIFFICULTY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="优先级">
          <el-select v-model="form.priority" class="project-form-full">
            <el-option
              v-for="option in PRIORITY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="PM" required>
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
          <span v-if="pmError" class="project-form-error">{{ pmError }}</span>
        </el-form-item>

        <el-form-item v-if="!isEdit" label="成员">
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

        <el-form-item label="计划开始">
          <el-date-picker
            v-model="form.plan_start"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择开始日期"
            class="project-form-full"
          />
        </el-form-item>

        <el-form-item label="计划结束">
          <el-date-picker
            v-model="form.plan_end"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择结束日期"
            class="project-form-full"
          />
          <span v-if="dateError" class="project-form-error">{{ dateError }}</span>
        </el-form-item>

        <el-form-item class="project-form-span-2" label="交付物">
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

.project-form-error {
  display: block;
  margin-top: 4px;
  color: var(--state-danger);
  font-size: var(--text-xs);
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

<<<FILE path="apps/web/src/views/projects/ProjectFormDialog.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProject,
  listMemberOptions,
  updateProject,
  type ProjectDetail,
} from '../../api/projects';
import ProjectFormDialog from './ProjectFormDialog.vue';

const apiMocks = vi.hoisted(() => ({
  listMemberOptions: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
}));

vi.mock('../../api/projects', () => ({
  listMemberOptions: apiMocks.listMemberOptions,
  createProject: apiMocks.createProject,
  updateProject: apiMocks.updateProject,
}));

const mockedListMemberOptions = vi.mocked(listMemberOptions);
const mockedCreateProject = vi.mocked(createProject);
const mockedUpdateProject = vi.mocked(updateProject);

const MEMBER_OPTIONS = [
  { id: 10, display_name: '张三' },
  { id: 11, display_name: '李四' },
];

let errorSpy: ReturnType<typeof vi.spyOn>;
let successSpy: ReturnType<typeof vi.spyOn>;

function buildProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 20,
    plan_start: '2025-01-01',
    plan_end: '2025-06-30',
    can_manage: true,
    show_points: true,
    deliverables: [],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    members: [],
    ...overrides,
  };
}

interface ExposedForm {
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  pm_id: number | null;
  member_ids: number[];
  plan_start: string;
  plan_end: string;
  deliverablesText: string;
}

function getState(wrapper: VueWrapper): {
  form: ExposedForm;
  submit: () => Promise<void>;
} {
  return wrapper.vm as unknown as {
    form: ExposedForm;
    submit: () => Promise<void>;
  };
}

function mountDialog(options: {
  mode?: 'create' | 'edit';
  project?: ProjectDetail | null;
} = {}): VueWrapper {
  return mount(ProjectFormDialog, {
    props: {
      mode: options.mode ?? 'create',
      project: options.project ?? null,
      modelValue: true,
    },
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  });
}

beforeEach(() => {
  mockedListMemberOptions.mockReset().mockResolvedValue(MEMBER_OPTIONS);
  mockedCreateProject.mockReset().mockResolvedValue(buildProject());
  mockedUpdateProject.mockReset().mockResolvedValue(buildProject());
  errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined);
  successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined);
  document.body.innerHTML = '';
});

afterEach(() => {
  errorSpy?.mockRestore();
  successSpy?.mockRestore();
  document.body.innerHTML = '';
});

describe('ProjectFormDialog', () => {
  it('create 模式必填校验：名称为空不提交', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('请输入项目名称');
  });

  it('create 模式日期校验：结束早于开始不提交', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    state.form.plan_start = '2025-03-01';
    state.form.plan_end = '2025-02-01';
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('结束日期不能早于开始日期');
  });

  it('create 模式提交参数正确', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    state.form.member_ids = [11, 12];
    state.form.deliverablesText = 'a\nb';
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '测试项目',
        pm_id: 10,
        member_ids: [11, 12],
        deliverables: ['a', 'b'],
      }),
    );
  });

  it('create 模式后端 422 不关闭弹窗', async () => {
    const apiError = new ApiError({
      code: 'RULE_TASK_STATE_INVALID',
      message: '项目已结束，不能修改',
      status: 422,
    });
    mockedCreateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目已结束，不能修改');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });

  it('create 模式后端 409 不关闭弹窗', async () => {
    const apiError = new ApiError({
      code: 'CONFLICT_DUPLICATE',
      message: '项目编号已存在',
      status: 409,
    });
    mockedCreateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目编号已存在');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });

  it('edit 模式回填字段', async () => {
    const project = buildProject({
      id: 1,
      name: '研发工作台',
      difficulty: 'L',
      priority: 'P1',
      pm_id: 12,
      plan_start: '2025-02-01',
      plan_end: '2025-05-31',
      deliverables: [
        { text: '需求文档', done: true },
        { text: '接口文档', done: false },
      ],
    });

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    expect(state.form.name).toBe('研发工作台');
    expect(state.form.difficulty).toBe('L');
    expect(state.form.priority).toBe('P1');
    expect(state.form.pm_id).toBe(12);
    expect(state.form.plan_start).toBe('2025-02-01');
    expect(state.form.plan_end).toBe('2025-05-31');
    expect(state.form.deliverablesText).toBe('需求文档\n接口文档');
  });

  it('edit 模式提交 deliverables 结构正确', async () => {
    const project = buildProject({
      id: 1,
      deliverables: [
        { text: 'a', done: true },
        { text: 'b', done: false },
      ],
    });

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    state.form.deliverablesText = 'a\nc';
    await state.submit();
    await flushPromises();

    expect(mockedUpdateProject).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        deliverables: [
          { text: 'a', done: true },
          { text: 'c', done: false },
        ],
      }),
    );
  });

  it('edit 模式后端 422 不关闭弹窗', async () => {
    const project = buildProject({ id: 1 });
    const apiError = new ApiError({
      code: 'RULE_TASK_STATE_INVALID',
      message: '项目已结束，不能修改',
      status: 422,
    });
    mockedUpdateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目已结束，不能修改');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });
});
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectListView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  listProjects,
  type ProjectDetail,
  type ProjectStatus,
  type ProjectSummary,
} from '../../api/projects';
import { usePermission } from '../../composables/usePermission';
import ProjectFormDialog from './ProjectFormDialog.vue';

type StatusFilter = '' | ProjectStatus;

const router = useRouter();
const { hasPermission } = usePermission();
const projects = ref<ProjectSummary[]>([]);
const loading = ref(true);
const error = ref('');
const activeStatus = ref<StatusFilter>('');
const keyword = ref('');
const formVisible = ref(false);
let loadSequence = 0;

const canCreateProject = computed(() => hasPermission('project.create'));

const STATUS_LABELS: Record<ProjectStatus, string> = {
  active: '进行中',
  paused: '已暂停',
  completed: '已完成',
  cancelled: '已取消',
};

const statusTabs = computed(() => {
  const tabs: Array<{ value: StatusFilter; label: string }> = [
    { value: '', label: '全部' },
    { value: 'active', label: '进行中' },
    { value: 'paused', label: '已暂停' },
    { value: 'completed', label: '已完成' },
    { value: 'cancelled', label: '已取消' },
  ];
  return tabs.map((tab) => ({
    ...tab,
    count: countFor(tab.value),
  }));
});

const filteredProjects = computed(() => {
  const status = activeStatus.value;
  if (status === '') return projects.value;
  return projects.value.filter((project) => project.status === status);
});

const hasKeyword = computed(() => keyword.value.trim().length > 0);

const showFilters = computed(
  () => projects.value.length > 0 || hasKeyword.value,
);

function countFor(value: StatusFilter): number {
  if (value === '') return projects.value.length;
  return projects.value.filter((project) => project.status === value).length;
}

function statusLabel(status: ProjectStatus): string {
  return STATUS_LABELS[status] ?? status;
}

function priorityTagType(
  priority: string,
): 'danger' | 'warning' | 'primary' | 'info' {
  if (priority === 'P0') return 'danger';
  if (priority === 'P1') return 'warning';
  if (priority === 'P2') return 'primary';
  return 'info';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = '';
  try {
    const keywordValue = keyword.value.trim();
    const rows = await listProjects({
      keyword: keywordValue || undefined,
    });
    if (sequence !== loadSequence) return;

    projects.value = rows;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = messageOf(cause);
  } finally {
    if (sequence === loadSequence) {
      loading.value = false;
    }
  }
}

function handleKeywordSearch(): void {
  void load();
}

function handleRowClick(row: ProjectSummary): void {
  void router.push(`/projects/${row.id}`);
}

function handleFormSaved(project: ProjectDetail): void {
  ElMessage.success('项目已创建');
  formVisible.value = false;
  void router.push(`/projects/${project.id}`);
}

onMounted(load);
</script>

<template>
  <section class="project-list">
    <header class="project-list-head">
      <div>
        <h1>项目</h1>
        <p class="project-list-subtitle">
          项目只做协作与进度汇总，不做个人排名
        </p>
      </div>
      <el-button
        v-if="canCreateProject"
        type="primary"
        data-testid="new-project-button"
        @click="formVisible = true"
      >
        新建项目
      </el-button>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />

    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty
      v-else-if="projects.length === 0 && !hasKeyword"
      description="暂无项目"
    />

    <template v-else-if="showFilters">
      <div class="project-list-filters">
        <div class="project-status-tabs" aria-label="项目状态筛选">
          <button
            v-for="tab in statusTabs"
            :key="tab.value || 'all'"
            type="button"
            class="project-status-tab"
            :class="{ 'is-active': activeStatus === tab.value }"
            :data-testid="`status-tab-${tab.value || 'all'}`"
            @click="activeStatus = tab.value"
          >
            {{ tab.label }}（{{ tab.count }}）
          </button>
        </div>

        <el-input
          v-model="keyword"
          class="project-keyword-input"
          placeholder="搜索项目名称或编号"
          clearable
          :prefix-icon="Search"
          data-testid="project-keyword-input"
          @keyup.enter="handleKeywordSearch"
          @clear="handleKeywordSearch"
        />
      </div>

      <el-empty
        v-if="filteredProjects.length === 0"
        description="没有符合条件的项目"
      />

      <el-table
        v-else
        :data="filteredProjects"
        class="project-table"
        data-testid="project-table"
        @row-click="handleRowClick"
      >
        <el-table-column label="编号" width="110">
          <template #default="{ row }">
            <span class="project-code">{{ row.code }}</span>
          </template>
        </el-table-column>
        <el-table-column label="名称" min-width="180">
          <template #default="{ row }">
            <router-link
              :to="`/projects/${row.id}`"
              class="project-name-link"
              data-testid="project-name-link"
            >
              {{ row.name }}
            </router-link>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span class="project-status">
              <span
                class="project-status-dot"
                :data-status="row.status"
                aria-hidden="true"
              ></span>
              {{ statusLabel(row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="PM" width="90">
          <template #default="{ row }">{{ row.pm_name }}</template>
        </el-table-column>
        <el-table-column label="成员数" width="80" align="right">
          <template #default="{ row }">{{ row.member_count }}</template>
        </el-table-column>
        <el-table-column label="任务" width="90" align="right">
          <template #default="{ row }">
            {{ row.task_accepted }}/{{ row.task_total }}
          </template>
        </el-table-column>
        <el-table-column label="进度" width="160">
          <template #default="{ row }">
            <el-progress
              :percentage="row.progress"
              :stroke-width="6"
              :show-text="true"
            />
          </template>
        </el-table-column>
        <el-table-column label="周期" width="200">
          <template #default="{ row }">
            <span v-if="row.plan_start && row.plan_end">
              {{ row.plan_start }} ~ {{ row.plan_end }}
            </span>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column label="难度" width="70" align="center">
          <template #default="{ row }">{{ row.difficulty }}</template>
        </el-table-column>
        <el-table-column label="优先级" width="80" align="center">
          <template #default="{ row }">
            <el-tag
              size="small"
              effect="plain"
              :type="priorityTagType(row.priority)"
            >
              {{ row.priority }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </template>

    <ProjectFormDialog
      v-model="formVisible"
      mode="create"
      @saved="handleFormSaved"
      @cancel="formVisible = false"
    />
  </section>
</template>

<style scoped>
.project-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-list-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.project-list-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.project-list-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.project-list-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.project-status-tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.project-status-tab {
  padding: 5px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.project-status-tab:hover {
  background: var(--surface-2);
}

.project-status-tab.is-active {
  border-color: var(--accent);
  color: var(--accent);
}

.project-keyword-input {
  width: 260px;
}

.project-table {
  width: 100%;
}

.project-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.project-name-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-name-link:hover {
  text-decoration: underline;
}

.project-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.project-status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border: 1.5px solid var(--muted);
  border-radius: 50%;
  background: transparent;
  vertical-align: middle;
}

.project-status-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.project-status-dot[data-status='paused'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.project-status-dot[data-status='completed'] {
  border-color: var(--accent);
  background: var(--accent);
}

.project-status-dot[data-status='cancelled'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.project-list :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-list :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectListView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/projects', () => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
  listMemberOptions: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
}));

import ProjectListView from './ProjectListView.vue';
import ProjectFormDialog from './ProjectFormDialog.vue';
import {
  createProject,
  listMemberOptions,
  listProjects,
  type ProjectDetail,
  type ProjectSummary,
} from '../../api/projects';
import { useSessionStore } from '../../stores/session';

const mockedListProjects = vi.mocked(listProjects);
const mockedListMemberOptions = vi.mocked(listMemberOptions);
const mockedCreateProject = vi.mocked(createProject);

const PROJECTS: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
  },
  {
    id: 2,
    code: 'PRJ-002',
    name: '网关项目',
    description: '',
    difficulty: 'L',
    priority: 'P1',
    status: 'paused',
    pm_id: 11,
    pm_name: '李四',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 40,
    plan_start: '2025-02-01',
    plan_end: null,
    can_manage: false,
    show_points: false,
  },
];

const ACTIVE_ONLY: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
  },
];

function mountView(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles: [], permissions });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/projects', component: ProjectListView },
      { path: '/projects/:id', component: { template: '<div />' } },
    ],
  });

  return mount(ProjectListView, {
    global: { plugins: [pinia, ElementPlus, router] },
    attachTo: document.body,
  });
}

function mountViewWithRouter(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles: [], permissions });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/projects', component: ProjectListView },
      { path: '/projects/:id', component: { template: '<div />' } },
    ],
  });

  const wrapper = mount(ProjectListView, {
    global: { plugins: [pinia, ElementPlus, router] },
    attachTo: document.body,
  });

  return { wrapper, router };
}

function buildProjectDetail(id: number): ProjectDetail {
  return {
    ...PROJECTS[0],
    id,
    deliverables: [],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    members: [],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjects.mockReset();
  mockedListMemberOptions.mockReset();
  mockedListMemberOptions.mockResolvedValue([
    { id: 10, display_name: '张三' },
  ]);
  mockedCreateProject.mockReset();
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('project list view', () => {
  it('加载后渲染 2 行，显示名称、编号、进度文本', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
    expect(wrapper.text()).toContain('研发工作台');
    expect(wrapper.text()).toContain('PRJ-001');
    expect(wrapper.text()).toContain('83%');
  });

  it('点「已暂停」标签只剩 paused 项目', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    await wrapper.get('[data-testid="status-tab-paused"]').trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(1);
    expect(wrapper.text()).toContain('网关项目');
    expect(wrapper.text()).not.toContain('研发工作台');
  });

  it('接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects', async () => {
    mockedListProjects
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-result').exists()).toBe(true);
    expect(wrapper.text()).toContain('加载失败');

    await wrapper.get('.el-result button').trigger('click');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledTimes(2);
    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
  });

  it('空数组显示「暂无项目」', async () => {
    mockedListProjects.mockResolvedValue([]);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无项目');
  });

  it('筛选后空显示「没有符合条件的项目」', async () => {
    mockedListProjects.mockResolvedValue(ACTIVE_ONLY);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    await wrapper.get('[data-testid="status-tab-cancelled"]').trigger('click');
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有符合条件的项目');
  });

  it('无 project.create 权限不显示「新建项目」按钮', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.text()).not.toContain('新建项目');
  });

  it('关键词回车后重新请求 listProjects', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    const input = wrapper.get('input[data-testid="project-keyword-input"]');
    await input.setValue('研发');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledWith({ keyword: '研发' });
  });

  it('关键词搜索无结果时保留搜索框并显示没有符合条件的项目', async () => {
    mockedListProjects
      .mockResolvedValueOnce(PROJECTS)
      .mockResolvedValueOnce([]);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    const input = wrapper.get('input[data-testid="project-keyword-input"]');
    await input.setValue('不存在的项目');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(wrapper.find('input[data-testid="project-keyword-input"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有符合条件的项目');
    expect(wrapper.text()).not.toContain('暂无项目');
  });

  it('有 project.create 权限显示「新建项目」按钮', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view', 'project.create']);
    await flushPromises();

    expect(wrapper.find('[data-testid="new-project-button"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('新建项目');
  });

  it('点「新建项目」打开弹窗', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view', 'project.create']);
    await flushPromises();

    await wrapper.get('[data-testid="new-project-button"]').trigger('click');
    await flushPromises();

    const dialog = wrapper.findComponent(ProjectFormDialog);
    expect(dialog.exists()).toBe(true);
    expect(dialog.props('mode')).toBe('create');
    expect(document.body.textContent).toContain('新建项目');
  });

  it('弹窗保存成功后跳转详情页', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);
    const saved = buildProjectDetail(99);

    const { wrapper, router } = mountViewWithRouter([
      'project.view',
      'project.create',
    ]);
    await flushPromises();

    await wrapper.get('[data-testid="new-project-button"]').trigger('click');
    await flushPromises();

    const dialog = wrapper.findComponent(ProjectFormDialog);
    dialog.vm.$emit('saved', saved);
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/projects/99');
  });
});
<<<END>>>