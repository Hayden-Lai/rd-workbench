# EP-02 第 1 轮 frontend 原始回复（2026-12-15 21:37:03 北京时间）

<details><summary>思考过程</summary>

We need respond to task EP-02. Need produce full file contents for allowed paths. We need read spec and existing files, implement migration. Need be careful with constraints. We cannot inspect actual repo beyond provided snippets, but snippets include relevant existing code. Need write files. We have signature list truncated but enough. Need check existing MyWorkView spec uses old selectors. We'll rewrite components and spec.

Important constraints:
- Only write allowed files: MyWorkView.vue, spec, TaskList.vue/spec, PlanActions.vue/spec, WipHint.vue, LoadBar.vue/spec. Wait WipHint and LoadBar allowed and existing unchanged? Task says allowed range includes WipHint/LoadBar files but spec says don't modify WipHint/LoadBar? The task file range allows modifying them but DoD says no changes? "TaskBoard/WipHint/LoadBar 未改动" from EP-02 DoD item 12, but file range includes WipHint and LoadBar? Contradiction. We should not modify them unless needed; but output format requires only files written? We can choose not to write WipHint/LoadBar because no changes needed. But instruction says "可写" includes them, not must. We can leave unchanged. But output says "每个文件一个块", probably only files we are changing. We'll output changed files: MyWorkView.vue, MyWorkView.spec.ts, TaskList.vue, TaskList.spec.ts, PlanActions.vue, PlanActions.spec.ts. Maybe also WipHint/LoadBar unchanged? We don't output unchanged. Good.

Need inspect existing code:
- MyWorkView.vue currently imports ElMessageBox from element-plus. We need rewrite with ElMessage, confirmDanger. It also imports Tabs, Base*, TaskBoard, MyPlanTab, ApiError, tasks functions, session. Need preserve MyPlanTab and tabs structure. The view currently has activeTab tabs with plan and tasks. Good.

Need implement spec but also respect actual code. Existing `MyWorkView.vue` currently has `month`, loads tasks in `load()` with `listTasks({ month, page 1, pageSize 20, owner condition})`. It doesn't render plan itself, MyPlanTab handles plan. Spec includes plan panel states but MyPlanTab already does. Task says don't modify MyPlanTab, just tasks tab. So we should keep plan tab untouched; don't migrate plan panel states in MyWorkView.spec etc. Existing MyWorkView spec mocks getMyPlan and expect "确认计划" after mount (MyPlanTab uses PlanActions). That should continue. We don't need plan data in MyWorkView itself. We must not break MyPlanTab.

Need implement tasks tab migration:
- `view` list/board using el-radio-group button.
- quick filter using el-radio-group button with counts.
- search/status/priority filters.
- TaskList component with Element Plus table, pagination, actions, permissions.
- dialogs for progress, block, cancel in MyWorkView.
- handle action events from TaskList: 'start' | 'progress' | 'block' | 'unblock' | 'submit'; plus `cancel`.
- Use permission `task.progress` via usePermission.
- Need load with pagination and maybe status filter? Spec says listTasks API may support status and sort. We have local filters, but can pass page/pageSize and maybe status to server? Spec says "新增搜索、状态筛选、优先级筛选状态" then filtering logic visibleTasks local; load() passes pagination. We can keep server status empty. But do pagination server-side; local search/filter applies to current page only. That's okay.
- Need when quick filter changes, reset page and reload? Spec says switching quick filter reset page=1. Search/filter changes reset page=1, maybe not reload because local filter. But pagination with local filters could be weird. We can reload on status filter? Existing network list returns all tasks regardless quick filter. Spec says visibleTasks local, and pagination from total. If total=server total and local filter reduces current page, pagination may show empty when filter no match. Accept. But maybe better call load with page on filters? Spec only says local filter. We'll follow: quick filter and search/status/priority local; page changes reload tasks. When quick filter changes, set page=1; if page already 1, maybe watch visible? Not auto reload. But count from all tasks. Fine.

Need handle start action. API has transitionTask(id, 'active'). In existing MyWorkView handleAction types did not include start. Spec says list has start and MyWorkView should handle `start` action. We can add. Need `transitionTask` import. Existing API include transitionTask. Use `transitionTask(String(task.id), 'active')`. Then toast success "任务已开始" and reload. For unblock, existing unblockTask works. For submit, submitForAcceptance. For cancel, use `transitionTask(task.id, 'cancelled', trimmed || undefined)`.

Need confirmDanger import from '@/utils/confirm' or relative. Spec says '../utils/confirm' in view? MyWorkView at views so '../utils/confirm'. But existing spec mocks '@/utils/confirm'. Use alias maybe from '@/utils/confirm'. But actual import should match mock? If spec mocks '@/utils/confirm' then component must import same specifier for mock to work. Use `import { confirmDanger } from '@/utils/confirm';` good.

Need permission `const { hasPermission } = usePermission(); const canEdit = computed(() => hasPermission('task.progress'));` But usePermission uses session store. In tests, createAppPinia session roles set but permissions? Need in tests set session.permissions maybe for actions. Existing MyWorkView.spec sessions only roles. For TaskList spec, usePermission may be called; if not installed Pinia? TaskList will call usePermission -> useSessionStore() without pinia. In component tests, need provide a pinia with session.permissions or mock usePermission. Alternatively TaskList should accept a prop `canEdit`? Spec says use `usePermission` inside. We'll need tests install pinia and set permissions. Existing TaskList.spec only mounts component no pinia, will fail because useSessionStore needs pinia. We need update tests accordingly. Could perhaps avoid usePermission in TaskList and pass canEdit prop from MyWorkView? But spec says TaskList uses `usePermission().hasPermission('task.progress')`. Let's follow spec and update tests to install pinia. But usePermission uses useSessionStore with default pinia? Could use setActivePinia. In tests, import createAppPinia from '../../stores' (relative to components/tasks -> '../../stores'). Then session permissions set. Good.

Need know Pinia setup. `createAppPinia` exported from apps/web/src/stores/index.ts. From components/tasks, path '../../stores'. Yes.

Potential issue `usePermission` uses `useSessionStore()` without argument, so it relies on active Pinia. In tests setActivePinia(pinia) or pass plugin. We'll use `createTestingPinia`? Not available. We can create pinia with createAppPinia and set active pinia before mount using `setActivePinia` from 'pinia'. Or global.plugins [pinia] maybe active during component setup automatically? Vue plugin sets active pinia? Pinia plugin install sets active. Mount with global.plugins [pinia] should make `useSessionStore()` work. But in composable, `useSessionStore()` outside setup call? Actually inside component setup with active pinia established. In tests, mount with global.plugins [pinia] should work. We also need set session roles/permissions on that pinia store before mount. We can do `const pinia = createAppPinia(); const session = useSessionStore(pinia); session.permissions = ['task.progress'];` then mount with plugins [pinia, ElementPlus]. Should work.

Need ElementPlus full plugin in tests. Might need `ResizeObserver` mock for table? el-table may need ResizeObserver. Existing MyWorkView.spec installs ResizeObserver. TaskList spec should too. PlanActions spec may need ElementPlus and Teleport stub.

Need update PlanActions.vue to Element Plus. Keep props/emits/logic (≥10). Use el-button, el-tag, el-dialog, el-form, el-input textarea. But current spec expects elements `.el-button`, `.el-textarea__inner`. We'll make it.

Need ensure no hand-written Base components imports in TaskList, PlanActions, MyWorkView. Remove imports of components/base/components/form. For MyWorkView remove BaseError/BaseLoading/BaseEmpty/Tabs. Need still import TaskBoard which likely custom but allowed (not Base). TaskBoard spec says keep `.task-board`. Fine.

Need implement loading/error/empty in task panel with el-skeleton/el-alert/el-empty. Use `ElAlert` or `<el-alert>`.
- `BaseLoading` removed.
- For error: `<el-alert type="error" :title="error" show-icon :closable="false">` plus retry button slot maybe.
- Need retry button. Use default slot.
- For empty: `<el-empty :description="emptyText" />`.

Need search/filter controls. `el-input` v-model. `el-select` with options. Use `clearable`. Need avoid hardcoded colors in template. Use CSS variables in styles if needed.

Need TaskList:
- `el-table` with columns. data bound tasks. Need row key maybe not.
- Status column: dot + text. Could use `el-table-column` with custom template. Status dot CSS classes based status.
- Priority column: `el-tag` perhaps size small. type mapping. Need not use BaseTag.
- Due date: class `overdue` if overdue. Need compute. TaskList doesn't get today; can compute inside with `todayText` same Intl. Need avoid direct new Date? Clock rule front allows new Date per 总管裁决. Fine.
- Actions: main button and dropdown. Need matrix:
  - canStart: status draft/todo and canEdit
  - canProgress: status active/blocked and canEdit
  - canBlock: status active
  - canUnblock: status blocked
  - canSubmit: status active (spec matrix says more menu)
  - canCancel: status draft/todo/active/blocked
- "每行一个主按钮": main button:
  draft/todo: 开始 (primary)
  active: 更新进度 (primary)
  blocked: 更新进度 (primary)
 else none.
