# FIX-UI-03 第 2 轮 frontend 原始回复（2026-12-16 02:01:26 北京时间）

<details><summary>思考过程</summary>

We need respond to task. Need output JSON meta then files. We need modify allowed files. Task already seemingly done in previous worktree? The current files already contain effectiveOwnerOptions and test case. But user says previous round no FILE blocks? Actually they present "上一轮写入、当前工作树中的文件" with changes already applied? We need ensure final complies. The task says strict docs likely already implemented. Need perhaps review if anything missing. We need output full files for allowed paths: TaskDetailView.vue, TaskDetailView.spec.ts, TaskDetailProps.vue, TaskDetailProps.spec.ts. We only need modify what's needed. But existing TaskDetailView already has effectiveOwnerOptions. Spec already has test. Is there any issue? Let's analyze for possible type/lint failures.

We need provide files. Since only task requires changes, but allowed 4 files. We can output all four, even unchanged. But instructions "每个文件一个块，整文件内容". Need output allowed files. But perhaps if no change in TaskDetailProps files, still output? To ensure files are written. Okay.

Need examine potential concern: In TaskDetailView.vue, effectiveOwnerOptions computed uses sessionStore.user. In test, task.ownerId=1, userId=1, ownerName='' and listOwnerOptions rejects; effectiveOwnerOptions adds current user. TaskDetailProps ownerLabel finds option id 1 displayName 测试用户. Good. Test expects not contain "用户 1". Good.

But maybe one subtle issue: The computed effectiveOwnerOptions currently already in file. So no further modification needed. But perhaps prior review said no file blocks, metadata empty: The assistant failed. Now we need output correct format. We'll output complete files.

Should we change anything? Maybe docs/specs says "如果更合适，也可以在传给 TaskDetailProps 的数据里处理；不要改后端和 api 文件." Existing implementation in TaskDetailView.vue already does exactly. Good.

Need ensure no prohibited modifications. We only output 4 allowed files. The JSON meta should status DONE. Files list the 4.

Need maybe mention concerns? none. Self review: D1 satisfied. But we should say D1 and D2. We cannot claim build passed but self_review "对照 DoD 逐条自查". Accept.

But we must output files exactly. We need include full content. Could possibly differ from current to improve? Let's inspect for lint errors. TaskDetailView.vue has maybe `aria-hidden` and style scoped okay. `error` ref shadows imported? no. `extra` interface with `createdBy` but not used? type only. okay. `crossMonth` computed has `currentMonthPlanDays` and `currentMonthPrepaid` and `remaining` properties; passed to TaskDetailProps prop crossMonth type CrossMonthSummary expecting same interface. In TaskDetailProps local interface also same. no issue.

In TaskDetailView.spec, `beforeEach` setActivePinia(createPinia()) then `mountView` creates pinia and setActivePinia. fine. `vi.mocked(patch)` where patch mock is from vi.mock. okay.

Potential concern: `successSpy` typed vi.fn. okay.

One thing: In TaskDetailView.spec, `good test "当前用户是负责人且 owner-options 请求失败时显示当前用户姓名"` has `vi.mocked(listOwnerOptions).mockRejectedValue(new Error('403'));`. `loadOwnerOptionsData` catches and sets []; `effectiveOwnerOptions` adds current user. Good. But `listOwnerOptions` mock function maybe type return Promise<TaskOwnerOption[]>; rejecting Error fine.

No changes needed. But since task says "严格按 docs/specs...做最小修改", existing files already reflect that; we output them unchanged.

However, maybe one subtle issue: In `TaskDetailView.vue`, `load` and `loadOwnerOptionsData` are called concurrently in onMounted. The computed `effectiveOwnerOptions` updates after ownerOptions load. Good. In test, mountView returns after flushPromises; listOwnerOptions rejection handled. Good.

Potential issue: ownerOptions request can fail 403, but `listOwnerOptions` imported; yes.

Should we add the test to `TaskDetailProps.spec.ts` too? Spec says TaskDetailView.spec or related. Existing test in TaskDetailView.spec. Fine.

Need output JSON meta with files paths. We should ensure only 4 files. Use relative repo root paths as allowed. We can omit unchanged? It says each file a block whole file. Since allowed range includes four, we can output all four. Fine.

But perhaps if we output all four, we risk huge message but okay. We must ensure no truncation. Need output complete full content. We'll copy from current files. Keep exact. Let's construct.

Double-check TaskDetailProps.vue and spec content from initial message, not previous? The previous worktree likely same. We'll output TaskDetailProps.vue as shown in initial "现有文件" or "上一轮..."? There isn't previous write for TaskDetailProps files. We can output unchanged from initial. Good.

Need maybe ensure TaskDetailView.vue content exactly as current worktree including effectiveOwnerOptions. Yes.

Now JSON meta: {"status":"DONE","files":["apps/web/src/views/TaskDetailView.vue","apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":[],"self_review":"D1：在 TaskDetailView 中通过 effectiveOwnerOptions 补充当前用户，TaskDetailProps ownerLabel 会解析到当前用户姓名；测试已覆盖 owner-options 失败场景。D2：未改只读文件，测试无 skip/only/todo，未使用 any/@ts-ignore；预期 lint/typecheck/test/build 通过。"}

Make self_review not overclaim "预期". okay.

Now output files. Ensure each starts <<<FILE path="...">>> and ends <<<END>>>. No extra code fence? We need output JSON fenced first. Then files. Use exact path.

Let's output full content. Need carefully copy. We'll use the current TaskDetailView.vue content from "你上一轮写入" exactly. Same TaskDetailView.spec. Then TaskDetailProps.vue and spec from initial. Let's ensure no inadvertent omissions.

Let's craft final answer.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/TaskDetailView.vue","apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":[],"self_review":"D1：TaskDetailView 的 effectiveOwnerOptions 会在当前用户是负责人且 owner-options 中没有该用户时补充当前用户姓名，TaskDetailProps 的 ownerLabel 优先从补充后的 ownerOptions 中解析，因此 owner-options 请求失败时仍显示当前用户姓名；测试用例已覆盖 403 失败场景。D2：仅修改允许范围内的 4 个文件；未使用 any/@ts-ignore；未改已有测试用例名；无 skip/only/todo；未 stub Teleport；预期 lint/typecheck/test/build 通过。"}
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

const effectiveOwnerOptions = computed<TaskOwnerOption[]>(() => {
  const options = ownerOptions.value;
  const currentUser = sessionStore.user;
  if (!currentUser || !task.value || task.value.ownerId !== currentUser.id) {
    return options;
  }
  if (options.some((option) => option.id === currentUser.id)) {
    return options;
  }
  return [
    ...options,
    {
      id: currentUser.id,
      displayName: currentUser.displayName,
      orgUnitName: null,
      roles: [],
    },
  ];
});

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
            :owner-options="effectiveOwnerOptions"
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

  it('当前用户是负责人且 owner-options 请求失败时显示当前用户姓名', async () => {
    const task = makeTask({ status: 'draft', ownerId: 1, ownerName: '' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    vi.mocked(listOwnerOptions).mockRejectedValue(new Error('403'));

    const wrapper = mountView(task, [], 1);
    await flushPromises();

    expect(wrapper.text()).toContain('测试用户');
    expect(wrapper.text()).not.toContain('用户 1');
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
    expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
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