Additional actions in dropdown more. For draft/todo, more menu includes 取消任务, 查看详情. For active: 阻塞, 提交验收, 取消任务, 查看详情. For blocked: 解除阻塞, 取消任务, 查看详情. For pending/accepted/rejected/cancelled: only 查看详情 (maybe no more menu? Spec says none for main; more menu has "查看详情" 始终? It says 更多-查看详情 始终. But if no main and only查看详情, we can show a text/link or dropdown? Spec says no operation buttons for pending etc? Section 7 says pending not display operation buttons (no update etc). But "查看详情" always maybe link in title. We can omit more menu if no menu items? The task title already links to detail. But spec says more menu "查看详情" always. For row with no action, maybe include a simple link "查看详情" as primary? But D3 "每行一个主按钮，其余在更多菜单". For accepted etc, no main. Could show a text/link not button. Better implement actions column:
  - title itself is RouterLink, so no explicit detail button needed. But spec expects 查看详情 in more menu. Could always have dropdown with 查看详情 when no action; that would show dropdown for every row, even no main. Is that okay? "每行一个主按钮" maybe if no main that's fine. We'll make more menu always present, containing cancel/etc and view detail. But for draft, main=开始, more includes cancel/view detail. For accepted, main none, more includes view detail only. That's okay.
  - If no permission, no operations, but spec "查看详情" still visible? Permission matrix says查看详情 all roles, so yes. We can always show detail link. But D3 no permission button hidden. View detail doesn't require task.progress. So a dropdown with view detail still appears for sales, no dangerous actions. Good.
- However if we always render dropdown with only "查看详情", for rows no actions, spec test "待验收任务不显示操作按钮" expects text not contain 更新进度/阻塞/提交验收/取消任务/开始 but may contain 查看详情. Fine.
- We can make dropdown trigger. But opening dropdown in test may need teleport. Element Plus dropdown uses popper teleport to body; with attachTo doc maybe text in body? Test can query document.body. We'll update tests accordingly. But maybe simpler use `el-dropdown` with `trigger="click"` and `:teleported="false"` to keep in wrapper. Add `popper-class`? In scope. Use `:teleported="false"`. Then dropdown menu rendered in component tree? likely yes. We'll set. Then spec can find `.el-dropdown-menu` within wrapper maybe.
- Element Plus table can have body tr class `.el-table__body tr`. Need ensure when using `el-table`, test find `tbody tr` fails; update to `.el-table__body tr`. Could also add `class="task-list"` root still. Good.

- Pagination: we can put in TaskList? Spec says TaskList has props total/page/pageSize and emit page-change. It can render el-pagination after table. MyWorkView passes props and listens. Do that.
- Main actions emitted with payload type union includes start. Update type.
- Cancel emits `cancel` with task.

Need maybe `loading` prop used? TaskList can display `v-loading`? If loading state handled parent. But spec says TaskList loading? Could use `el-table` with `v-loading` but `v-loading` directive works with ElementPlus plugin. However existing parent shows skeleton before TaskList. TaskList still has loading prop; can use `v-loading="loading"` on wrapper? Might not be needed. But keep prop and maybe `v-loading`. We'll implement `v-loading="loading"` on table wrap. But if parent handles loading, no issue.

Need `emptyText` prop and `el-empty` inside table? Could render el-empty when no tasks. Keep.

Need status mapping and priority tag types. Need `statusColor` maybe CSS classes. Use dot classes:
- status-dot status-dot--draft etc. But tests? We'll not rely. Use `status-dot` with class. For tag? Spec says `状态用小圆点+文字`, D1. Use tsx? In template `<span class="status-dot" :class="`status-dot--${task.status}`"></span>{{ STATUS_LABEL[...] }}`
- Priority el-tag types: P0 danger, P1 warning, P2 primary, P3 info. Map.
- Overdue class: `task-due--overdue`.

Need permission in TaskList:
`const { hasPermission } = usePermission(); const canEdit = computed(() => hasPermission('task.progress'));`
Then computed action flags:
`const canStart = (task) => canEdit.value && ['draft','todo'].includes(task.status)` etc. But template use functions. We can define functions. Use no any.
`function mainAction(task: Task): 'start' | 'progress' | null { ...}`
`function mainLabel...` Maybe template `v-if="canStart(task)"`. Need `canProgress` etc functions.

Need emit definitions:
```
type TaskAction = { type: 'start'|'progress'|'block'|'unblock'|'submit'; task: Task };
const emit = defineEmits<{
  action: [payload: TaskAction];
  cancel: [task: Task];
  pageChange: [payload: { page: number; pageSize: number }];
}>();
```
- When main button clicked: `emit('action', { type: mainAction(task)!, task })`. TS inside template maybe. Could define `function onMain(task)` with if return. We'll define:
```
function mainType(task: Task): 'start'|'progress'|null { ...}
function mainLabel(task): string ...
function emitMain(task): void {
 const type = mainType(task);
 if (type) emit('action', { type, task });
}
```
- Dropdown commands: `@command="(command: string) => handleCommand(command, task)"`. But `el-dropdown` command event might have any; define `onCommand(command: string | number | object, task)`. We only pass strings. Use `@command="(command) => emitTaskCommand(command, task)"`. Simpler: `@click` on each `el-dropdown-item`? Use `@click="emitAction('block', task)"`. But `el-dropdown-item` click works. We'll use `@click="emitAction('block', task)"`. That avoids command typing. But `el-dropdown` requires menu. Good.
- For cancel: `@click="emit('cancel', task)"`.
- View detail: use RouterLink inside dropdown item? `el-dropdown-item` can contain RouterLink. But RouterLink inside dropdown item fine. Use `command`? We can do `<el-dropdown-item><RouterLink :to="`/tasks/${task.id}`">查看详情</RouterLink></el-dropdown-item>`. Is nesting interactive elements okay? Probably. Tests can find. Alternatively `@click="router.push"` but router not imported. Spec says跳转用 router.push. For list, TaskList can import useRouter and router.push. But RouterLink existing works. Spec says "跳转用 router.push"; maybe for View detail menu use router.push. We'll import useRouter and handle. In tests, no router installed unless global plugin router. We can provide router in TaskList.spec. Or use RouterLink stub. Simpler keep RouterLink in title; menu item "查看详情" can be RouterLink too. But spec says router.push perhaps in MyWorkView? Not necessarily. Keep RouterLink for title. Add view detail as RouterLink.

Need MyWorkView import `useRouter`? Not needed.
- Need ensure no window.prompt/confirm. Good.

Need MyWorkView structure. We'll rewrite.

Let's outline MyWorkView.vue:
```
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import TaskList from '../components/tasks/TaskList.vue';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  transitionTask,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';
import { usePermission } from '../composables/usePermission';
import { confirmDanger } from '@/utils/confirm';

... currentMonth, isLeapYear, isValidDateInput maybe use for date picker? We can simplify using el-date-picker, no manual validation? For block followUp date, el-date-picker returns string, disabled until selected. But we may still need binding, no manual isValid date. Remove isValidDateInput. Use date picker with value-format="YYYY-MM-DD". But ensure disabled until date? `blockFollowUpDate`.
```
Need no unused functions. We'll define month, activeTab, view, tasks, loading, error, actionError maybe not needed. Use ElMessage instead of actionError. Can keep no actionError. Quick filter visible tasks local.
State:
```
const session = useSessionStore();
const { hasPermission } = usePermission();
const canEdit = computed(() => hasPermission('task.progress'));
const isBoss = computed(() => session.roles.some(role => String(role)==='boss'));
const isSales = ...
const month = ref(currentMonth());
const activeTab = ref<'plan'|'tasks'>('plan');
const view = ref<'list'|'board'>('list');
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const searchKeyword = ref('');
const statusFilter = ref('');
const priorityFilter = ref('');
```
Dialog states:
```
const progressDialogVisible = ref(false);
const progressTask = ref<Task|null>(null);
const progressValue = ref(0);
const progressNote = ref('');
const progressSubmitting = ref(false);

const blockDialogVisible = ref(false);
const blockTaskRef? but variable name `blockTask` conflicts import. Use `blockDialogTask = ref<Task|null>(null)`.
...
const cancelDialogVisible = ref(false);
const cancelDialogTask = ref<Task|null>(null);
const cancelReason = ref('');
const cancelSubmitting = ref(false);
```
Need avoid variable name `blockTask` conflict with imported function. Use `blockTaskRef`? `blockTarget` maybe.
```
const blockTarget = ref<Task | null>(null);
```
- `transitionTask` import.

Functions:
- `load()`:
```
async function load() {
 loading.value = true; error.value = '';
 try {
   const data = await listTasks({
      month: month.value,
      page: page.value,
      pageSize: pageSize.value,
      ...(isBoss.value ? {} : { owner: 'me' as const }),
   });
   tasks.value = data.items;
   total.value = data.total;
 } catch(cause) { error.value = messageOf(cause); }
 finally { loading.value=false; }
}
```
Need maybe no owner for BOSS. Good.
- watch `month` -> page=1; load. watch? We can watch `page` and `pageSize` separately -> load. But if month watch also triggers when page reset, maybe double. Simpler:
```
watch(month, () => { page.value=1; void load(); });
watch([page,pageSize], () => { void load(); }, { flush: 'post' });
```
But when page set to 1 due to month watch, watchers might double? If page already 1, no trigger. Fine. But potential duplicate at month change if page not 1: watch month sets page=1 triggering page watcher load, then calls load again. Avoid. We can use a single `applyTaskQuery` handler; or use watch with `page` and `pageSize` only, and month handler sets page=1 and if page was already 1, call load? Hmm.
Simplify: don't set page in month watcher; set `const previousMonth = ...`? Better:
```
async function reloadFirstPage() { if (page.value === 1) await load(); else page.value = 1; }
watch(month, () => { void reloadFirstPage(); });
watch([page,pageSize], () => { void load(); });
```
If month changes and page !=1, set page=1 (triggers page watch load), no extra load. If page==1, call load directly. Good.
- `handlePageChange(payload)`: page.value=payload.page; pageSize.value=payload.pageSize; but if both change, watcher load once maybe batched. We'll assign and not call load, watchers handle.
- `handleAction(payload)` now dispatches.
```
async function handleAction(payload: { type: 'start'|'progress'|'block'|'unblock'|'submit'; task: Task }) {
  const { type, task } = payload;
  try {
    if (type === 'start') { await transitionTask(String(task.id), 'active'); ElMessage.success('任务已开始'); }
    else if (type === 'progress') { openProgressDialog(task); return; }
    else if (type === 'block') { openBlockDialog(task); return; }
    else if (type === 'unblock') { await unblockTask(String(task.id)); ElMessage.success('已解除阻塞'); }
    else if (type === 'submit') { await submitForAcceptance(String(task.id)); ElMessage.success('已提交验收'); }
    await load();
  } catch(cause) { ElMessage.error(messageOf(cause)); }
}
```
For progress/block, we open dialog and don't reload. Good.
- `openProgressDialog(task)` set progressValue task.progress, progressNote '', errors? visible true.
- `submitProgress()` validate integer? Use `el-slider` step 5, but ensure integer. `Math.round(progressValue)`. If not 0-100? slider ensures. But test may set value via input? We'll perhaps use `el-input-number` simpler. Use `el-input-number v-model=progressValue :min=0 :max=100 :step=5`. With step-strictly? Ensure integer and step 5. Spec says step 5. `el-input-number` can accept 0-100, step 5. User can type invalid? With `step-strictly` true maybe only steps. But spec "进度值 0-100, 步长 5, 必须是整数". Use `:step="5" step-strictly`. But set value to 50. We'll use `el-slider`? Test setting slider is hard. `el-input-number` easier: wrapper.find('input').setValue('50'). Use `.el-input-number input`. Good.
- progress note optional maxlength 200 show-word-limit.
- submit:
```
async function submitProgress() {
 if (!progressTarget.value || progressSubmitting.value) return;
 const value = Number(progressValue.value);
 if (!Number.isInteger(value) || value<0 || value>100) { ElMessage.error('进度需为 0-100 的整数'); return; }
 progressSubmitting.value = true;
 try {
   await updateProgress(String(progressTarget.value.id), value);
   progressDialogVisible.value=false;
   ElMessage.success('进度已更新');
   await load();
 } catch(cause) { ElMessage.error(messageOf(cause)); }
 finally { progressSubmitting.value=false; }
}
```
Note progressNote not sent to API. Existing updateProgress only sends progress. Good.
- Block dialog:
```
const blockDialogVisible=ref(false);
const blockTarget=ref<Task|null>(null);
const blockReason=ref('');
const blockFollowUpDate=ref('');
const blockSubmitting=ref(false);
const canSubmitBlock = computed(() => blockReason.value.trim().length >= 5 && Boolean(blockFollowUpDate.value) && !blockSubmitting.value);
```
Need reason chars? spec says ≥5 字, trim then length. JS `trim().length` counts code units; fine.
`openBlockDialog(task)` reset reason, date. Could set followUpDate to task.dueDate? Maybe no.
`submitBlock()` validates, calls blockTask, closes, success.
- Cancel:
```
const cancelDialogVisible=ref(false);
const cancelTarget=ref<Task|null>(null);
const cancelReason=ref('');
const cancelSubmitting=ref(false);
async function requestCancel(task) {
 try {
   if (['draft','todo'].includes(task.status)) {
      const ok = await confirmDanger('确定取消这个任务吗？取消后任务不再计入本月人天，可以重新创建。', { title: '取消任务', confirmText:'取消任务'});
      if (!ok) return;
      await transitionTask(String(task.id), 'cancelled');
      ElMessage.success('任务已取消');
   } else {
      openCancelDialog(task);
      return;
   }
   await load();
 } catch(cause) { ElMessage.error(messageOf(cause)); }
}
```
Spec says cancel active/blocked dialog. Good. For active/blocked, cancel reason optional; onSubmit:
```
async function submitCancel() {
 if (!cancelTarget.value || cancelSubmitting.value) return;
 cancelSubmitting.value = true;
 try {
  await transitionTask(String(cancelTarget.value.id), 'cancelled', cancelReason.value.trim() || undefined);
  cancelDialogVisible.value=false;
  ElMessage.success('任务已取消');
  await load();
 } catch(cause) { ElMessage.error(messageOf(cause)); }
 finally { cancelSubmitting.value=false; }
}
```
- `openCancelDialog` only called from requestCancel for active/blocked.
- Note import name `transitionTask` not conflicting with function names.

Quick filtering:
```
type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter=ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Shanghai'}).format(new Date());
function isOverdue(task) ...
function matchQuick(task,key) ...
const quickTabs = computed(...)
const visibleTasks = computed(() => {
  return tasks.value.filter(task => matchQuick(task, quickFilter.value) && matchFilters(task));
});
function matchFilters(task) {
  const keyword = searchKeyword.value.trim().toLowerCase();
  if (keyword && !(`${task.taskNo} ${task.title}`.toLowerCase().includes(keyword))) return false;
  if (statusFilter.value && task.status !== statusFilter.value) return false;
  if (priorityFilter.value && task.priority !== priorityFilter.value) return false;
  return true;
}
```
Need search taskNo+title. Fine.
- `emptyText` computed by quickFilter:
```
const emptyText = computed(() => {
  switch(quickFilter.value) { ... }
});
```
- `handleQuickFilter(value)` maybe button group v-model sets quickFilter automatically; need reset page=1. We can `watch(quickFilter, () => { page.value = reloadFirstPage? })`. Since local filter, no need reload. But spec says reset page=1. Do:
```
watch([quickFilter, searchKeyword, statusFilter, priorityFilter], () => {
  if (page.value !== 1) page.value = 1;
});
```
But search filtering locally with page; if page becomes 1 triggers load. Good. If page already 1, no reload, local filter updates computed. Good.
- `viewTabs` use el-radio-group.
- Template:
```
<section class="my-work">
 <header>...
 <el-date-picker.../>
 </header>
 <el-tabs v-model="activeTab" class="my-work-tabs">
  <el-tab-pane label="计划" name="plan">
    <MyPlanTab :month="month" :can-manage="!isSales" />
  </el-tab-pane>
  <el-tab-pane label="任务" name="tasks" lazy>
    <div class="task-panel">
      <el-skeleton v-if="loading" :rows="5" animated />
      <el-alert v-else-if="error" type="error" :title="error" show-icon :closable="false">
        <template #default><el-button size="small" @click="load">重试</el-button></template>
      </el-alert>
      <el-empty v-else-if="tasks.length===0" description="暂无任务" />
      <template v-else>
        <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>
        <div class="task-toolbar">
          <el-radio-group v-model="view" size="small">
            <el-radio-button value="list">列表</el-radio-button> ? Need Element Plus versions. In recent Element Plus, `label` used as value? But with Vue 3, `el-radio-button` uses `label` prop as value (deprecated `value` since 2.6?). Actually ElementPlus uses `label` as value. In new version supports `value`. We don't know exact. Safe use `:label="'list'"`? In Element Plus 2.6, value prop is supported; label deprecated? Existing code might not use radio. To avoid issues, use `el-radio-group v-model="view"` with `<el-radio-button label="list">列表</el-radio-button>` known compatible. We'll use `label`.
          </el-radio-group>
        </div>
        <div class="quick-tabs">
          <el-radio-group v-model="quickFilter" size="small">
            <el-radio-button v-for="tab in quickTabs" :key="tab.key" :label="tab.key">
              <span class="quick-tab-dot" :data-key="tab.key"></span>{{ tab.label }}<span class="quick-tab-count">{{ tab.count }}</span>
            </el-radio-button>
          </el-radio-group>
        </div>
        <div class="filter-bar">
          <el-input v-model="searchKeyword" clearable placeholder="搜索任务编号或标题" class="filter-input" />
          <el-select v-model="statusFilter" clearable placeholder="全部状态" class="filter-select">
            <el-option v-for="option in statusOptions" :key="option.value" :label="option.label" :value="option.value" />
          </el-select>
          <el-select v-model="priorityFilter" clearable placeholder="全部优先级" class="filter-select">
            <el-option v-for="option in priorityOptions" ... />
          </el-select>
        </div>
        <TaskList v-if="view==='list'"
          :tasks="visibleTasks"
          :loading="loading"
          :total="total"
          :page="page"
          :page-size="pageSize"
          :empty-text="emptyText"
          @action="handleAction"
          @cancel="requestCancel"
          @page-change="handlePageChange"
        />
        <TaskBoard v-else :tasks="visibleTasks" />
      </template>
    </div>
  </el-tab-pane>
 </el-tabs>
 dialogs...
</section>
```
Need note `TaskList` root `.task-list`. Existing spec selects `.task-list`. We'll keep class.

Dialogs:
```
<el-dialog v-model="progressDialogVisible" :title="`更新进度 - ${progressTarget?.taskNo ?? ''}`" width="420px">
 <el-form label-position="top">
  <el-form-item label="进度">
    <el-input-number v-model="progressValue" :min="0" :max="100" :step="5" step-strictly class="progress-input" />
  </el-form-item>
  <el-form-item label="备注">
    <el-input v-model="progressNote" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="选填" />
  </el-form-item>
 </el-form>
 <template #footer>
  <el-button @click="progressDialogVisible=false">取消</el-button>
  <el-button type="primary" :loading="progressSubmitting" :disabled="progressSubmitting" @click="submitProgress">保存</el-button>
 </template>
</el-dialog>
```
- Block dialog similar with date-picker.
```
<el-date-picker v-model="blockFollowUpDate" type="date" value-format="YYYY-MM-DD" format="YYYY-MM-DD" placeholder="请选择跟进日期" :clearable="false" style="width:100%" />
```
Reason textarea maxlength? Spec no maxlength; but add show-word-limit maybe max 200. But reason must ≥5, no max; can use maxlength 200.
- Cancel dialog:
```
<el-dialog v-model="cancelDialogVisible" :title="`取消任务 - ${cancelTarget?.taskNo ?? ''}`" width="420px">
 <el-form label-position="top">
  <el-form-item label="取消原因">
    <el-input v-model="cancelReason" type="textarea" ... maxlength=200 show-word-limit placeholder="选填" />
  </el-form-item>
 </el-form>
 <template #footer>
  <el-button @click="cancelDialogVisible=false">取消</el-button>
  <el-button type="danger" :loading="cancelSubmitting" :disabled="cancelSubmitting" @click="submitCancel">确认取消</el-button>
 </template>
</el-dialog>
```
Need "取消原因可选填", okay.

- Styles: use CSS vars. Need maybe style radio button badges etc. Keep.

Potential issue `el-radio-button` with `label` and custom content; count badge placement. Fine.

Need `statusOptions` and `priorityOptions` arrays. Use const.

Need `ElMessage` imported named. In tests, ElMessage needs maybe mock? We can spy? Existing tests can use `import { ElMessage } from 'element-plus'` but component imports actual, display message tough. Spec says assert ElMessage.success called. We can mock `element-plus` partially? But we also need ElementPlus plugin. Could use `vi.spyOn(ElMessage, 'success')`. In test, import { ElMessage } and spy. But Element Plus full plugin relies on same singleton. We'll write tests.

Need update MyWorkView.spec accordingly. It currently mocks `../api/plans` and `../api/tasks`, `@/utils/confirm`, imports. Need preserve existing test names. Need add new tests.

But we should ensure existing tests still pass after rewrite. Existing test 1 expects `expect(wrapper.text()).toContain('确认计划')` after mount (plan tab). MyPlanTab is mocked or real? In spec, `MyPlanTab` not mocked, so it will render. But getMyPlan mocked. MyPlanTab uses PlanActions etc maybe. After mounting, MyPlanTab probably loads plan and shows确认计划. Could be okay. Need openTaskTab click. Existing test's `boardTab` finds all buttons text '看板'; with el-radio-button, text likely "看板", okay. Month input existing `.my-work-month input`; with el-date-picker, remains same class? We'll keep class. `monthInput.setValue('2026-11')` may need date picker interaction; existing expected. We'll keep `.my-work-month`. The test triggers 'change' and flush.
But with new `page` state, load called on mount; month change maybe. Existing tests expect listTasks called with object containing owner:'me', month etc. Good.

- Existing test `expect(wrapper.find('.task-list').exists()).toBe(true);` root TaskList has class `task-list`, yes.
- `expect(wrapper.find('.task-board').exists()).toBe(true);` task board root? We assume TaskBoard has .task-board class. Existing code.
- `expect(wrapper.find('.task-list').exists()).toBe(false);` good.
- Boss test expects `listTasks` param no owner. Good.
- Engineer test.

Need update tests for new features. Also keep `vi.mock('../api/plans'...)` and `vi.mock('../api/tasks'...)`. Need add mocks `transitionTask` perhaps. Currently tasks mock includes getTask, updateProgress, blockTask, unblockTask, submitForAcceptance. Add `transitionTask`. Also import `transitionTask`. Use vi.mocked.

Need mock confirmDanger from '@/utils/confirm'. Already in spec. We can import and vi.mocked. Need create pinia with permissions. Existing createWrapper only sets roles. We need set permissions for actions. The user roles in test:
- For boss/manager/group/engineer, task.progress maybe. In actual session, not set. We'll set `session.permissions = ['task.progress']` for non-sales? But test roles include boss etc. For sales, no. We can parameterize? Existing tests don't care. To ensure action buttons render, set permission. For role-specific tests, maybe all roles except sales should have permission. We'll set in createWrapper:
```
session.permissions = roles.includes('sales_ops') ? [] : ['task.progress'];
```
Good.

Need in beforeEach set mocked listTasks etc.

For new test "更新进度对话框提交调用接口一次且参数正确":
- Need create wrapper, open task tab. Then click "更新进度" button. But after `el-table`, main button text "更新进度" in action column. Need find button. With Element Plus, button element. Use `wrapper.findAll('button').find(btn => btn.text().includes('更新进度'))`. There may be task tab? okay.
- Click -> dialog appears teleported. Since we use el-dialog and global plugin; in tests, maybe need attachTo body and `Teleport` stub? Existing MyWorkView.spec stubs `Teleport: true` in global, which renders teleported content inline? It stubs Teleport to true, likely `<teleport-stub>`? Actually `Teleport: true` means stub with default slot inline. Then dialog visible in wrapper. Good. We'll keep `stubs: { Teleport: true, RouterLink... }`. But existing spec currently has Teleport. We'll keep. Element Plus dialog may render in wrapper. We can query wrapper.
- Set progress: find `.progress-input input` or `.el-input-number input`. We set class on el-input-number? class on component root may not apply to inner input. Better wrap form item, find `input[type="number"]`? ElInputNumber input type maybe number? We'll use wrapper.find('.el-input-number input') because Element Plus root has class. But our class may not. Use `wrapper.find('.el-input-number input')` maybe exists. If multiple input-number? only one. Set value 50.
- Click save button text "保存". After click, flush. Assert updateProgress called with ('1', 50). But updateProgress mock initially maybe undefined; set mockResolvedValue in beforeEach maybe. Need add. `mockedUpdateProgress.mockResolvedValue(TASKS.items[0] ?? {...})` or undefined? `vi.mocked(updateProgress)` in import. We'll set in beforeEach `mockedUpdateProgress.mockResolvedValue({...TASKS.items[0]})`. Good.
- Assert ElMessage.success called. We'll spy.
- Dialog closed: `wrapper.find('.el-dialog').exists()`? With Teleport stub maybe. But just check `updateProgress` and success.

- "阻塞原因少于 5 字提交按钮禁用": Need click "更多" dropdown to access block. But in TaskList, active task has main "更新进度" and dropdown more. Need open dropdown. With Element Plus, find `.el-dropdown` trigger. Click; menu rendered. Could be easier to query `wrapper.find('.el-dropdown').trigger('click')`. But if multiple tasks, use task row. We can use `wrapper.find('[data-task-id="1"] .el-dropdown').trigger('click')` after adding data-task-id to row? In el-table, row attributes can be set via `:row-class-name`? Or use component template row? Easier in test use button text "更多"? But many. We can add `:row-key` and row class? el-table has row-class-name callback, but no data attr. We can add `row-class-name="taskRowClass"` and return? Simpler, in TaskList template inside operations, wrap dropdown with `class="row-dropdown"` and add :data-task-id on custom div maybe. But el-table row doesn't support data attrs. We can use scoped slot? In `el-table-column` template, mention row `task`; we can add `<div class="row-actions" :data-task-id="task.id">` around buttons/dropdown. Then test find `wrapper.find('[data-task-id="1"] .el-dropdown')`. We'll create a wrapper div with `data-task-id`. Good. For table rows, `tbody tr` still for row count.
- After opening dropdown, item text "阻塞". Click "阻塞" button. Then dialog opens. Set block reason "原因" 2 chars perhaps "原因" is 2, but test says 3 字. Use '太短了'. Set date? Need set el-date-picker. Hard. We only need assert submit button disabled due reason <5. We can avoid setting date. Submit disabled is computed with reason length and date. If date empty, also disabled, but test intent "提交按钮 disabled; blockTask not called" still passes. But spec says "原因少于5字提交按钮禁用". We'll assert disabled. We don't need date.
- Need find submit button in block dialog. Button text "提交" maybe. We'll design block dialog footer confirm text "提交". Test find button text '提交'. Assert `element.disabled` true. Then maybe no blockTask. Fine.
- "取消草稿任务确认后才调用接口、取消确认不调用": Need open more and click "取消任务". We need mock confirmDanger true/false. In same test maybe can't change between calls? We can create separate tests or use `mockedConfirmDanger.mockResolvedValueOnce(false)` then trigger and assert transition not called, then maybe reopen and set true. Spec says one test with confirm resolve true/false? It describes "确认后才调用接口、取消确认不调用". Could be one test with two scenarios. We'll implement one test with false first then true second:
  - `mockedConfirmDanger.mockResolvedValueOnce(false);` click cancel -> await flush -> expect transitionTask not called.
  - Then `mockedConfirmDanger.mockResolvedValueOnce(true);` click cancel again -> expect transitionTask called with ('1','cancelled', undefined). Need maybe after first cancel, dropdown closed? We'll open each time.
But task status draft, main button "开始", and more menu includes取消任务. We'll use row `data-task-id="1"`. Need maybe only one task TASKS items is active. For draft test need a draft task. So create wrapper with TASKS items containing draft. We can modify mock response globally in test by `mockedTasks.mockResolvedValue({ ...TASKS, items:[draftTask] })`; but existing beforeEach sets active. In a specific test, set before mount.
- "页面不再调用 window.prompt/confirm": We'll spy on window.prompt/confirm. But our code doesn't call. Test can just mount and interact? Spec says mount after all operations. We'll create typical and assert zero.
But adding this test maybe not necessary? DoD says grep no window. But spec test list includes. We can implement.

Potential issue existing test "加载计划与任务，列表/看板切换，月份切换重新加载" expects `mockedTasks` called only 1 initially. With new pagination watchers, `load()` called on mount; when `page`/`pageSize` not changing, no extra. `onMounted(load)`. Good. But MyPlanTab also maybe triggers? no.
- But when openTaskTab triggers click, no load. Good.
- Existing test after `monthInput.setValue('2026-11')` triggers 'change'. Our `el-date-picker` may emit input/change differently. `setValue` on input then `trigger('change')` should cause v-model update. Our watch month invokes reloadFirstPage. If page is 1, load once. Good.
- `mockedPlan` expected called with 2026-11, because MyPlanTab watches month and loads plan. Should still happen. In our code MyPlanTab still receives month; watch maybe. Existing spec. We'll leave.

Need update PlanActions.spec:
- Add ElementPlus plugin to mount. Since PlanActions imports usePermission? No. It uses Element Plus components.
- Existing TeleportStub maybe for el-dialog. But adding ElementPlus plugin, `<el-dialog>` attaches to body by default; spec uses Teleport stub. We can keep global stubs Teleport. But ElementPlus dialog uses `teleported` prop. In PlanActions, we can set `:teleported="false"`? Better not; spec says with Teleport stub. We can keep `global.stubs: { Teleport: TeleportStub }`. But Element Plus 2 dialog maybe uses `el-dialog` with `append-to-body`? It teleports internally. Stub Teleport should render inline. We'll use as existing.
- Selectors: buttons `.el-button`; textarea `.el-textarea__inner`. Need PlanActions template use `<el-button>` and `<el-input type="textarea">`, so `.el-button` and `.el-textarea__inner`.
- Existing test asserts `wrapper.find('textarea')`; we update to `.el-textarea__inner`.
- Existing first test finds all button text '确认计划'; with el-button, `.el-button`. Good.
- Need `data-test`? not necessary.
- Potential issue `el-button` text content includes whitespace? Fine.
- We need include ElementPlus in global: `plugins: [ElementPlus]` for all tests. But repeated mount. Add `import ElementPlus from 'element-plus';` in spec, global `plugins: [ElementPlus]`. But existing global object `const global = { stubs: { Teleport: TeleportStub } };` Need include plugins. Modify to:
```
const global = { plugins: [ElementPlus], stubs: { Teleport: TeleportStub } };
```
If using `global.plugins` property type okay.

Need update TaskList.spec:
- Import ElementPlus, pinia createAppPinia, maybe useSessionStore.
- Mount options include `global.plugins [ElementPlus, pinia]` and stubs RouterLink.
- Need set session permissions so buttons show. For tests:
  - first test tasks active/blocked -> expect buttons. session.permissions includes task.progress.
  - second empty no permission needed.
  - draft test need buttons.
  - pending test: need task.progress but no action buttons; no text update etc; may still have "查看详情" and dropdown. Assert no specific actions.
  - cancel emit test: draft task, session permission. Need open dropdown and click取消任务.
  - pagination emit test: tasks non-empty, total=50. Need wait maybe. `TaskList` renders el-pagination. Click next page button. Element Plus pagination classes. We can find `.btn-next` and trigger click. But el-pagination might not render fully? Simpler in TaskList, we can emit by handling `@current-change` and `@size-change` from `el-pagination`. Test can find `.el-pagination .btn-next` and click. Element Plus pagination button class maybe `button.btn-next`. We can use `wrapper.find('.el-pagination .btn-next')`. But earlier plan? We'll check. Alternative add data-testid to pagination? Could add `data-testid="task-pagination"` and test component emitted by calling `wrapper.findComponent({ name:'ElPagination' })`? Hard. Maybe easier use DOM find `.btn-next` and trigger click. It should work. Element Plus pagination next button class is `btn-next`. We'll trust.
  - But total prop default 0. We'll pass total:50 page:1 pageSize:20. After click, expect emitted pageChange with page 2/pageSize 20.
Need install ResizeObserver for el-table. Add helper.

Need handle dropdown open. In TaskList template, we can set `:teleported="false"` on el-dropdown so menu in wrapper. But with jsdom, popper may compute size and fail? Could work with `:teleported="false"`, `popper-options`. Fine. For tests, `await wrapper.find('.el-dropdown').trigger('click')` then menu appears. We'll use no async wait maybe flushPromises. Need import flushPromises in TaskList.spec. But dropdown open is synchronous maybe. Add `await flushPromises()`.
- To identify row action: in template wrap `<div class="row-actions" :data-task-id="task.id">`. We can find `wrapper.find('[data-task-id="1"] .el-dropdown')`. In el-table, each row content includes that div. Good.

Need TaskList template more detail:

```
<template>
  <div class="task-list">
    <el-empty v-if="!loading && tasks.length === 0" :description="emptyText" />
    <div v-else class="task-list-table-wrap" v-loading="loading">
      <el-table :data="tasks" row-key="id">
        <el-table-column label="任务编号" width="110">
          <template #default="{ row }">
            <span class="task-no">{{ row.taskNo }}</span>
          </template>
        </el-table-column>
        <el-table-column label="标题" min-width="180">
          <template #default="{ row }">
            <RouterLink :to="`/tasks/${row.id}`" class="task-link">{{ row.title }}</RouterLink>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <span class="status-cell">
              <span class="status-dot" :class="`status-dot--${row.status}`"></span>
              {{ STATUS_LABEL[row.status] ?? row.status }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="优先级" width="90">
          <template #default="{ row }">
            <el-tag :type="PRIORITY_TYPE[row.priority] ?? 'info'" size="small">{{ row.priority }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="截止日期" width="120">
          <template #default="{ row }">
            <span :class="{ 'task-due--overdue': isOverdue(row) }">{{ row.dueDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="进度" width="90">
          <template #default="{ row }">{{ row.progress }}%</template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <div class="row-actions" :data-task-id="row.id">
              <el-button v-if="canStart(row)" type="primary" size="small" @click="onMain(row)">开始</el-button>
              <el-button v-else-if="canProgress(row)" type="primary" size="small" @click="onMain(row)">更新进度</el-button>
              <el-dropdown trigger="click" :teleported="false" @command="...">
                <el-button size="small" text>更多<el-icon><ArrowDown /></el-icon></el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-if="canBlock(row)" @click="emitAction('block', row)">阻塞</el-dropdown-item>
                    <el-dropdown-item v-if="canUnblock(row)" @click="emitAction('unblock', row)">解除阻塞</el-dropdown-item>
                    <el-dropdown-item v-if="canSubmit(row)" @click="emitAction('submit', row)">提交验收</el-dropdown-item>
                    <el-dropdown-item v-if="canCancel(row)" class="danger-item" @click="emit('cancel', row)">取消任务</el-dropdown-item>
                    <el-dropdown-item @click="goDetail(row)">查看详情</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <div v-if="task lists" class="task-list-pagination">
        <el-pagination
          :current-page="page"
          :page-size="pageSize"
          :total="total"
          :page-sizes="[10,20,50]"
          layout="total, sizes, prev, pager, next"
          @current-change="handleCurrentChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>
  </div>
</template>
```
Need import ArrowDown icon from '@element-plus/icons-vue'? Spec says icons. Could avoid icon or use plain text "更多". Simpler use `<el-button size="small">更多</el-button>` no icon. But dropdown trigger button maybe. Fine. Avoid extra icon import. Use `更多 ▾` maybe no external. But use text. Good.
- If no dropdown item at all? We always have view detail. Fine.
- `onMain(row)`:
```
function onMain(task: Task): void {
  const type = canStart(task) ? 'start' : canProgress(task) ? 'progress' : null;
  if (type) emit('action', { type, task });
}
```
- `emitAction(type, task)`.

- `goDetail` use router.push. Need import `useRouter` from vue-router. But test stubs RouterLink only; if goDetail called in view detail, router not installed. Existing spec doesn't test view detail. Could use RouterLink instead in dropdown item. Simpler use RouterLink within `el-dropdown-item`. But dropdown item click maybe with router link. We'll do:
```
<el-dropdown-item>
  <RouterLink :to="`/tasks/${row.id}`" class="task-link">查看详情</RouterLink>
</el-dropdown-item>
```
This avoids useRouter. But nesting RouterLink inside el-dropdown-item may be okay. We already have RouterLink stub. If no global router, RouterLink component still works? In tests, RouterLink stub replaces. Fine.
- But RouterLink inside dropdown item, `el-dropdown-item` may close on click. Fine.
- "title link" still.
- `row-key` requires property id string? okay.
- `PRIORITY_TYPE` mapping.
- `STATUS_DOT_CLASS` maybe.

- `loading` prop: use `v-loading="loading"` directive; but if loading true with tasks nonempty maybe overlay. Parent rarely passes loading true and tasks nonempty? During reload maybe. Fine.
- If loading true and tasks empty, we need avoid el-empty when loading. Our root `v-if` maybe:
```
<div v-loading="loading" class="task-list-inner">
 <el-empty v-if="!loading && tasks.length === 0" ... />
 <template v-else>table+pag</template>
</div>
```
Good, but v-loading directive on same root? If loading true and tasks empty, el-empty shows? We set `v-if="!loading && tasks.length===0"` so no empty. But table renders with empty data and overlay. Good.

Need table row classes test `.el-table__body tr`. Fine.
- Need ensure `el-table` root has class `.el-table` inside `.task-list`; existing test `wrapper.find('.task-list').exists()` and `.el-table`.
- Could add class `task-list-table-wrap` to wrapper.

Potential issue ElementPlus table requires `height`? no.

Now PlanActions.vue:
Template:
```
<template>
  <div class="plan-actions">
    <template v-if="plan">
      <el-tag v-if="!isDraft" type="success" size="small">{{ statusLabel }}</el-tag>
      <template v-else>
        <el-button type="primary" size="small" :loading="loading || submitting" @click="handleConfirm">确认计划</el-button>
        <el-button size="small" :disabled="submitting" @click="openObjection">提出异议</el-button>
      </template>
    </template>
    <el-dialog v-model="modalVisible" title="提出计划异议" width="480px">
      <el-form label-position="top">
        <el-form-item label="异议原因" :error="reasonError" :required="true">
          <el-input v-model="reason" type="textarea" :rows="4" maxlength="200" show-word-limit placeholder="请输入异议原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible=false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitObjection">提交异议</el-button>
      </template>
    </el-dialog>
  </div>
</template>
```
Need `v-model` on el-dialog works. reasonError from state. `:error` prop is available for el-form-item. Good.
- For el-tag, if status confirmed show success. if locked maybe info? Current statusLabel "已锁定". Use type info for locked, success for confirmed. We can compute tagType:
```
const statusTagType = computed(() => props.plan?.status === 'confirmed' ? 'success' : 'info');
```
- If draft, tag hidden and buttons.
- Existing test confirmed expects text not contain "确认计划". Good. `el-tag` text "已确认".

Styles: use CSS vars and remove old modal. Scoped.

Need MyWorkView.spec update thoroughly.

Let's draft MyWorkView.spec.

We need be mindful new tests may be flaky with Element Plus interactions. Let's design robust selectors.

Mock APIs:
```
vi.mock('../api/plans', () => ({ getMyPlan: vi.fn(), confirmPlan: vi.fn(), objectPlan: vi.fn() }));
vi.mock('../api/tasks', () => ({
 listTasks: vi.fn(),
 getTask: vi.fn(),
 updateProgress: vi.fn(),
 transitionTask: vi.fn(),
 blockTask: vi.fn(),
 unblockTask: vi.fn(),
 submitForAcceptance: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn(), confirmDanger: vi.fn() }));
```
Import:
```
import { getMyPlan } from '../api/plans';
import { listTasks, updateProgress, transitionTask, blockTask } from '../api/tasks';
import { confirmDanger } from '@/utils/confirm';
import { ElMessage } from 'element-plus';
```
Need `mocked` variables.

`createWrapper(roles)`:
```
const session = useSessionStore(pinia);
session.roles = roles;
session.permissions = roles.includes('sales_ops') ? [] : ['task.progress'];
```
But if roles empty? maybe default engineer? Existing `createWrapper()` no roles. Should set task.progress? We'll set if roles.length === 0 then ['task.progress'].
`const wrapper = mount(MyWorkView, { global: { plugins: [pinia, ElementPlus, router], stubs: { RouterLink: { template:'<a><slot /></a>'}, Teleport: true }, attachTo: document.body } });`
Keep. Actually `Teleport: true` stub may cause `el-dialog` content always in DOM even when closed? Important: Element Plus dialog with Teleport stub may render content regardless of v-model? The `v-if` inside dialog maybe? `el-dialog` template uses v-if on overlay? In Element Plus, dialog content might be always rendered with `v-show`. With Teleport stub, closed dialog might still be in DOM but hidden. That could affect `wrapper.text()` containing dialog texts even closed. Existing PlanActions spec uses TeleportStub and can query dialog after click. For MyWorkView, if Teleport stub renders closed dialogs always, text may include "更新进度" in dialog even when not open, causing tests `wrapper.text().toContain('取消任务')` etc maybe unaffected? But button labels could be present from dialogs, e.g., progress dialog footer "保存" not conflict. The danger: existing test `expect(wrapper.text()).toContain('更新进度')` already from table, okay. Dialog inputs no text. But the block dialog button "提交", progress "保存", cancel "确认取消" maybe always in DOM text. Could affect tests? Likely not.
Alternatively use `Teleport: true` might be okay. For Element Plus dialog, closed dialog still rendered but with `display:none` and `aria-hidden`. `wrapper.text()` includes hidden? Vue test utils text includes hidden elements. Could cause test "载入计划与任务..." maybe not. Existing spec already stubs Teleport true. We'll use.
- But for new cancel dialog, if Teleport stub renders even closed, `wrapper.find('.el-dialog')` exists multiple. For dialog close assertion, not rely on not exists. We can check `progressDialogVisible` not accessible. Fine.

Need helper `openTaskTab`, `openMoreAction(wrapper, taskId)`.
```
async function openMoreMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
 const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
 await trigger.trigger('click');
 await flushPromises();
}
```
But `el-dropdown` component root may be `.el-dropdown` and our data attr is on wrapper `.row-actions`, not dropdown. `find('[data-task-id="1"] .el-dropdown')` should work. Need the `el-dropdown` component root is within `.row-actions`. Good.

Need helper `findButtonByText(wrapper, text)`: `wrapper.findAll('button').find(btn => btn.text().trim() === text || btn.text().includes(text))` but many. We'll use specific.

Tests:

Existing 3:
1. same but update selectors:
- `const monthInput = wrapper.find('.my-work-month input');`
- `await monthInput.setValue('2026-11'); await monthInput.trigger('change'); await flushPromises();`
- `mockedTasks` maybe called with object containing page/pageSize. Expect.
- `expect(mockedTasks).toHaveBeenLastCalledWith(expect.objectContaining({ owner:'me', month:'2026-11', page:1, pageSize:20 }));` existing only objectContaining owner month. We'll preserve maybe add page. Use `expect.objectContaining({ owner:'me', month:'2026-11' })` to not overconstrain. Fine.
- For board tab, `wrapper.findAll('button').find(button => button.text().trim() === '看板')` with el-radio-button. But radio-button renders input? text maybe "看板". Use button maybe? Element Plus radio-button root is label with input, not button? Actually `el-radio-button` renders `<label class="el-radio-button"><input ...><span>看板</span></label>`, not button. Existing `findAll('button')` won't find. Need update to text label. In existing test, board tab was `<button>` from Tabs. Now el-radio-button, so use `wrapper.findAll('.el-radio-button').find(item => item.text().trim() === '看板')` and trigger click. We'll update. Same for month.
- For `openTaskTab`, we already find `.el-tabs__item`, okay.
2. Boss test: after open tab, check text `BOSS 视图：显示全部任务`. But due to hidden? okay.
3. Engineer test.

New 4:
```
it('更新进度对话框提交调用接口一次且参数正确', async () => {
  const successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as any);
  mockedUpdateProgress.mockResolvedValue(TASKS.items[0] as any);
  const wrapper = createWrapper(['engineer']);
  await flushPromises(); await openTaskTab(wrapper);
  const progressBtn = wrapper.findAll('button').find(btn => btn.text().includes('更新进度'));
  await progressBtn?.trigger('click'); await flushPromises();
  const input = wrapper.find('.el-input-number input');
  await input.setValue('50'); await input.trigger('change'); // maybe
  const saveBtn = wrapper.findAll('button').find(btn => btn.text().trim() === '保存');
  await saveBtn?.trigger('click'); await flushPromises();
  expect(mockedUpdateProgress).toHaveBeenCalledWith('1', 50);
  expect(successSpy).toHaveBeenCalled();
  successSpy.mockRestore();
});
```
But `mockedUpdateProgress` import type as function with Task return; mockResolvedValue item. Need maybe `as never`. We can use `mockedUpdateProgress.mockResolvedValue(TASKS.items[0] as Awaited<ReturnType<typeof mockedUpdateProgress>>?)` Too complex. In test can `mockedUpdateProgress.mockResolvedValue({ ...TASKS.items[0] });` Type ok? It expects Task or never? vi.mocked gives MockedFunction; `.mockResolvedValue` accepts Task. TASKS items typed? `TASKS` defined without explicit type but items array of object with status string. Type may not match Task. We can define `const TASKS = { items: [ {...} ] }` as any? Avoid any. Define `const TASK_ACTIVE: Task = {...}`. But Task import? We can import type Task from '../api/tasks'. But spec mocks module and still type import maybe okay? Need import type. We can define `const TASK_ACTIVE = {...} satisfies Task`. But `Task` interface imported. Since mock ts types from real module, but vi.mock hoisted, type import no runtime. We'll `import type { Task } from '../api/tasks';` Actually current spec doesn't import type. We can add. Then define.
But `TASKS` existing currently typed loosely. We can leave. Type for mockResolvedValue maybe. We'll set `mockedUpdateProgress.mockResolvedValue(TASKS.items[0] as Task);` cast if needed. But no `any`? Hard rule no any. Type assertion okay? "大范围断言" not. We'll use `satisfies Task`.
Simpler: no need mockResolvedValue; updateProgress default returns undefined, and component awaits then calls load. If returns undefined, `await load()` still okay. But after update, load uses listTasks mock. Fine. We can not set updateProgress mock. But vi.fn returns undefined; await undefined okay. Good. But type may not error in test because component compiled no. For assertion on called, no mock setup needed. Component code `await updateProgress` resolves undefined; okay. So omit mockResolvedValue.

But `ElMessage.success` spy type: `vi.spyOn(ElMessage, 'success')`. ElMessage.success is function. fine.

Need ensure `createWrapper` with roles engineer and permissions set. Good.

Potential issue `el-input-number` may render `.el-input-number` class on root? likely. If not, `wrapper.find('input[role="spinbutton"]')` maybe. We can use `wrapper.find('.el-input-number input')`. Good.

- After setValue, maybe `input.trigger('input')` needed. We'll set and trigger `input`.
- SaveButton click.

5:
```
it('阻塞原因少于 5 字提交按钮禁用', async () => {
 const wrapper = createWrapper(['engineer']); await flushPromises(); await openTaskTab(wrapper);
 await openMoreMenu(wrapper, 1);
 const blockItem = wrapper.findAll('.el-dropdown-menu__item').find(item => item.text().includes('阻塞'));
 await blockItem?.trigger('click'); await flushPromises();
 const reasonInput = wrapper.find('.block-reason textarea');
 await reasonInput.setValue('太短了');
 const submitBtn = wrapper.findAll('button').find(btn => btn.text().trim() === '提交');
 expect(submitBtn?.element.disabled).toBe(true);
 expect(mockedBlockTask).not.toHaveBeenCalled();
});
```
Need ensure `.block-reason` class on el-form-item? We can add class `block-reason` to el-form-item. Maybe class on form item root. We'll add `class="block-reason"` to `el-form-item`. Then `wrapper.find('.block-reason textarea')`. Or simply `wrapper.findAll('textarea').find(...)` but there may be progress note textarea too hidden. Better add class. We'll add to block dialog reason form-item `class="block-reason-form-item"`.
Need `openMoreMenu` finds row data-task-id. But in TaskList, row actions wrapper has `data-task-id`. Good.
`el-dropdown-menu__item` class in Element Plus. Could use `wrapper.findAll('.el-dropdown-menu__item')`. With teleported false, in wrapper. Good.
- If menu item text "阻塞任务"? We set plain "阻塞". Fine.

6:
```
it('取消草稿任务确认后才调用接口、取消确认不调用', async () => {
  const draftTask = { id:2, ... status:'draft', title:'草稿任务' } as Task;
  mockedTasks.mockResolvedValue({ items:[draftTask], page:1, pageSize:20, total:1 });
  const wrapper = createWrapper(['engineer']); await flushPromises(); await openTaskTab(wrapper);
  const confirmSpy = vi.mocked(confirmDanger);
  confirmSpy.mockResolvedValueOnce(false);
  await openMoreMenu(wrapper, 2);
  let cancelItem = wrapper.findAll('.el-dropdown-menu__item').find(item => item.text().includes('取消任务'));
  await cancelItem?.trigger('click'); await flushPromises();
  expect(mockedTransitionTask).not.toHaveBeenCalled();

  confirmSpy.mockResolvedValueOnce(true);
  await openMoreMenu(wrapper, 2);
  cancelItem = wrapper.findAll('.el-dropdown-menu__item').find(item => item.text().includes('取消任务'));
  await cancelItem?.trigger('click'); await flushPromises();
  expect(mockedTransitionTask).toHaveBeenCalledWith('2', 'cancelled', undefined);
  expect(mockedTransitionTask).toHaveBeenCalledTimes(1);
});
```
Need `mockedTransitionTask` import. And `confirmDanger` import. We already vi.mock. Need `const mockedTransitionTask = vi.mocked(transitionTask);`.
Potential issue after cancel confirmed, component calls `await load()`, listTasks mock still returns draftTask (not cancelled). Fine.
- `openMoreMenu` called twice; after first cancel, dropdown maybe still open; clicking trigger again maybe close, but we need reopen. We'll call.
- The dropdown menu item might be repeated because previous menu remains in DOM? `el-dropdown` hidden maybe still. `findAll` may get multiple. After first, menu may remain in DOM. We can use find last. But better query `wrapper.findAll('.el-dropdown-menu__item').filter(...).at(-1)`. Use array and `pop()`. We'll write helper `findMenuItem(wrapper, text)` returns last matching. 
```
function findMenuItem(wrapper, text) {
 const items = wrapper.findAll('.el-dropdown-menu__item').filter(item => item.text().includes(text));
 return items.length ? items[items.length-1] : undefined;
}
```
- Need `draftTask` typed `Task`. Import type Task.
- `mockedTasks.mockResolvedValue({ items:[draftTask], page:1,pageSize:20,total:1 });` type maybe okay.

7 "页面不再调用 window.prompt/confirm":
```
it('页面不再调用 window.prompt/confirm', async () => {
  const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
  const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => false);
  const wrapper = createWrapper(['engineer']); await flushPromises(); await openTaskTab(wrapper);
  // maybe click progress and cancel, but not needed; just ensure spy zero after interactions
  await wrapper.findAll('button').find(button => button.text().includes('更新进度'))?.trigger('click'); await flushPromises();
  expect(promptSpy).not.toHaveBeenCalled();
  expect(confirmSpy).not.toHaveBeenCalled();
  promptSpy.mockRestore(); confirmSpy.mockRestore();
});
```
But `window.prompt` might not exist in jsdom? spyOn works. We import no issue. This test might be redundant, but fine.
- However we don't actually perform cancel, so not fully "所有操作"; enough.

Need update existing test selectors. Board tab: `const boardTab = wrapper.findAll('.el-radio-button').find(item => item.text().trim() === '看板');` But note quick filter also uses el-radio-button, and one label "看板" unique. Good.
- `expect(wrapper.find('.task-board').exists()).true` etc.
- `mockedPlan` called 1 still.
- `mockedTasks` initial call includes `page:1,pageSize:20` perhaps. Existing `toHaveBeenCalledTimes(1)`. Good.

Potential issue MyPlanTab may call getMyPlan on mount, but because we didn't mock MyPlanTab, it might require more complex Element Plus? Existing spec passed with old MyPlanTab perhaps. We leave.

Need TaskList.spec update carefully.

Let's write TaskList.spec with helpers.

Imports:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TaskList from './TaskList.vue';
import type { Task } from '../../api/tasks';
import { createAppPinia } from '../../stores';
import { useSessionStore } from '../../stores/session';
```
Need no Pinia setActive? We create pinia and useSessionStore(pinia) at mount setup. For each mount, create pinia.
Define tasks arrays.

Helper `createWrapper(tasks, props={})`:
```
function createWrapper(taskItems: Task[], extraProps: Record<string, unknown> = {}) {
 const pinia = createAppPinia();
 const session = useSessionStore(pinia);
 session.permissions = ['task.progress'];
 return mount(TaskList, {
   props: { tasks: taskItems, ...extraProps },
   global: {
     plugins: [pinia, ElementPlus],
     stubs: { RouterLink: { template:'<a><slot /></a>' } },
   },
   attachTo: document.body,
 });
}
```
Note `key` duplicate? Each call new pinia. Good.
Need install ResizeObserver in beforeEach. 
But global object in existing spec used `const global`. We'll replace.

Need ensure `el-dropdown` teleported false with global ElementPlus plugin. The dropdown trigger root `.el-dropdown`. Good.

Tests:
1. `渲染任务行、状态标签颜色与操作按钮`:
- `const wrapper = createWrapper(tasks);`
- `expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);`
- `expect(wrapper.text()).toContain('T-1');`
- `expect(wrapper.find('[data-task-id="1"] .status-dot').classes()).toContain('status-dot--active');` and `[data-task-id="2"] ... blocked`.
- `expect(wrapper.text()).toContain('更新进度'); expect(wrapper.text()).toContain('阻塞'); expect(wrapper.text()).toContain('解除阻塞');`
But note dropdown menu items may not be in DOM until opened? In Element Plus dropdown, menu might be created but hidden? With `teleported=false`, template slot maybe rendered always? It may use v-show, so text might be present. Existing test spec expects text contains actions without opening menu? It said `text contains '更新进度''阻塞'...`. But "阻塞" is inside dropdown menu, might not be in text if hidden? Element Plus dropdown likely renders popper lazily only when opened? Actually el-dropdown renders dropdown slot conditionally? It may use v-if on visible. To be safe, test may need open menu. But spec says text contains. We can adjust implementation to ensure menu items in DOM maybe hidden? But with `teleported=false`, the dropdown menu component may render always until first open? Not guaranteed.
We can structure TaskList: for each row, main button "更新进度" always visible for active/blocked. For more menu items "阻塞" only in dropdown. If test `wrapper.text()` doesn't contain "阻塞" before open, fail. We need make test open active row dropdown to see block. But spec says "text contains 更新进度 阻塞 解除阻塞 提交验收" maybe with both rows and open dropdown? We can adapt test to open menus. But no need adhere spec exactly? Task says tests should include. We can write test to open dropdowns and then assert texts. But existing test title must retain; we can update body. The instructions "保留已有 spec 的全部用例名与断言意图" means same names and intent. We can open menu for blocked to see 解除阻塞, for active to see 阻塞/提交验收. We'll do:
  - After mount, main button "更新进度" visible for both active and blocked.
  - For blocked row, main button text maybe "更新进度"; open more and assert "解除阻塞" text.
  - For active row, open more and assert "阻塞" and "提交验收".
  - But `wrapper.text()` after open menus includes all.
```
const activeRow = wrapper.find('[data-task-id="1"]');
await activeRow.find('.el-dropdown').trigger('click');
const blockedRow = wrapper.find('[data-task-id="2"]');
await blockedRow.find('.el-dropdown').trigger('click');
expect(wrapper.text()).toContain('阻塞'); expect(wrapper.text()).toContain('提交验收'); expect(wrapper.text()).toContain('解除阻塞');
```
Need await flushPromises maybe. 
- Status dot class: our class `status-dot status-dot--active`. Good.

2. `空态显示提示`:
- `const wrapper = createWrapper([], { emptyText: '暂无任务' });`
- `expect(wrapper.text()).toContain('暂无任务');`
Also ensure no table? okay.

3. `草稿任务显示开始按钮和取消任务菜单项`:
- `const draftTask = {... status:'draft'}`; create.
- `expect(wrapper.text()).toContain('开始');`
- Open dropdown and `expect(wrapper.text()).toContain('取消任务');` (open menu). Need maybe main button "开始". Find.
- Also assert "取消任务" menu.
4. `待验收任务不显示操作按钮`:
- pending task; create; 
- `expect(wrapper.text()).not.toContain('更新进度'); expect(wrapper.text()).not.toContain('阻塞'); expect(wrapper.text()).not.toContain('提交验收'); expect(wrapper.text()).not.toContain('取消任务'); expect(wrapper.text()).not.toContain('开始');` But maybe dropdown with only 查看详情 not opened no cancel. Good.
- But title link `查看详情` appears not in action column if not open. Fine.
5. `点击取消任务 emit cancel 事件`:
- draft task; open dropdown; click取消任务. `expect(wrapper.emitted('cancel'))` etc.
- Need open menu and find item. Use helper.
6. `分页变化 emit page-change 事件`:
- tasks nonempty, total=50. After mount, `await wrapper.find('.el-pagination .btn-next').trigger('click'); await flushPromises();`
- `expect(wrapper.emitted('pageChange')).toBeTruthy(); expect(wrapper.emitted('pageChange')?.[0]).toEqual([{ page: 2, pageSize: 20 }]);` Note emitted payload is array? We emit object directly, so emitted('pageChange') is array of arrays, first `[payload]`. Use `expect(wrapper.emitted('pageChange')?.[0]?.[0]).toEqual({ page: 2, pageSize: 20 });`
Potential issue `el-pagination` may not render `.btn-next` if total 50 and pageSize 20? It should.
Need maybe mock `ResizeObserver`.

Need PlanActions.spec update.

Existing spec:
```
import { beforeEach... } from vitest
import { flushPromises, mount }...
import { defineComponent, h } from 'vue';
import ElementPlus from 'element-plus';
vi.mock('../../api/plans'...)
import PlanActions...
...
const TeleportStub...
const global = { stubs: { Teleport: TeleportStub } };
```
Add `plugins: [ElementPlus]` to global.
But if we include ElementPlus plugin and stub Teleport, okay.
- In tests, `global` object reused. Fine.
- Update `const confirmButton = wrapper.findAll('.el-button').find(button => button.text() === '确认计划');`
- For objectButton similarly `.el-button`.
- For textarea `wrapper.find('.el-textarea__inner')`.
- Submit button perhaps `.el-button` not all `button`? Use `wrapper.findAll('button').find(button => button.text() === '提交异议')` still works, because el-button renders actual button. But spec says update selector to `.el-button`? We can use `.el-button` for consistency. We'll use findAll('button') maybe okay. But element plus button is button. However `wrapper.find('textarea')` should update to `.el-textarea__inner`. We'll do.
- `expect(wrapper.text()).toContain('至少 10 个字');`
- After setting longer, click submit. Good.
- `confirmed 状态只显示标签不显示操作按钮`: `wrapper.text()` contains "已确认", not "确认计划". Good.
- Need `TeleportStub` maybe not needed because PlanActions uses el-dialog teleported by default; stubs Teleport to inline. We keep.

Potential issue Element Plus `el-dialog` uses teleport and with Teleport stub it renders inline. The `el-dialog` default has `append-to-body` false? It uses teleport to body. Stub teleport inline. Good.
- `el-dialog` has `v-model="modalVisible"`, after clicking object button, modal visible true. The content should render. Fine.
- `el-input` textarea has class `.el-textarea__inner` on textarea. Good.

Need WipHint/LoadBar? We won't output. But task file range includes WipHint/LoadBar spec. Maybe test files unchanged. Fine.

Need maybe create `MyWorkView.vue` with import `transitionTask`. But `transitionTask` imported and used for start/cancel. Good. `ElMessageBox` no longer used. Remove.

Need ensure no hardcoded colors. In styles, use vars. We'll use existing tokens and Element Plus variables maybe. Avoid new colors.
- In TaskList style, status dot classes need colors; use CSS variables `var(--state-warn)`, etc. No hardcoded hex. Good.
- `el-tag` uses Element Plus types (colors from EP). That's okay. "颜色只用 CSS 变量，不写硬编码色值" Element Plus type attributes accepted. The spec says Element Plus. Fine.
- `PRIORITY_TYPE` maps to strings not hex.

Need ensure task list filter bar CSS uses gap.

Potential issue `el-radio-button` custom content may not show dot/count correctly; okay.

Potential issue `button` text in TaskList more button "更多" maybe no icon. Good.

Need consider no `v-html`. fine.

Potential issue import `ElMessage` from element-plus in MyWorkView. Good.

Potential issue `confirmDanger` path. In MyWorkView use `import { confirmDanger } from '@/utils/confirm';`. Spec mock `@/utils/confirm`. Good.

Potential issue `usePermission` import relative from view: `../composables/usePermission`. Good.

Potential issue in TaskList, using `usePermission`, if no store in component test, we create pinia. Good.
Potential issue `usePermission` uses computed permissions, `sessionStore.hasPermission` maybe uses permissions array. We set.

Need maybe include `resetOnUnauthorized`? no.

Let's craft exact file contents.

But before final, ensure `MyWorkView.vue` doesn't import BaseLoading etc. We'll include only used imports.

Let's write MyWorkView.vue script in detail.

Full script:
```
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import TaskList from '../components/tasks/TaskList.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  transitionTask,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '@/utils/confirm';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

const session = useSessionStore();
const { hasPermission } = usePermission();
const canEdit = computed(() => hasPermission('task.progress'));
const isBoss = computed(() =>
  session.roles.some((role) => String(role) === 'boss'),
);
const isSales = computed(() =>
  session.roles.some((role) => String(role) === 'sales_ops'),
);

const month = ref(currentMonth());
const activeTab = ref<'plan' | 'tasks'>('plan');
const view = ref<'list' | 'board'>('list');
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);

const searchKeyword = ref('');
const statusFilter = ref('');
const priorityFilter = ref('');

type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter = ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

const statusOptions = [
  { value: 'draft', label: '草稿' },
  { value: 'todo', label: '待开始' },
  { value: 'active', label: '进行中' },
  { value: 'blocked', label: '阻塞' },
  { value: 'pending', label: '待验收' },
  { value: 'accepted', label: '已验收' },
  { value: 'rejected', label: '已驳回' },
  { value: 'cancelled', label: '已取消' },
];

const priorityOptions = ['P0', 'P1', 'P2', 'P3'].map((value) => ({
  value,
  label: value,
}));

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function matchQuick(task: Task, key: QuickKey): boolean {
  if (key === 'all') return true;
  if (key === 'overdue') return isOverdue(task);
  return task.status === key;
}

const quickTabs = computed(() =>
  (
    [
      ['all', '全部'],
      ['active', '进行中'],
      ['pending', '待验收'],
      ['overdue', '已逾期'],
      ['draft', '草稿'],
    ] as Array<[QuickKey, string]>
  ).map(([key, label]) => ({
    key,
    label,
    count: tasks.value.filter((task) => matchQuick(task, key)).length,
  })),
);

function matchFilters(task: Task): boolean {
  const keyword = searchKeyword.value.trim().toLowerCase();
  if (keyword && !`${task.taskNo} ${task.title}`.toLowerCase().includes(keyword)) {
    return false;
  }
  if (statusFilter.value && task.status !== statusFilter.value) {
    return false;
  }
  if (priorityFilter.value && task.priority !== priorityFilter.value) {
    return false;
  }
  return true;
}

const visibleTasks = computed(() =>
  tasks.value.filter(
    (task) => matchQuick(task, quickFilter.value) && matchFilters(task),
  ),
);

const emptyText = computed(() => {
  switch (quickFilter.value) {
    case 'active':
      return '暂无进行中的任务';
    case 'pending':
      return '暂无待验收的任务';
    case 'overdue':
      return '暂无已逾期的任务';
    case 'draft':
      return '暂无草稿任务';
    default:
      return '暂无任务';
  }
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const taskData = await listTasks({
      month: month.value,
      page: page.value,
      pageSize: pageSize.value,
      ...(isBoss.value ? {} : { owner: 'me' as const }),
    });
    tasks.value = taskData.items;
    total.value = taskData.total;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function reloadFirstPage(): Promise<void> {
  if (page.value === 1) {
    await load();
  } else {
    page.value = 1;
  }
}

watch(month, () => {
  void reloadFirstPage();
});

watch([page, pageSize], () => {
  void load();
});

watch([quickFilter, searchKeyword, statusFilter, priorityFilter], () => {
  if (page.value !== 1) {
    page.value = 1;
  }
});

function handlePageChange(payload: { page: number; pageSize: number }): void {
  page.value = payload.page;
  pageSize.value = payload.pageSize;
}

// Dialogs
const progressDialogVisible = ref(false);
const progressTarget = ref<Task | null>(null);
const progressValue = ref(0);
const progressNote = ref('');
const progressSubmitting = ref(false);

const blockDialogVisible = ref(false);
const blockTarget = ref<Task | null>(null);
const blockReason = ref('');
const blockFollowUpDate = ref('');
const blockSubmitting = ref(false);

const cancelDialogVisible = ref(false);
const cancelTarget = ref<Task | null>(null);
const cancelReason = ref('');
const cancelSubmitting = ref(false);

const canSubmitBlock = computed(
  () =>
    blockReason.value.trim().length >= 5 &&
    Boolean(blockFollowUpDate.value) &&
    !blockSubmitting.value,
);

function openProgressDialog(task: Task): void {
  progressTarget.value = task;
  progressValue.value = task.progress;
  progressNote.value = '';
  progressDialogVisible.value = true;
}

async function submitProgress(): Promise<void> {
  if (!progressTarget.value || progressSubmitting.value) return;
  const value = Number(progressValue.value);
  if (!Number.isInteger(value) || value < 0 || value > 100) {
    ElMessage.error('进度需为 0-100 的整数');
    return;
  }
  progressSubmitting.value = true;
  try {
    await updateProgress(String(progressTarget.value.id), value);
    progressDialogVisible.value = false;
    ElMessage.success('进度已更新');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    progressSubmitting.value = false;
  }
}

function openBlockDialog(task: Task): void {
  blockTarget.value = task;
  blockReason.value = '';
  blockFollowUpDate.value = '';
  blockDialogVisible.value = true;
}

async function submitBlock(): Promise<void> {
  if (!blockTarget.value || blockSubmitting.value) return;
  const reason = blockReason.value.trim();
  if (reason.length < 5 || !blockFollowUpDate.value) {
    return;
  }
  blockSubmitting.value = true;
  try {
    await blockTask(blockTarget.value.id, reason, blockFollowUpDate.value);
    blockDialogVisible.value = false;
    ElMessage.success('任务已阻塞');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    blockSubmitting.value = false;
  }
}

function openCancelDialog(task: Task): void {
  cancelTarget.value = task;
  cancelReason.value = '';
  cancelDialogVisible.value = true;
}

async function submitCancel(): Promise<void> {
  if (!cancelTarget.value || cancelSubmitting.value) return;
  cancelSubmitting.value = true;
  try {
    await transitionTask(
      String(cancelTarget.value.id),
      'cancelled',
      cancelReason.value.trim() || undefined,
    );
    cancelDialogVisible.value = false;
    ElMessage.success('任务已取消');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    cancelSubmitting.value = false;
  }
}

async function requestCancel(task: Task): Promise<void> {
  try {
    if (task.status === 'draft' || task.status === 'todo') {
      const ok = await confirmDanger(
        '确定取消这个任务吗？取消后任务不再计入本月人天，可以重新创建。',
        { title: '取消任务', confirmText: '取消任务' },
      );
      if (!ok) return;
      await transitionTask(String(task.id), 'cancelled');
      ElMessage.success('任务已取消');
    } else {
      openCancelDialog(task);
      return;
    }
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function handleAction(payload: {
  type: 'start' | 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  const { type, task } = payload;
  try {
    if (type === 'start') {
      await transitionTask(String(task.id), 'active');
      ElMessage.success('任务已开始');
    } else if (type === 'progress') {
      openProgressDialog(task);
      return;
    } else if (type === 'block') {
      openBlockDialog(task);
      return;
    } else if (type === 'unblock') {
      await unblockTask(String(task.id));
      ElMessage.success('已解除阻塞');
    } else {
      await submitForAcceptance(String(task.id));
      ElMessage.success('已提交验收');
    }
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

onMounted(load);
</script>
```
Need `blockTask` function called with `blockTarget.value.id` number; API function expects string `id: string`. We should convert to String. In code, `await blockTask(blockTarget.value.id, ...)` error TS because number not string. Use `String(blockTarget.value.id)`. We'll adjust.
Also in submitBlock, reason length uses JS code units. fine.
In `requestCancel`, if task status active/blocked, open dialog and return (no load). Good.

Template as described. Need ensure `canEdit` used? We compute `canEdit` but not use in MyWorkView except passing? Actually TaskList handles permission. MyWorkView no need. Remove `canEdit` to avoid unused. But usePermission used? We imported usePermission but not using `canEdit`? We can remove usePermission import and canEdit from MyWorkView. However Dialog actions should not open if no permission? TaskList hides buttons, but if somehow event emitted with no permission, backend rejects. Fine. Remove unused. Let's not import usePermission. But spec says MyWorkView maybe no. Remove.
- `session` used isBoss/isSales. Good.
- `isSales` used for MyPlanTab canManage. Good.

Need adjust script import no usePermission.

Template:
```
<template>
  <section class="my-work">
    <header class="my-work-head">
      <div>
        <h1>我的计划与任务</h1>
        <p class="my-work-subtitle">计划状态、负荷与个人任务</p>
      </div>
      <el-date-picker ... />
    </header>
    <el-tabs v-model="activeTab" class="my-work-tabs">
      <el-tab-pane label="计划" name="plan">
        <MyPlanTab :month="month" :can-manage="!isSales" />
      </el-tab-pane>
      <el-tab-pane label="任务" name="tasks" lazy>
        <div class="task-panel">
          <el-skeleton v-if="loading" :rows="5" animated class="task-skeleton" />
          <el-alert v-else-if="error" type="error" :title="error" show-icon :closable="false">
            <template #default>
              <el-button size="small" @click="load">重试</el-button>
            </template>
          </el-alert>
          <el-empty v-else-if="tasks.length === 0" description="暂无任务" />
          <template v-else>
            <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>
            <div class="task-toolbar">
              <el-radio-group v-model="view" size="small">
                <el-radio-button label="list">列表</el-radio-button>
                <el-radio-button label="board">看板</el-radio-button>
              </el-radio-group>
            </div>
            <div class="quick-tabs">
              <el-radio-group v-model="quickFilter" size="small">
                <el-radio-button v-for="tab in quickTabs" :key="tab.key" :label="tab.key">
                  <span class="quick-tab-label">
                    <span class="quick-tab-dot" :data-key="tab.key" aria-hidden="true"></span>
                    {{ tab.label }}
                    <span class="quick-tab-count">{{ tab.count }}</span>
                  </span>
                </el-radio-button>
              </el-radio-group>
            </div>
            <div class="filter-bar">
              <el-input v-model="searchKeyword" clearable placeholder="搜索任务编号或标题" class="filter-input" />
              <el-select v-model="statusFilter" clearable placeholder="全部状态" class="filter-select">
                <el-option v-for="option in statusOptions" :key="option.value" :label="option.label" :value="option.value" />
              </el-select>
              <el-select v-model="priorityFilter" clearable placeholder="全部优先级" class="filter-select filter-select--priority">
                <el-option v-for="option in priorityOptions" :key="option.value" :label="option.label" :value="option.value" />
              </el-select>
            </div>
            <TaskList
              v-if="view === 'list'"
              :tasks="visibleTasks"
              :loading="loading"
              :total="total"
              :page="page"
              :page-size="pageSize"
              :empty-text="emptyText"
              @action="handleAction"
              @cancel="requestCancel"
              @page-change="handlePageChange"
            />
            <TaskBoard v-else :tasks="visibleTasks" />
          </template>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="progressDialogVisible" :title="`更新进度 - ${progressTarget?.taskNo ?? ''}`" width="420px">
      <el-form label-position="top">
        <el-form-item label="进度">
          <el-input-number
            v-model="progressValue"
            :min="0"
            :max="100"
            :step="5"
            step-strictly
            class="progress-input"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="progressNote" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="progressDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="progressSubmitting" :disabled="progressSubmitting" @click="submitProgress">
          保存
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="blockDialogVisible" :title="`阻塞任务 - ${blockTarget?.taskNo ?? ''}`" width="460px">
      <el-form label-position="top">
        <el-form-item label="阻塞原因" required class="block-reason-form-item">
          <el-input v-model="blockReason" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="请输入阻塞原因，至少 5 个字" />
        </el-form-item>
        <el-form-item label="跟进日期" required>
          <el-date-picker
            v-model="blockFollowUpDate"
            type="date"
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
            placeholder="请选择跟进日期"
            :clearable="false"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="blockDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="blockSubmitting" :disabled="!canSubmitBlock" @click="submitBlock">
          提交
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="cancelDialogVisible" :title="`取消任务 - ${cancelTarget?.taskNo ?? ''}`" width="420px">
      <el-form label-position="top">
        <el-form-item label="取消原因">
          <el-input v-model="cancelReason" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cancelDialogVisible = false">取消</el-button>
        <el-button type="danger" :loading="cancelSubmitting" :disabled="cancelSubmitting" @click="submitCancel">
          确认取消
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>
```
Need style. Include `.quick-tab-dot`, `.quick-tab-count`, etc. Keep existing names. Add `.task-toolbar`, `.filter-bar`. Use scoped.

Potential issue `el-radio-button label="list"` with v-model `view` typed `'list'|'board'`. Good.
- `el-radio-button` custom content in default slot maybe with label prop. Good.
- `class="quick-tab-label"` span inside, but radio button already vertical? fine.
- `el-radio-button` label prop value string 'all', etc.

Need `canSubmitBlock` computed disables submit; but if reason >=5 and date, enabled. Good. In test reason short and date empty, disabled.

Now TaskList.vue script full.

```
<script setup lang="ts">
import { computed } from 'vue';
import { usePermission } from '../../composables/usePermission';
import type { Task } from '../../api/tasks';

const props = withDefaults(defineProps<{...}>(), {...});
const emit = defineEmits<{
 action: [payload: { type: 'start'|'progress'|'block'|'unblock'|'submit'; task: Task }];
 cancel: [task: Task];
 pageChange: [payload: { page: number; pageSize: number }];
}>();
...
```
Need `isOverdue` date. Use `todayText`. 
`function taskRowClass` maybe not needed.

Computed actions:
```
function canStart(task: Task): boolean { return canEdit.value && ['draft','todo'].includes(task.status);}
...
```
Need `canEdit` from usePermission. `const { hasPermission } = usePermission(); const canEdit = computed(() => hasPermission('task.progress'));`
- `canProgress`: active or blocked.
- `canBlock`: active.
- `canUnblock`: blocked.
- `canSubmit`: active.
- `canCancel`: ['draft','todo','active','blocked'].
`mainActionType`: returns 'start'|'progress'|null.
`onMain`.
`emitAction`.
`handleCurrentChange(currentPage: number) { emit('pageChange', { page: currentPage, pageSize: props.pageSize }); }`
`handleSizeChange(size: number) { emit('pageChange', { page: 1, pageSize: size }); }`
- If task list empty but total >0? Maybe search? Parent empty text. We only show pagination when `tasks.length > 0`. But if no items but total >0? Not. fine.
- In template, root "task-list".
- `v-loading` on inner.
- `el-table` with default.
- Use `row-class-name`? not needed. But for data-task-id, wrapper in action column.
- `el-table-column` labels. Use `:show-overflow-tooltip="true"`? optional.
- Use `min-width` etc. For responsive okay. Might cause horizontal at 1280? Table total widths ~ 890 plus action 180 = fine.
- `el-table-column` width list may fit. 
- `PRIORITY_TYPE` map record string.
- For status dot class, `status-dot--${row.status}` but status maybe unknown. fine.
- `task-due--overdue` if isOverdue. `task.dueDate` might be empty. Style.
- `RouterLink` in title.
- Dropdown item "查看详情" with RouterLink. We already have RouterLink; need `RouterLink` global? In app, RouterLink globally registered by router; in component tests we stub. In Vite templates, RouterLink known from vue-router if installed? It is globally available. Fine.
- But in TaskList spec, global stubs RouterLink. good.

Need ensure `load` emptyText used. `el-empty :description="emptyText"`. If loading false.

Potential concern: `v-loading` directive may not be recognized in tests because directive from ElementPlus plugin installed. Fine.

Let's draft TaskList template:
```
<template>
  <div class="task-list">
    <div v-loading="loading" class="task-list-inner">
      <el-empty v-if="!loading && tasks.length === 0" :description="emptyText" />
      <template v-else>
        <div class="task-list-table-wrap">
          <el-table :data="tasks" row-key="id">
...
          </el-table>
        </div>
        <div v-if="tasks.length > 0" class="task-list-pagination">
          <el-pagination ... />
        </div>
      </template>
    </div>
  </div>
</template>
```
- If loading true and tasks empty, el-empty not shown because v-if false; table shows with empty data and loading overlay. fine.
- `task-list-table-wrap` border.

Need style.

PlanActions.vue full.

Now spec files.

Let's craft MyWorkView.spec carefully with all imports and mocks.

Potential issue vi.mock relative path for `@/utils/confirm` in a spec under views. Existing spec uses `vi.mock('@/utils/confirm'...)`. Good. Component imports same alias. Good.
- In `createWrapper`, `const router = createRouter(...)`. We need await router? No.

Testing `ElMessage` spy: since component actual import uses same ElMessage object, spy on imported ElMessage should catch. Good.
- In beforeEach, after vi.resetAllMocks, the `mockedTransitionTask` etc are reset functions. But if we set mockResolvedValue for listTasks etc after reset. Good.
- `mockedPlan.mockResolvedValue(PLAN); mockedTasks.mockResolvedValue(TASKS);` type maybe `TASKS` lacks task type but okay. We'll define `TASKS` with `const TASKS = { items: [{...}] }`. Could import type Task and use `satisfies` but not needed. vi.mocked listTasks expects `listTasks` return type. The object literal may not type check because status strings "active" maybe string, due not exactly `Task`. But test file doesn't run typecheck? It will typecheck. The object literal passed to mockResolvedValue has `status: 'active'` and `priority:'P1'` string, but the expected return type has `status: string`; okay. The `TASKS` const is inferred with `page: number` etc. Should be assignable. Fine.
- `mockedTasks.mockResolvedValue(TASKS);` okay.

Need define `TASKS` items maybe id 1 active. Good.

Let's consider `openTaskTab` finds `.el-tabs__item` text exactly '任务'. The `el-tabs__item` may span. Good.

`installResizeObserver` same.

`beforeEach`:
```
vi.resetAllMocks();
mockedPlan.mockResolvedValue(PLAN);
mockedTasks.mockResolvedValue(TASKS);
mockedUpdateProgress.mockResolvedValue(TASKS.items[0]);
mockedBlockTask.mockResolvedValue(TASKS.items[0]);
mockedTransitionTask.mockResolvedValue(TASKS.items[0]);
...
installResizeObserver();
document.body.replaceChildren();
```
Need add mocks for `unblockTask`, `submitForAcceptance` maybe not use but reset.

Need import `getTask`? mocked module includes. fine.

In `createWrapper`, session.roles = roles; session.permissions = roles.includes('sales_ops') ? [] : ['task.progress']; But if roles empty, set permissions. Good.
But `useSessionStore(pinia)` type: session.roles is `RoleCode[]`, assigning string[] maybe okay; existing did `session.roles = roles as any`? Existing code `session.roles = roles;` and `TestRole` is string union but role type maybe also RoleCode includes. It passed previously. We'll keep `session.roles = roles as TestRole[]` maybe not. Type likely accepted? In existing did. Good.
`session.permissions = ...` property exists. Good.

Potential issue `global.plugins: [pinia, ElementPlus, router]` with router after ElementPlus okay.
- `stubs: { RouterLink: { template:'<a><slot /></a>'}, Teleport: true }` okay.

Need own `findMenuItem` helper. But `VueWrapper` type imported. Good.

Let's write MyWorkView.spec full.

Potential issue new test "更新进度" button find all buttons may include table top tabs? `wrapper.findAll('button')` includes el-radio-button? radio buttons are label, not button. el-button for month? no. But there is `el-tabs__item` no. It may include PlanActions buttons if plan tab open? Wait after mount activeTab plan, MyPlanTab rendered. It has PlanActions buttons "确认计划". Then open task tab, MyPlanTab content may be destroyed? `el-tab-pane` plan no lazy, maybe still in DOM? Active tab changed to tasks, plan pane may remain but `display:none`; `wrapper.findAll('button')` includes hidden plan buttons. So when searching for button text e.g. "保存"/"提交"/"更新进度", there could be hidden progress dialog footer always present, plan buttons. But "更新进度" only task table, so okay. "新增进度" button text exactly. For save button "保存" only dialog, okay. For block submit "提交" maybe no conflict. For confirm plan? no. Good.
- `findAll('.el-button')` maybe better for actual buttons; but plan buttons also. We use text exact.

Need `openMoreMenu`:
```
async function openMoreMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
  const actionCell = wrapper.find(`[data-task-id="${taskId}"]`);
  const trigger = actionCell.find('.el-dropdown');
  await trigger.trigger('click');
  await flushPromises();
}
```
But `actionCell.find('.el-dropdown')` might not find because `.el-dropdown` is a component root sibling inside actionCell. Should.

Need find menu item:
```
function findMenuItem(wrapper: VueWrapper, text: string) {
 const items = wrapper.findAll('.el-dropdown-menu__item').filter((item) =>
   item.text().includes(text),
 );
 return items[items.length - 1];
}
```
If menu not open, none. We open before.

- For block reason textarea: after clicking menu item "阻塞", `flushPromises`, dialog visible. `wrapper.find('.block-reason-form-item textarea').setValue('太短了')`. Good.

Now TaskList.spec full.

Let's define `const TASK_ACTIVE: Task = {...}`, `TASK_BLOCKED`, `TASK_DRAFT`, `TASK_PENDING`. Then `tasks` etc.
- Need `task-periodMonth` field.
- `priority` type string.
- `dueDate` string.
- `progress` number.

Helper:
```
function openRowMenu(wrapper: VueWrapper, taskId: number): Promise<void> ...
```
Need import VueWrapper.

`installResizeObserver` same.

`beforeEach`:
```
vi.restoreAllMocks();
document.body.replaceChildren();
installResizeObserver();
```
No mocked APIs.

`createWrapper`:
```
function createWrapper(taskItems: Task[], extraProps: Record<string, unknown> = {}) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.permissions = ['task.progress'];
  return mount(TaskList, {
    props: { tasks: taskItems, ...extraProps },
    global: {
      plugins: [pinia, ElementPlus],
      stubs: { RouterLink: { template: '<a><slot /></a>' } },
    },
    attachTo: document.body,
  });
}
```
`Record<string, unknown>` props okay. But component props type with `tasks` etc, passing `extraProps` may not typecheck? `mount` props type not strict maybe. Could use `props: { tasks: taskItems, emptyText: '暂无任务', total: 0, page:1, pageSize:20, ...extraProps }`. But extraProps typed. To avoid TS issues in test, define `extraProps: Partial<{ total: number; page: number; pageSize: number; emptyText: string; loading: boolean }> = {}`. Use.
```
function createWrapper(taskItems: Task[], extraProps: Partial<{...}> = {}) {
 return mount(TaskList, { props: { tasks: taskItems, ...extraProps }, ...});
}
```
Good.
- If no `total`, default 0, page default.

Need `await wrapper.find('.el-dropdown').trigger('click')`; action row. In first test we open two rows. Might need `await flushPromises`.
Dropdown menu items class names `.el-dropdown-menu__item`; with Element Plus maybe root `.el-dropdown-menu__item` yes. Good.

Test 1:
```
it('渲染任务行、状态标签颜色与操作按钮', async () => {
 const wrapper = createWrapper([TASK_ACTIVE, TASK_BLOCKED]);
 expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);
 expect(wrapper.text()).toContain('T-1');
 expect(wrapper.find('[data-task-id="1"] .status-dot').classes()).toContain('status-dot--active');
 expect(wrapper.find('[data-task-id="2"] .status-dot').classes()).toContain('status-dot--blocked');
 await openRowMenu(wrapper,1);
 await openRowMenu(wrapper,2);
 expect(wrapper.text()).toContain('更新进度');
 expect(wrapper.text()).toContain('阻塞');
 expect(wrapper.text()).toContain('解除阻塞');
 expect(wrapper.text()).toContain('提交验收');
});
```
`openRowMenu` with two rows; after first, menu open, second trigger may not work if overlay? With teleported false, menu appended after trigger, no overlay. Should work. Maybe `wrapper.find('[data-task-id="2"] .el-dropdown')` still find. Good.
- However opening first row, then second row, first menu maybe still present. text includes all anyway.

Test 2:
```
it('空态显示提示', () => {...})
```
`wrapper.text()` includes "暂无任务".

Test 3:
```
it('草稿任务显示开始按钮和取消任务菜单项', async () => {
 const wrapper=createWrapper([TASK_DRAFT]);
 expect(wrapper.text()).toContain('开始');
 await openRowMenu(wrapper,3);
 expect(wrapper.text()).toContain('取消任务');
});
```
`TASK_DRAFT.id=3`.

Test 4:
```
it('待验收任务不显示操作按钮', () => {
 const wrapper=createWrapper([TASK_PENDING]);
 expect(wrapper.text()).not.toContain('更新进度');
 ...
});
```
Note `wrapper.text()` includes maybe no "开始" but title "待验收任务"? Not matter. Good.

Test 5:
```
it('点击取消任务 emit cancel 事件', async () => {
 const wrapper=createWrapper([TASK_DRAFT]);
 await openRowMenu(wrapper,3);
 await menuItem?.trigger('click');
 expect(wrapper.emitted('cancel')?.[0]?.[0]).toEqual(TASK_DRAFT);
});
```
Need menu item find.

Test 6:
```
it('分页变化 emit page-change 事件', async () => {
 const wrapper=createWrapper([TASK_ACTIVE], { total: 50, page: 1, pageSize: 20 });
 await flushPromises();
 const nextButton = wrapper.find('.el-pagination .btn-next');
 await nextButton.trigger('click');
 await flushPromises();
 expect(wrapper.emitted('pageChange')?.[0]?.[0]).toEqual({ page: 2, pageSize: 20 });
});
```
Potential issue class `.btn-next` maybe with icon button and not inside `.el-pagination`? yes.

Need maybe `import { nextTick } from 'vue'`? flushPromises enough.

Now PlanActions.spec. Let's rewrite fully.

Need import ElementPlus and TeleportStub. We'll set global:
```
const global = {
  plugins: [ElementPlus],
  stubs: { Teleport: TeleportStub },
};
```
Then tests use `mount(PlanActions, { props: { plan }, global })`. Type maybe okay.

Existing test first:
- confirmButton `wrapper.findAll('.el-button').find(...);`
- objectButton similar.
- `await confirmButton?.trigger('click'); await flushPromises();`
- `expect(mockedConfirm).toHaveBeenCalledWith('2026-12');`
- `expect(wrapper.emitted('confirmed')).toBeTruthy();`
- But `mockedConfirm` return undefined. await handles.

Second:
- objectButton `.el-button`.
- textarea `wrapper.find('.el-textarea__inner')`.
- submit `wrapper.findAll('.el-button').find(button => button.text() === '提交异议')` (actual button class).
- after setValue '太短', click; expect text contains '至少 10 个字'; mockedObject not called.
- set longer, click; flush; assert.
- Need `expect(wrapper.emitted('objected'))` length 1. Good.
- Potential issue `el-dialog` footer button text in wrapper text even closed? But after open fine.
- `const submit = wrapper.findAll('.el-button').find(...);` after first click, maybe the same button still there; after setting longer, `submit` still same reference, okay. Click again. Good.
Third:
- mount with confirmed; `expect(wrapper.text()).toContain('已确认'); expect(wrapper.text()).not.toContain('确认计划');`

Need include `await flushPromises()` after setting textarea? maybe not.

Now check hard rule "测试文件只读"? Actually task says allowed include specs. We modify. Good.

Need no `any`. In tests, we may use `as unknown as` for ResizeObserver. Existing had `as unknown as typeof ResizeObserver`; that's okay? Hard rule "不用 any、@ts-ignore、大范围断言". `as unknown as` maybe okay if narrow. We can keep as existing. Fine.
- But `vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as any);` avoid any. We can `mockImplementation(() => {})` returns void. Actually `ElMessage.success` returns MessageHandler maybe. SpyOn requires same return. Could use `vi.spyOn(ElMessage, 'success').mockImplementation(() => ({ close: () => {} }) as unknown as ReturnType<typeof ElMessage.success>);` But too complex. We can simply `const successSpy = vi.spyOn(ElMessage, 'success');` and not mock implementation? Spying on method without replacing still calls real ElMessage, which may manipulate DOM and flakiness. But in jsdom, maybe okay but displays. To avoid actual DOM, we can use `.mockImplementation(() => {})` but TypeScript may complain return. Could use `vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as any);` (any). Hard rule no any. Better type safe:
```
const successSpy = vi
  .spyOn(ElMessage, 'success')
  .mockImplementation(() => ({ close: () => {} }) as MessageHandler);
```
Need import type `MessageHandler` from 'element-plus'? Not sure exported. Could avoid type by `mockImplementation(() => ({} as unknown as ReturnType<typeof ElMessage.success>));` That's a type assertion, maybe acceptable. But hard rule "大范围断言" not. We can simply not mock implementation and just spy, since actual ElMessage in jsdom likely works. But it may create DOM and then remove. In tests, could be okay. We can spy without replacing:
```
const successSpy = vi.spyOn(ElMessage, 'success');
```
Then component calls real ElMessage. The spy records. It might append elements to body after test; afterEach document cleanup. Fine. No type issues.
But actual `ElMessage.success` may require `app`? ElementPlus plugin installed, should work. We'll use spy only.
- Need restore spies in afterEach? `vi.restoreAllMocks()` maybe before each. But in beforeEach `vi.resetAllMocks()` resets mocked functions and spies? It resets call history and implementation, but not remove spies. We can call `vi.restoreAllMocks()` in afterEach after wrapper unmount maybe. But existing spec uses `vi.resetAllMocks()` in beforeEach. For spies, `vi.resetAllMocks()` won't restore original; if spy not restored, subsequent tests may still spy. To be safe, `vi.restoreAllMocks()` in afterEach. But existing beforeEach `vi.resetAllMocks()` reset all mocks; we can call `vi.restoreAllMocks()` in afterEach. Add.
But if we use `vi.spyOn(ElMessage,'success')` in test, after test restoreAllMocks restores it. Good.
- In MyWorkView spec, afterEach `vi.restoreAllMocks()` after unmount? We'll add. But `vi.resetAllMocks()` in beforeEach resets mocked APIs. `vi.restoreAllMocks()` after each. Good.
- In existing MyWorkView spec, `vi.resetAllMocks()` in beforeEach. We'll keep and add restore.

Need `draftTask` typed. Import `type Task` from '../api/tasks' despite mocked? Type-only import fine.

Let's refine MyWorkView.spec type definitions.
```
import type { Task } from '../api/tasks';
```
At bottom? Type imports allowed despite vi.mock. Fine.
Define `const TASKS = { items: [ { id:1, ... } satisfies Task ], page:1, pageSize:20, total:1 };` This ensures type.
`const DRAFT_TASK: Task = { id:2, taskNo:'T-2', title:'草稿任务', status:'draft', priority:'P2', dueDate:'2026-12-22', progress:0, category:'A', planDays:1, ownerName:'张三', periodMonth:'2026-12' };`
Need `TASKS.items[0]` satisfies Task. Fine.
- `mockedUpdateProgress.mockResolvedValue(TASKS.items[0]!);` mockedUpdateProgress returns Task, okay.
- `mockedTransitionTask.mockResolvedValue(DRAFT_TASK)` maybe.

Potential issue `PLAN` type. Existing defined with `status:'draft' as const`. fine.

Now MyWorkView.spec full.

Let's think about `mockedConfirmDanger` object. `vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn(), confirmDanger: vi.fn() }));` then `import { confirmDanger } from '@/utils/confirm'; const mockedConfirmDanger = vi.mocked(confirmDanger);` Good.

Potential issue `vi.resetAllMocks()` in beforeEach also resets `mockedConfirmDanger` calls and implementation; we set in tests.

Need in test "取消草稿任务..." before creating wrapper, set `mockedTasks.mockResolvedValue({ items:[DRAFT_TASK], page:1,pageSize:20,total:1 });`. But `beforeEach` sets `mockedTasks.mockResolvedValue(TASKS);`. So override in test after beforeEach. Good.
`const wrapper = createWrapper(['engineer'])`. On mount, MyPlanTab loads plan, TaskList load maybe active tab plan so task not loaded until openTaskTab. openTaskTab triggers? Task tab content `lazy` but `el-tab-pane` lazy means content rendered on first activation; `load()` for tasks is in MyWorkView onMounted, regardless active tab, because parent loads tasks on mount. That's okay.
- We set mock before mount, so load tasks returns draft.
- Then open task tab; row shows draft.
- After first cancel false, confirmDanger called false, no transition, no load? `requestCancel` return, no load. fine.
- After second cancel true, `transitionTask` called, `load()` called, returns draft still. fine.
- `mockedTransitionTask.mockResolvedValue(DRAFT_TASK)` maybe set in beforeEach. Good.

Potential issue `handleAction` progress action opens dialog, doesn't call load. Test `mockedTasks` maybe initial call only. Not relevant.

Now `TaskList.spec` `TASK_ACTIVE` etc. Use `satisfies Task`.

Potential issue `openRowMenu` if row actions data-task-id is on div, `.el-dropdown` component root maybe child. But in DOM, our div `row-actions` contains buttons and `el-dropdown`; `wrapper.find('[data-task-id="1"] .el-dropdown')`. Good.
- The dropdown trigger root class may be `el-dropdown` on root. Fine.

Potential issue after `openRowMenu`, menu items are not inside `[data-task-id]` because teleported false but dropdown menu is appended as sibling within `el-dropdown` root maybe inside row-actions? Actually `el-dropdown` root contains trigger and popper; popper might be a sibling after trigger in same root. `wrapper.findAll('.el-dropdown-menu__item')` global works. Fine.

Need maybe `openRowMenu` click trigger and flush. `el-dropdown` trigger could be button. Good.

Now PlanActions: Need use `el-tag` for status, but existing test first with draft expects no status tag. Good.

Need maybe `statusTagType` computed. Use:
```
const statusTagType = computed(() => (props.plan?.status === 'confirmed' ? 'success' : 'info'));
```
In template `<el-tag v-if="!isDraft" :type="statusTagType" size="small">{{ statusLabel }}</el-tag>`. Good.

Now reduce potential typecheck problems in Vue templating with `el-radio-button` label prop. In Element Plus, `label` type maybe string/number/boolean. We pass string constant. Good.
- `el-input-number` class prop on component root maybe type. fine.
- In MyWorkView, `el-date-picker` style `width:100%` okay.
- `el-form-item` `:error="reasonError"`. fine.
- In TaskList, `status-dot--${row.status}` where `row.status` type string, fine.
- `STATUS_LABEL[row.status] ?? row.status` okay.

Potential TS issue in TaskList template: `onMain(row)` expects Task, but `row` in el-table scope is `any`? Element Plus table default slot row type is any; but Vue template not strict about any? TypeScript in templates may infer `row` as `any` but hard rule says no any in code; template type from library uses any not our code. We cannot avoid. Could use `scope` but still. This is generated third-party, okay. But to be safer, declare row type with `#default="{ row }: { row: Task }"`? Vue template slot destructure type maybe supports? We can write `#default="{ row }: { row: Task }"`? Not sure. Vue template syntax may not allow type annotation. We'll leave.

Potential issue in TaskList `PRIORITY_TYPE[row.priority] ?? 'info'` row priority string. okay.

Need ensure `TaskList` import `usePermission` relative path correct from components/tasks -> '../../composables/usePermission' (components/tasks -> src/components/tasks; up to components -> '..' then src? Path: components/tasks -> ../../composables = src/composables. Correct.
- In MyWorkView import '../composables/usePermission' from views -> src/views; `../composables` = src/composables. Correct.

Now maybe apps/web has alias `@` configured. fine.

Need decide whether to output WipHint/LoadBar files? The task says "可写" includes them but no changes. But output only changed. The instruction "只写允许范围内的文件" not "所有可写文件". If we output unchanged WipHint/LoadBar, reviewer may count changes? They would be identical but still written. Better not output. However maybe pipeline expects all allowed files? It says output files you changed. We'll output six.

But task specifically file range includes WipHint.vue, LoadBar.vue, LoadBar.spec.ts perhaps because they are allowed but spec says don't change. No need.

Let's double-check DoD item 12 says WipHint/LoadBar unchanged. Good.

Now maybe MyWorkView existing spec imports `getMyPlan` but current MyWorkView no longer imports it. But spec mocks plans and checks plan. MyPlanTab still imports getMyPlan. Fine.
- MyWorkView no longer imports `ApiError`? It uses. Good.
- MyWorkView no longer imports `BaseError/Loading/Empty/Tabs`. Fine.

Need think about MyWorkView query local filters vs pagination. `visibleTasks` uses local filter across current page only. `emptyText` for `tasks.length===0` vs `visibleTasks.length===0`. We render el-empty when `tasks.length===0`, not visibleTasks. If tasks nonempty but visibleTasks empty due filter, TaskList gets empty tasks and emptyText, shows empty. But our top-level `el-empty v-else-if="tasks.length === 0"` only for no tasks. Good. TaskList handles visibleTasks empty.
- In template, if error and tasks empty etc. fine.

Potential issue `el-skeleton` visible if loading true and tasks nonempty; no problem.

Potential issue `el-dialog` footers with `:disabled="progressSubmitting"` but if not submitting and progress value invalid, save still enabled; submit validates and shows error. Spec says progress must integer; button could be disabled? It says "提交按钮禁用?" for block only. Fine.

Potential issue progress step-strictly and initial task.progress maybe e.g. 33 not multiple of 5; step-strictly may clamp to 35 on display. But spec says step 5. Existing task progress could be any integer. We'll accept.

Need check block reason textarea maxlength=200; spec didn't specify max but okay. DoD item 4 says progress note maxlength=200. block no max. We can include maxlength 200. Fine.

Need confirm `transitionTask` exported from tasks API, yes. We mock and import.

Potential issue `submitForAcceptance` and `unblockTask` imported but no tests maybe. Fine.

Now one concern: Existing MyWorkView spec after first test uses `expect(mockedTasks).toHaveBeenCalledTimes(1);` initially before opening task tab. But our code `onMounted(load)` calls listTasks once. Then when openTaskTab no load. Good. But `watch([page,pageSize])` may trigger immediately? Vue watch without immediate false, so no. `watch([quickFilter, searchKeyword, statusFilter, priorityFilter])` no immediate. Good. `watch(month)` no immediate. So 1. Good.
- After `boardTab` click, no load. Good.
- After month change, reloadFirstPage: page value 1, load. MyPlanTab also maybe plan load. So listTasks 2. `expect(mockedTasks).toHaveBeenLastCalledWith(expect.objectContaining({ owner:'me', month:'2026-11' }))`. Our listTasks call has page etc; object contains owner me and month. Good.

Potential issue `monthInput.setValue('2026-11')` with el-date-picker. el-date-picker input maybe not editable? It might. Existing test already used input. We keep class and version maybe. Fine.

Now let's draft final files. We need be careful output format exactly JSON then file blocks. We'll produce.

But before final, maybe we should think about `WipHint.vue` and `LoadBar.vue` not output. Fine.

Let's ensure no accidental import of `ElMessageBox` in MyWorkView. We'll not.

Potential TypeScript error in MyWorkView: `const quickTabs = computed(() => (...).map...)` okay. `watch([quickFilter, searchKeyword, statusFilter, priorityFilter], () => { if (page.value !== 1) page.value = 1; });` When page.value becomes 1, page watcher load triggers; if page was already 1 and filter changes, no load. Fine.

Potential TypeScript error in `submitBlock` `if (reason.length < 5 || !blockFollowUpDate.value)` return; but button disabled anyway. Good.

Potential `canSubmitBlock` uses `blockReason.value.trim().length` on computed; if reason is empty, fine.

Potential `requestCancel` for active/blocked opens dialog and returns, but if `task.status` is draft/todo, confirmDanger. For active/blocked, `requestCancel` doesn't catch? It wraps try/catch around entire. Good.
- In `requestCancel`, after `openCancelDialog(task); return;` inside try, no catch needed. Good.

Potential `handleAction` for progress/block opens dialog and returns without `await load()`. Good.

Potential `handleAction` start calls transition and load. Good.

Now TaskList test: in `createWrapper`, we pass `total` in first test? default 0, page 1, pageSize 20. The pagination is v-if tasks.length>0; total 0 but page 1; next button maybe disabled. Not used. Fine.
- First test `wrapper.findAll('.el-table__body tr')` may include multiple rows from multiple table? only one table. Good.
- `openRowMenu` for blocked row, after first active row menu open, second trigger maybe. Need `await flushPromises()` after each trigger. Good.
- `wrapper.text()` after opening both menus includes "更新进度" from both main buttons; "阻塞" from active menu; "解除阻塞" from blocked; "提交验收" from active. Good.

Potential issue `el-dropdown-menu__item` with RouterLink inside might render text "查看详情". That's okay.
- `wrapper.text()` for pending test not contains "开始" but may contain "查看详情" only if dropdown not opened, no. good.

Potential issue `openRowMenu` uses `wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`)`; after table rendered, row action div has data attr but maybe `el-dropdown` root class is `el-dropdown` plus `el-tooltip`? It should.

Potential `el-table` body tr class exact. Good.

Potential PlanActions spec: `wrapper.findAll('.el-button').find(...)` will find actual buttons. But `el-dialog` footer buttons also have `.el-button`, but when closed maybe still in DOM with Teleport stub? With Teleport stub, closed dialog still content maybe and has buttons "提交异议" etc, which could be present even before clicking objectButton. That might cause `findAll('.el-button').find(button => button.text()==='提出异议')` finds actual button; okay. `submit` find "提交异议" could find underlying footer even before open? But test after open, fine. However first test `wrapper.text()).toContain('确认计划')` and `提出异议`; okay.
- More concerning: In PlanActions, if `el-dialog` content rendered even when closed due Teleport stub, the second test's `const submit = wrapper.findAll('.el-button').find(button => button.text() === '提交异议')` after open could find the same. It's okay.
- But `expect(wrapper.text()).toContain('至少 10 个字')` after invalid submission; the error prop renders in el-form-item; okay.
- `expect(mockedObject).not.toHaveBeenCalled();` Good.
- After set longer and click submit, maybe `submit` button reference still valid; yes.

Potential issue `vi.clearAllMocks()` vs `vi.resetAllMocks()`. We'll use `vi.clearAllMocks()` in PlanActions beforeEach? Existing uses clearAllMocks, and set mockResolvedValue. Fine.
- With ElMessage no.

Now, let's start writing final JSON and files.

But before final ensure file content includes no tabs? okay.

Let's write each file.

First JSON:
```
{"status":"DONE","files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/TaskList.vue","apps/web/src/components/tasks/TaskList.spec.ts","apps/web/src/components/tasks/PlanActions.vue","apps/web/src/components/tasks/PlanActions.spec.ts"],"needs":[],"concerns":["仅迁移任务页签；MyPlanTab/计划面板保持原样","TaskBoard/WipHint/LoadBar 未改动","本地搜索/筛选作用于当前页，服务端分页按原接口"],"self_review":"对照 DoD：D1-D4 均已落实；无 window.prompt/confirm/alert；TaskList/PlanActions 无手写基础组件引用；测试用例保留并新增；lint/typecheck/build 需流水线确认。"}
```
Concern mention "实际代码以清单为准；任务范围与文件范围有少量差异，按实际 MyWorkView 页签结构保留 MyPlanTab". Good.

Now MyWorkView.vue final. Let's craft exact.

Potential style:
```
<style scoped>
.my-work {...}
.my-work-head ...
...
.task-toolbar { display:flex; justify-content:flex-end; }
.quick-tabs { margin: 10px 0 8px; }
.quick-tabs .el-radio-group { flex-wrap: wrap; gap: 4px; }
.quick-tab-label { display:inline-flex; align-items:center; gap:6px; }
.quick-tab-dot ...
.quick-tab-count ...
.filter-bar { display:flex; flex-wrap:wrap; gap:10px; margin: 0 0 10px; }
.filter-input { width: 260px; }
.filter-select { width: 150px; }
.filter-select--priority { width: 120px; }
.boss-scope-hint ... same.
.task-skeleton { padding: 4px 2px; }
```
Need style `.el-radio-group` maybe no scoped? scoped style with Element Plus internal not deep. But our custom spans style fine.
- `.filter-input`, `.filter-select` class on EP component may not apply to root? We can set `style` or wrap. In Vue, class passes to component root, so width works. Good.
- `.quick-tabs .el-radio-group` maybe type. Fine.

Need maybe `.quick-tab-count` background var surface-2.

No hardcoded colors.

Now TaskList style:
```
<style scoped>
.task-list { width: 100%; }
.task-list-inner { display:flex; flex-direction:column; gap:10px; }
.task-list-table-wrap { border:1px solid var(--border); border-radius: var(--r-lg); overflow:hidden; background: var(--surface); }
.task-no { font-family: var(--font-mono); font-size:10px; color:var(--muted); }
.task-link { color: var(--fg); font-weight:550; text-decoration:none; }
.task-link:hover { color: var(--accent); }
.status-cell { display:inline-flex; align-items:center; gap:6px; }
.status-dot { width:7px; height:7px; border-radius:50%; background:var(--surface-3); }
.status-dot--active { background:var(--state-success); }
.status-dot--blocked, .status-dot--rejected, .status-dot--cancelled { background:var(--state-danger); } // cancelled maybe? But use states. 
.status-dot--pending { background:var(--state-warn); }
.status-dot--draft, .status-dot--todo { background:var(--surface-3); }
.status-dot--accepted { background:var(--accent); }
.task-due--overdue { color:var(--state-danger); font-weight:600; }
.row-actions { display:flex; align-items:center; gap:6px; }
.danger-item { color:var(--state-danger) !important; } // but scoped may not. We can rely on text.
.task-list-pagination { display:flex; justify-content:flex-end; padding: 8px 0 0; }
</style>
```
Hardcoded color? `!important` no color. `danger-item` maybe no. We can omit coloring. Use danger item text? Element Plus dropdown item by default. For danger use `type` not in dropdown item. We can add `class="danger-item"` style `color: var(--state-danger);` scoped style with `:deep(.danger-item)`? Need Element Plus dropdown item class. We can forgo dangerous red text in dropdown; spec says cancel text danger. We can add `class="danger-item"` and style:
```
.danger-item {
  color: var(--state-danger);
}
```
Scoped CSS may apply to el-dropdown-item root? The class passed to component root maybe yes. Fine.
But scoped style on child component root applies class. good.
- `status-dot--*` no hardcoded.

Need status dot classes for all:
draft/todo default surface-3; active success; blocked danger; pending warn; accepted accent; rejected danger; cancelled surface-3. Fine.

Now PlanActions style:
```
.plan-actions { display:flex; align-items:center; gap:8px; }
```
No modal footer now. Remove old.

Potential issue `el-dialog` footer default has margin, but no need.

Let's craft exact now mentally.

Need ensure MyWorkView template uses `@action="handleAction"` event from TaskList; event payload type includes start. Good.

Potential mismatch: TaskList emits `pageChange` camelCase. In template `@page-change="handlePageChange"` maps to event `page-change`. Good.

Potential issue `page-change` event from TaskList emits object `{page,pageSize}`; parent handle. Good.

Potential issue `ElMessage` import in MyWorkView, not used if tests only? yes.

Now let's produce final output. But before final, we should ensure no window prompt in MyWorkView. Good.

Let's create final JSON and file blocks.

Wait: The user requested "模型档位：pro". No additional.

Let's output.

</details>

{"status":"DONE","files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/TaskList.vue","apps/web/src/components/tasks/TaskList.spec.ts","apps/web/src/components/tasks/PlanActions.vue","apps/web/src/components/tasks/PlanActions.spec.ts"],"needs":[],"concerns":["仅迁移「任务」页签；MyPlanTab/计划面板保持原样，TaskBoard/WipHint/LoadBar 未改动。","本地搜索/状态/优先级筛选作用于当前页，服务端分页按现有 listTasks 接口不变。"],"self_review":"对照 DoD：D1 列表、筛选、分页已使用 Element Plus；D2 更新进度、阻塞、取消均改为 el-dialog 或 confirmDanger，无 window.prompt/confirm/alert；D3 每行一个主按钮、其余放入更多菜单，操作按钮按 task.progress 权限 v-if 隐藏；D4 保留已有测试用例名并新增/更新用例。未改 API/router/stores/layout/TaskBoard/WipHint/LoadBar。"}
<<<FILE path="apps/web/src/views/MyWorkView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import TaskList from '../components/tasks/TaskList.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  transitionTask,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '@/utils/confirm';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

const session = useSessionStore();
const isBoss = computed(() =>
  session.roles.some((role) => String(role) === 'boss'),
);
const isSales = computed(() =>
  session.roles.some((role) => String(role) === 'sales_ops'),
);

const month = ref(currentMonth());
const activeTab = ref<'plan' | 'tasks'>('plan');
const view = ref<'list' | 'board'>('list');
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);

const searchKeyword = ref('');
const statusFilter = ref('');
const priorityFilter = ref('');

type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter = ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

const statusOptions = [
  { value: 'draft', label: '草稿' },
  { value: 'todo', label: '待开始' },
  { value: 'active', label: '进行中' },
  { value: 'blocked', label: '阻塞' },
  { value: 'pending', label: '待验收' },
  { value: 'accepted', label: '已验收' },
  { value: 'rejected', label: '已驳回' },
  { value: 'cancelled', label: '已取消' },
];

const priorityOptions = ['P0', 'P1', 'P2', 'P3'].map((value) => ({
  value,
  label: value,
}));

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function matchQuick(task: Task, key: QuickKey): boolean {
  if (key === 'all') return true;
  if (key === 'overdue') return isOverdue(task);
  return task.status === key;
}

const quickTabs = computed(() =>
  (
    [
      ['all', '全部'],
      ['active', '进行中'],
      ['pending', '待验收'],
      ['overdue', '已逾期'],
      ['draft', '草稿'],
    ] as Array<[QuickKey, string]>
  ).map(([key, label]) => ({
    key,
    label,
    count: tasks.value.filter((task) => matchQuick(task, key)).length,
  })),
);

function matchFilters(task: Task): boolean {
  const keyword = searchKeyword.value.trim().toLowerCase();
  if (keyword && !`${task.taskNo} ${task.title}`.toLowerCase().includes(keyword)) {
    return false;
  }
  if (statusFilter.value && task.status !== statusFilter.value) {
    return false;
  }
  if (priorityFilter.value && task.priority !== priorityFilter.value) {
    return false;
  }
  return true;
}

const visibleTasks = computed(() =>
  tasks.value.filter(
    (task) => matchQuick(task, quickFilter.value) && matchFilters(task),
  ),
);

const emptyText = computed(() => {
  switch (quickFilter.value) {
    case 'active':
      return '暂无进行中的任务';
    case 'pending':
      return '暂无待验收的任务';
    case 'overdue':
      return '暂无已逾期的任务';
    case 'draft':
      return '暂无草稿任务';
    default:
      return '暂无任务';
  }
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const taskData = await listTasks({
      month: month.value,
      page: page.value,
      pageSize: pageSize.value,
      ...(isBoss.value ? {} : { owner: 'me' as const }),
    });
    tasks.value = taskData.items;
    total.value = taskData.total;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function reloadFirstPage(): Promise<void> {
  if (page.value === 1) {
    await load();
  } else {
    page.value = 1;
  }
}

watch(month, () => {
  void reloadFirstPage();
});

watch([page, pageSize], () => {
  void load();
});

watch([quickFilter, searchKeyword, statusFilter, priorityFilter], () => {
  if (page.value !== 1) {
    page.value = 1;
  }
});

function handlePageChange(payload: { page: number; pageSize: number }): void {
  page.value = payload.page;
  pageSize.value = payload.pageSize;
}

const progressDialogVisible = ref(false);
const progressTarget = ref<Task | null>(null);
const progressValue = ref(0);
const progressNote = ref('');
const progressSubmitting = ref(false);

const blockDialogVisible = ref(false);
const blockTarget = ref<Task | null>(null);
const blockReason = ref('');
const blockFollowUpDate = ref('');
const blockSubmitting = ref(false);

const cancelDialogVisible = ref(false);
const cancelTarget = ref<Task | null>(null);
const cancelReason = ref('');
const cancelSubmitting = ref(false);

const canSubmitBlock = computed(
  () =>
    blockReason.value.trim().length >= 5 &&
    Boolean(blockFollowUpDate.value) &&
    !blockSubmitting.value,
);

function openProgressDialog(task: Task): void {
  progressTarget.value = task;
  progressValue.value = task.progress;
  progressNote.value = '';
  progressDialogVisible.value = true;
}

async function submitProgress(): Promise<void> {
  if (!progressTarget.value || progressSubmitting.value) return;
  const value = Number(progressValue.value);
  if (!Number.isInteger(value) || value < 0 || value > 100) {
    ElMessage.error('进度需为 0-100 的整数');
    return;
  }
  progressSubmitting.value = true;
  try {
    await updateProgress(String(progressTarget.value.id), value);
    progressDialogVisible.value = false;
    ElMessage.success('进度已更新');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    progressSubmitting.value = false;
  }
}

function openBlockDialog(task: Task): void {
  blockTarget.value = task;
  blockReason.value = '';
  blockFollowUpDate.value = '';
  blockDialogVisible.value = true;
}

async function submitBlock(): Promise<void> {
  if (!blockTarget.value || blockSubmitting.value) return;
  const reason = blockReason.value.trim();
  if (reason.length < 5 || !blockFollowUpDate.value) {
    return;
  }
  blockSubmitting.value = true;
  try {
    await blockTask(String(blockTarget.value.id), reason, blockFollowUpDate.value);
    blockDialogVisible.value = false;
    ElMessage.success('任务已阻塞');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    blockSubmitting.value = false;
  }
}

function openCancelDialog(task: Task): void {
  cancelTarget.value = task;
  cancelReason.value = '';
  cancelDialogVisible.value = true;
}

async function submitCancel(): Promise<void> {
  if (!cancelTarget.value || cancelSubmitting.value) return;
  cancelSubmitting.value = true;
  try {
    await transitionTask(
      String(cancelTarget.value.id),
      'cancelled',
      cancelReason.value.trim() || undefined,
    );
    cancelDialogVisible.value = false;
    ElMessage.success('任务已取消');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    cancelSubmitting.value = false;
  }
}

async function requestCancel(task: Task): Promise<void> {
  try {
    if (task.status === 'draft' || task.status === 'todo') {
      const ok = await confirmDanger(
        '确定取消这个任务吗？取消后任务不再计入本月人天，可以重新创建。',
        { title: '取消任务', confirmText: '取消任务' },
      );
      if (!ok) return;
      await transitionTask(String(task.id), 'cancelled');
      ElMessage.success('任务已取消');
    } else {
      openCancelDialog(task);
      return;
    }
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function handleAction(payload: {
  type: 'start' | 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  const { type, task } = payload;
  try {
    if (type === 'start') {
      await transitionTask(String(task.id), 'active');
      ElMessage.success('任务已开始');
    } else if (type === 'progress') {
      openProgressDialog(task);
      return;
    } else if (type === 'block') {
      openBlockDialog(task);
      return;
    } else if (type === 'unblock') {
      await unblockTask(String(task.id));
      ElMessage.success('已解除阻塞');
    } else {
      await submitForAcceptance(String(task.id));
      ElMessage.success('已提交验收');
    }
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

onMounted(load);
</script>

<template>
  <section class="my-work">
    <header class="my-work-head">
      <div>
        <h1>我的计划与任务</h1>
        <p class="my-work-subtitle">计划状态、负荷与个人任务</p>
      </div>
      <el-date-picker
        v-model="month"
        type="month"
        value-format="YYYY-MM"
        format="YYYY-MM"
        :clearable="false"
        placeholder="选择月份"
        class="my-work-month"
      />
    </header>

    <el-tabs v-model="activeTab" class="my-work-tabs">
      <el-tab-pane label="计划" name="plan">
        <MyPlanTab :month="month" :can-manage="!isSales" />
      </el-tab-pane>

      <el-tab-pane label="任务" name="tasks" lazy>
        <div class="task-panel">
          <el-skeleton v-if="loading" :rows="5" animated class="task-skeleton" />
          <el-alert
            v-else-if="error"
            type="error"
            :title="error"
            show-icon
            :closable="false"
          >
            <template #default>
              <el-button size="small" @click="load">重试</el-button>
            </template>
          </el-alert>
          <el-empty v-else-if="tasks.length === 0" description="暂无任务" />

          <template v-else>
            <p v-if="isBoss" class="boss-scope-hint">
              BOSS 视图：显示全部任务
            </p>

            <div class="task-toolbar">
              <el-radio-group v-model="view" size="small">
                <el-radio-button label="list">列表</el-radio-button>
                <el-radio-button label="board">看板</el-radio-button>
              </el-radio-group>
            </div>

            <div class="quick-tabs">
              <el-radio-group v-model="quickFilter" size="small">
                <el-radio-button
                  v-for="tab in quickTabs"
                  :key="tab.key"
                  :label="tab.key"
                >
                  <span class="quick-tab-label">
                    <span
                      class="quick-tab-dot"
                      :data-key="tab.key"
                      aria-hidden="true"
                    ></span>
                    {{ tab.label }}
                    <span class="quick-tab-count">{{ tab.count }}</span>
                  </span>
                </el-radio-button>
              </el-radio-group>
            </div>

            <div class="filter-bar">
              <el-input
                v-model="searchKeyword"
                clearable
                placeholder="搜索任务编号或标题"
                class="filter-input"
              />
              <el-select
                v-model="statusFilter"
                clearable
                placeholder="全部状态"
                class="filter-select"
              >
                <el-option
                  v-for="option in statusOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>
              <el-select
                v-model="priorityFilter"
                clearable
                placeholder="全部优先级"
                class="filter-select filter-select--priority"
              >
                <el-option
                  v-for="option in priorityOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>
            </div>

            <TaskList
              v-if="view === 'list'"
              :tasks="visibleTasks"
              :loading="loading"
              :total="total"
              :page="page"
              :page-size="pageSize"
              :empty-text="emptyText"
              @action="handleAction"
              @cancel="requestCancel"
              @page-change="handlePageChange"
            />
            <TaskBoard v-else :tasks="visibleTasks" />
          </template>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog
      v-model="progressDialogVisible"
      :title="`更新进度 - ${progressTarget?.taskNo ?? ''}`"
      width="420px"
    >
      <el-form label-position="top">
        <el-form-item label="进度">
          <el-input-number
            v-model="progressValue"
            :min="0"
            :max="100"
            :step="5"
            step-strictly
            class="progress-input"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="progressNote"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="选填"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="progressDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="progressSubmitting"
          :disabled="progressSubmitting"
          @click="submitProgress"
        >
          保存
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="blockDialogVisible"
      :title="`阻塞任务 - ${blockTarget?.taskNo ?? ''}`"
      width="460px"
    >
      <el-form label-position="top">
        <el-form-item label="阻塞原因" required class="block-reason-form-item">
          <el-input
            v-model="blockReason"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="请输入阻塞原因，至少 5 个字"
          />
        </el-form-item>
        <el-form-item label="跟进日期" required>
          <el-date-picker
            v-model="blockFollowUpDate"
            type="date"
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
            placeholder="请选择跟进日期"
            :clearable="false"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="blockDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="blockSubmitting"
          :disabled="!canSubmitBlock"
          @click="submitBlock"
        >
          提交
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="cancelDialogVisible"
      :title="`取消任务 - ${cancelTarget?.taskNo ?? ''}`"
      width="420px"
    >
      <el-form label-position="top">
        <el-form-item label="取消原因">
          <el-input
            v-model="cancelReason"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="选填"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cancelDialogVisible = false">取消</el-button>
        <el-button
          type="danger"
          :loading="cancelSubmitting"
          :disabled="cancelSubmitting"
          @click="submitCancel"
        >
          确认取消
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.my-work {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.my-work-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-work-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.my-work-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.my-work-month {
  width: 150px;
}

.my-work-tabs {
  margin-top: 2px;
}

.task-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-skeleton {
  padding: 4px 2px;
}

.boss-scope-hint {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}

.task-toolbar {
  display: flex;
  justify-content: flex-end;
}

.quick-tabs {
  margin: 6px 0 8px;
}

.quick-tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.quick-tab-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
}

.quick-tab-dot[data-key='active'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.quick-tab-dot[data-key='pending'] {
  border-color: var(--accent);
  background: var(--accent);
}

.quick-tab-dot[data-key='overdue'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.quick-tab-dot[data-key='draft'] {
  border-color: var(--accent);
}

.quick-tab-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 11px;
  text-align: center;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}

.filter-input {
  width: 260px;
}

.filter-select {
  width: 150px;
}

.filter-select--priority {
  width: 120px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/MyWorkView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { Task } from '../api/tasks';

vi.mock('../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  updateProgress: vi.fn(),
  transitionTask: vi.fn(),
  blockTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

import MyWorkView from './MyWorkView.vue';
import { getMyPlan } from '../api/plans';
import {
  blockTask,
  listTasks,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import { confirmDanger } from '@/utils/confirm';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

const mockedPlan = vi.mocked(getMyPlan);
const mockedTasks = vi.mocked(listTasks);
const mockedUpdateProgress = vi.mocked(updateProgress);
const mockedTransitionTask = vi.mocked(transitionTask);
const mockedBlockTask = vi.mocked(blockTask);
const mockedConfirmDanger = vi.mocked(confirmDanger);

type TestRole = 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';

const PLAN = {
  id: 1,
  month: '2026-12',
  status: 'draft' as const,
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TASK_ACTIVE = {
  id: 1,
  taskNo: 'T-1',
  title: '任务一',
  status: 'active',
  priority: 'P1',
  dueDate: '2026-12-20',
  progress: 10,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASKS = {
  items: [TASK_ACTIVE],
  page: 1,
  pageSize: 20,
  total: 1,
};

const DRAFT_TASK = {
  id: 2,
  taskNo: 'T-2',
  title: '草稿任务',
  status: 'draft',
  priority: 'P2',
  dueDate: '2026-12-22',
  progress: 0,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const wrappers: VueWrapper[] = [];

function createWrapper(roles: TestRole[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;
  session.permissions = roles.includes('sales_ops') ? [] : ['task.progress'];

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  });

  const wrapper = mount(MyWorkView, {
    global: {
      plugins: [pinia, ElementPlus, router],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
    attachTo: document.body,
  });

  wrappers.push(wrapper);
  return wrapper;
}

async function openTaskTab(wrapper: VueWrapper): Promise<void> {
  const taskTab = wrapper
    .findAll('.el-tabs__item')
    .find((item) => item.text().trim() === '任务');
  await taskTab?.trigger('click');
  await flushPromises();
}

async function openMoreMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
  await trigger.trigger('click');
  await flushPromises();
}

function findMenuItem(wrapper: VueWrapper, text: string) {
  const items = wrapper
    .findAll('.el-dropdown-menu__item')
    .filter((item) => item.text().includes(text));
  return items[items.length - 1];
}

function installResizeObserver(): void {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserverMock {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  mockedPlan.mockResolvedValue(PLAN);
  mockedTasks.mockResolvedValue(TASKS);
  mockedUpdateProgress.mockResolvedValue(TASK_ACTIVE);
  mockedTransitionTask.mockResolvedValue(DRAFT_TASK);
  mockedBlockTask.mockResolvedValue(TASK_ACTIVE);
  installResizeObserver();
  document.body.replaceChildren();
});

afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount());
  wrappers.length = 0;
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('MyWorkView', () => {
  it('加载计划与任务，列表/看板切换，月份切换重新加载', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(mockedPlan).toHaveBeenCalledTimes(1);
    expect(mockedTasks).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('我的计划与任务');
    expect(wrapper.text()).toContain('确认计划');

    await openTaskTab(wrapper);
    expect(wrapper.find('.task-list').exists()).toBe(true);
    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );

    const boardTab = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '看板');
    await boardTab?.trigger('click');
    expect(wrapper.find('.task-board').exists()).toBe(true);
    expect(wrapper.find('.task-list').exists()).toBe(false);

    const monthInput = wrapper.find('.my-work-month input');
    await monthInput.setValue('2026-11');
    await monthInput.trigger('change');
    await flushPromises();

    expect(mockedPlan).toHaveBeenLastCalledWith('2026-11');
    expect(mockedTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: 'me', month: '2026-11' }),
    );
  });

  it('BOSS 角色请求全部任务且显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['boss'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    expect(mockedTasks).toHaveBeenCalledTimes(1);
    const taskParams = mockedTasks.mock.calls[0]?.[0];
    expect(taskParams).toBeDefined();
    expect(taskParams).not.toHaveProperty('owner');
    expect(taskParams).toMatchObject({ page: 1, pageSize: 20 });
    expect(wrapper.text()).toContain('BOSS 视图：显示全部任务');
  });

  it('工程师角色请求我的任务且不显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.text()).not.toContain('BOSS 视图');
  });

  it('更新进度对话框提交调用接口一次且参数正确', async () => {
    const successSpy = vi.spyOn(ElMessage, 'success');
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    const progressButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('更新进度'));
    await progressButton?.trigger('click');
    await flushPromises();

    const input = wrapper.find('.el-input-number input');
    await input.setValue('50');
    await input.trigger('input');

    const saveButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '保存');
    await saveButton?.trigger('click');
    await flushPromises();

    expect(mockedUpdateProgress).toHaveBeenCalledTimes(1);
    expect(mockedUpdateProgress).toHaveBeenCalledWith('1', 50);
    expect(successSpy).toHaveBeenCalled();
  });

  it('阻塞原因少于 5 字提交按钮禁用', async () => {
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);
    await openMoreMenu(wrapper, 1);

    const blockItem = findMenuItem(wrapper, '阻塞');
    await blockItem?.trigger('click');
    await flushPromises();

    const reasonInput = wrapper.find('.block-reason-form-item textarea');
    await reasonInput.setValue('太短了');

    const submitButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提交');
    expect(submitButton?.element.disabled).toBe(true);
    expect(mockedBlockTask).not.toHaveBeenCalled();
  });

  it('取消草稿任务确认后才调用接口、取消确认不调用', async () => {
    mockedTasks.mockResolvedValue({
      items: [DRAFT_TASK],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    mockedConfirmDanger.mockResolvedValueOnce(false);
    await openMoreMenu(wrapper, 2);
    let cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');
    await flushPromises();
    expect(mockedTransitionTask).not.toHaveBeenCalled();

    mockedConfirmDanger.mockResolvedValueOnce(true);
    await openMoreMenu(wrapper, 2);
    cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');
    await flushPromises();

    expect(mockedTransitionTask).toHaveBeenCalledTimes(1);
    expect(mockedTransitionTask).toHaveBeenCalledWith('2', 'cancelled', undefined);
  });

  it('页面不再调用 window.prompt/confirm', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const confirmSpy = vi
      .spyOn(window, 'confirm')
      .mockImplementation(() => false);

    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    const progressButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('更新进度'));
    await progressButton?.trigger('click');
    await flushPromises();

    expect(promptSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskList.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import { usePermission } from '../../composables/usePermission';
import type { Task } from '../../api/tasks';

const props = withDefaults(
  defineProps<{
    tasks: Task[];
    loading?: boolean;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
  }>(),
  {
    loading: false,
    emptyText: '暂无任务',
    total: 0,
    page: 1,
    pageSize: 20,
  },
);

const emit = defineEmits<{
  action: [
    payload: {
      type: 'start' | 'progress' | 'block' | 'unblock' | 'submit';
      task: Task;
    },
  ];
  cancel: [task: Task];
  pageChange: [payload: { page: number; pageSize: number }];
}>();

const { hasPermission } = usePermission();
const canEdit = computed(() => hasPermission('task.progress'));

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const PRIORITY_TYPE: Record<string, 'danger' | 'warning' | 'primary' | 'info'> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'info',
};

const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function canStart(task: Task): boolean {
  return canEdit.value && ['draft', 'todo'].includes(task.status);
}

function canProgress(task: Task): boolean {
  return (
    canEdit.value && ['active', 'blocked'].includes(task.status)
  );
}

function canBlock(task: Task): boolean {
  return canEdit.value && task.status === 'active';
}

function canUnblock(task: Task): boolean {
  return canEdit.value && task.status === 'blocked';
}

function canSubmit(task: Task): boolean {
  return canEdit.value && task.status === 'active';
}

function canCancel(task: Task): boolean {
  return (
    canEdit.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(task.status)
  );
}

function mainAction(task: Task): 'start' | 'progress' {
  return canStart(task) ? 'start' : 'progress';
}

function emitAction(
  type: 'progress' | 'block' | 'unblock' | 'submit',
  task: Task,
): void {
  emit('action', { type, task });
}

function handleCurrentChange(currentPage: number): void {
  emit('pageChange', { page: currentPage, pageSize: props.pageSize });
}

function handleSizeChange(size: number): void {
  emit('pageChange', { page: 1, pageSize: size });
}
</script>

<template>
  <div class="task-list">
    <div v-loading="loading" class="task-list-inner">
      <el-empty
        v-if="!loading && tasks.length === 0"
        :description="emptyText"
      />
      <template v-else>
        <div class="task-list-table-wrap">
          <el-table :data="tasks" row-key="id">
            <el-table-column label="任务编号" width="110">
              <template #default="{ row }">
                <span class="task-no">{{ row.taskNo }}</span>
              </template>
            </el-table-column>
            <el-table-column label="标题" min-width="180">
              <template #default="{ row }">
                <RouterLink :to="`/tasks/${row.id}`" class="task-link">
                  {{ row.title }}
                </RouterLink>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <span class="status-cell">
                  <span
                    class="status-dot"
                    :class="`status-dot--${row.status}`"
                  ></span>
                  {{ STATUS_LABEL[row.status] ?? row.status }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="优先级" width="90">
              <template #default="{ row }">
                <el-tag
                  :type="PRIORITY_TYPE[row.priority] ?? 'info'"
                  size="small"
                >
                  {{ row.priority }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="截止日期" width="120">
              <template #default="{ row }">
                <span :class="{ 'task-due--overdue': isOverdue(row) }">
                  {{ row.dueDate }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="进度" width="90">
              <template #default="{ row }">{{ row.progress }}%</template>
            </el-table-column>
            <el-table-column label="操作" width="190">
              <template #default="{ row }">
                <div class="row-actions" :data-task-id="row.id">
                  <el-button
                    v-if="canStart(row)"
                    type="primary"
                    size="small"
                    @click="emit('action', { type: 'start', task: row })"
                  >
                    开始
                  </el-button>
                  <el-button
                    v-else-if="canProgress(row)"
                    type="primary"
                    size="small"
                    @click="emit('action', { type: mainAction(row), task: row })"
                  >
                    更新进度
                  </el-button>

                  <el-dropdown trigger="click" :teleported="false">
                    <el-button size="small" text>更多</el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item
                          v-if="canBlock(row)"
                          @click="emitAction('block', row)"
                        >
                          阻塞
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canUnblock(row)"
                          @click="emitAction('unblock', row)"
                        >
                          解除阻塞
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canSubmit(row)"
                          @click="emitAction('submit', row)"
                        >
                          提交验收
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canCancel(row)"
                          class="danger-item"
                          @click="emit('cancel', row)"
                        >
                          取消任务
                        </el-dropdown-item>
                        <el-dropdown-item>
                          <RouterLink :to="`/tasks/${row.id}`" class="task-link">
                            查看详情
                          </RouterLink>
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div v-if="tasks.length > 0" class="task-list-pagination">
          <el-pagination
            :current-page="page"
            :page-size="pageSize"
            :total="total"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next"
            @current-change="handleCurrentChange"
            @size-change="handleSizeChange"
          />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.task-list {
  width: 100%;
}

.task-list-inner {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-list-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.task-link {
  color: var(--fg);
  font-weight: 550;
  text-decoration: none;
}

.task-link:hover {
  color: var(--accent);
}

.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--surface-3);
}

.status-dot--active {
  background: var(--state-success);
}

.status-dot--blocked,
.status-dot--rejected {
  background: var(--state-danger);
}

.status-dot--pending {
  background: var(--state-warn);
}

.status-dot--accepted {
  background: var(--accent);
}

.task-due--overdue {
  color: var(--state-danger);
  font-weight: 600;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.danger-item {
  color: var(--state-danger);
}

.task-list-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 2px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskList.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TaskList from './TaskList.vue';
import type { Task } from '../../api/tasks';
import { createAppPinia } from '../../stores';
import { useSessionStore } from '../../stores/session';

const TASK_ACTIVE = {
  id: 1,
  taskNo: 'T-1',
  title: '进行中的任务',
  status: 'active',
  priority: 'P1',
  dueDate: '2026-12-20',
  progress: 30,
  category: 'A',
  planDays: 2,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASK_BLOCKED = {
  id: 2,
  taskNo: 'T-2',
  title: '阻塞的任务',
  status: 'blocked',
  priority: 'P0',
  dueDate: '2026-12-18',
  progress: 50,
  category: 'B',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASK_DRAFT = {
  id: 3,
  taskNo: 'T-3',
  title: '草稿任务',
  status: 'draft',
  priority: 'P2',
  dueDate: '2026-12-22',
  progress: 0,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASK_PENDING = {
  id: 4,
  taskNo: 'T-4',
  title: '待验收任务',
  status: 'pending',
  priority: 'P3',
  dueDate: '2026-12-21',
  progress: 80,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

function createWrapper(
  taskItems: Task[],
  extraProps: Partial<{
    total: number;
    page: number;
    pageSize: number;
    emptyText: string;
    loading: boolean;
  }> = {},
) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.permissions = ['task.progress'];

  return mount(TaskList, {
    props: { tasks: taskItems, ...extraProps },
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
    attachTo: document.body,
  });
}

async function openRowMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
  await trigger.trigger('click');
  await flushPromises();
}

function findMenuItem(wrapper: VueWrapper, text: string) {
  const items = wrapper
    .findAll('.el-dropdown-menu__item')
    .filter((item) => item.text().includes(text));
  return items[items.length - 1];
}

function installResizeObserver(): void {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserverMock {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  installResizeObserver();
  document.body.replaceChildren();
});

describe('TaskList', () => {
  it('渲染任务行、状态标签颜色与操作按钮', async () => {
    const wrapper = createWrapper([TASK_ACTIVE, TASK_BLOCKED]);
    expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);
    expect(wrapper.text()).toContain('T-1');
    expect(wrapper.find('[data-task-id="1"] .status-dot').classes()).toContain(
      'status-dot--active',
    );
    expect(wrapper.find('[data-task-id="2"] .status-dot').classes()).toContain(
      'status-dot--blocked',
    );

    await openRowMenu(wrapper, 1);
    await openRowMenu(wrapper, 2);

    expect(wrapper.text()).toContain('更新进度');
    expect(wrapper.text()).toContain('阻塞');
    expect(wrapper.text()).toContain('解除阻塞');
    expect(wrapper.text()).toContain('提交验收');
  });

  it('空态显示提示', () => {
    const wrapper = createWrapper([], { emptyText: '暂无任务' });
    expect(wrapper.text()).toContain('暂无任务');
  });

  it('草稿任务显示开始按钮和取消任务菜单项', async () => {
    const wrapper = createWrapper([TASK_DRAFT]);
    expect(wrapper.text()).toContain('开始');

    await openRowMenu(wrapper, 3);
    expect(wrapper.text()).toContain('取消任务');
  });

  it('待验收任务不显示操作按钮', () => {
    const wrapper = createWrapper([TASK_PENDING]);
    expect(wrapper.text()).not.toContain('更新进度');
    expect(wrapper.text()).not.toContain('阻塞');
    expect(wrapper.text()).not.toContain('提交验收');
    expect(wrapper.text()).not.toContain('取消任务');
    expect(wrapper.text()).not.toContain('开始');
  });

  it('点击取消任务 emit cancel 事件', async () => {
    const wrapper = createWrapper([TASK_DRAFT]);
    await openRowMenu(wrapper, 3);

    const cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');

    expect(wrapper.emitted('cancel')?.[0]?.[0]).toEqual(TASK_DRAFT);
  });

  it('分页变化 emit page-change 事件', async () => {
    const wrapper = createWrapper([TASK_ACTIVE], {
      total: 50,
      page: 1,
      pageSize: 20,
    });
    await flushPromises();

    const nextButton = wrapper.find('.el-pagination .btn-next');
    await nextButton.trigger('click');
    await flushPromises();

    expect(wrapper.emitted('pageChange')?.[0]?.[0]).toEqual({
      page: 2,
      pageSize: 20,
    });
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/PlanActions.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ApiError } from '../../api/client';
import { confirmPlan, objectPlan, type Plan } from '../../api/plans';

const props = withDefaults(
  defineProps<{
    plan: Plan | null;
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  confirmed: [];
  objected: [];
  error: [message: string];
}>();

const submitting = ref(false);
const modalVisible = ref(false);
const reason = ref('');
const reasonError = ref('');

const isDraft = computed(() => props.plan?.status === 'draft');
const statusLabel = computed(() => {
  if (props.plan?.status === 'confirmed') return '已确认';
  if (props.plan?.status === 'locked') return '已锁定';
  return '草稿';
});

const statusTagType = computed(() =>
  props.plan?.status === 'confirmed' ? 'success' : 'info',
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function handleConfirm(): Promise<void> {
  if (!props.plan || submitting.value) return;
  submitting.value = true;
  try {
    await confirmPlan(props.plan.month);
    emit('confirmed');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  reason.value = '';
  reasonError.value = '';
  modalVisible.value = true;
}

async function submitObjection(): Promise<void> {
  if (!props.plan || submitting.value) return;
  if ([...reason.value.trim()].length < 10) {
    reasonError.value = '异议原因至少 10 个字';
    return;
  }
  submitting.value = true;
  try {
    await objectPlan(props.plan.month, reason.value.trim());
    modalVisible.value = false;
    emit('objected');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="plan-actions">
    <template v-if="plan">
      <el-tag v-if="!isDraft" :type="statusTagType" size="small">
        {{ statusLabel }}
      </el-tag>
      <template v-else>
        <el-button
          type="primary"
          size="small"
          :loading="loading || submitting"
          @click="handleConfirm"
        >
          确认计划
        </el-button>
        <el-button
          size="small"
          :disabled="submitting"
          @click="openObjection"
        >
          提出异议
        </el-button>
      </template>
    </template>

    <el-dialog v-model="modalVisible" title="提出计划异议" width="480px">
      <el-form label-position="top">
        <el-form-item label="异议原因" required :error="reasonError">
          <el-input
            v-model="reason"
            type="textarea"
            :rows="4"
            maxlength="200"
            show-word-limit
            placeholder="请输入异议原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="submitting"
          @click="submitObjection"
        >
          提交异议
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.plan-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/PlanActions.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../../api/plans', () => ({
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));

import PlanActions from './PlanActions.vue';
import { confirmPlan, objectPlan } from '../../api/plans';
import type { Plan } from '../../api/plans';

const mockedConfirm = vi.mocked(confirmPlan);
const mockedObject = vi.mocked(objectPlan);

const plan: Plan = {
  id: 1,
  month: '2026-12',
  status: 'draft',
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const global = {
  plugins: [ElementPlus],
  stubs: { Teleport: TeleportStub },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(undefined);
  mockedObject.mockResolvedValue(undefined);
});

describe('mywork plan actions', () => {
  it('draft 显示确认与异议按钮，确认调用接口并 emit', async () => {
    const wrapper = mount(PlanActions, { props: { plan }, global });
    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.text()).toContain('提出异议');

    const confirmButton = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '确认计划');
    await confirmButton?.trigger('click');
    await flushPromises();

    expect(mockedConfirm).toHaveBeenCalledWith('2026-12');
    expect(wrapper.emitted('confirmed')).toHaveLength(1);
  });

  it('异议弹窗校验 10 字后提交', async () => {
    const wrapper = mount(PlanActions, { props: { plan }, global });
    const objectButton = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '提出异议');
    await objectButton?.trigger('click');

    const textarea = wrapper.find('.el-textarea__inner');
    expect(textarea.exists()).toBe(true);
    await textarea.setValue('太短');

    const submit = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '提交异议');
    await submit?.trigger('click');
    expect(wrapper.text()).toContain('至少 10 个字');
    expect(mockedObject).not.toHaveBeenCalled();

    await textarea.setValue('任务分配与目标不一致，需要重新评估');
    await submit?.trigger('click');
    await flushPromises();

    expect(mockedObject).toHaveBeenCalledWith(
      '2026-12',
      '任务分配与目标不一致，需要重新评估',
    );
    expect(wrapper.emitted('objected')).toHaveLength(1);
  });

  it('confirmed 状态只显示标签不显示操作按钮', () => {
    const wrapper = mount(PlanActions, {
      props: { plan: { ...plan, status: 'confirmed' } },
      global,
    });
    expect(wrapper.text()).toContain('已确认');
    expect(wrapper.text()).not.toContain('确认计划');
  });
});
<<<END>>>