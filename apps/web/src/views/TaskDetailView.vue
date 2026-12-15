<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseModal from '../components/base/BaseModal.vue';
import BaseButton from '../components/base/BaseButton.vue';
import { type CrossMonthSummary } from '../components/tasks/TaskHeader.vue';
import StatusActions from '../components/tasks/StatusActions.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError, get, patch } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  listOwnerOptions,
  transitionTask,
  updateProgress as updateProgressApi,
  type TaskDetail,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const actionError = ref('');
const submitting = ref(false);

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
  return current != null && currentUserId.value != null && current.ownerId === currentUserId.value;
});
const hasEvidencePermission = computed(() =>
  sessionStore.hasPermission('task.evidence'),
);

/** 证据提交区：只有进行中或阻塞且为负责人时显示表单与列表。 */
const showEvidencePanel = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['active', 'blocked'].includes(current.status)
  );
});

/** 提交后等其他状态：仅显示证据版本列表，不显示提交表单。 */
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


// ===== 属性栏与行内编辑（草稿 / 未开始可编辑）=====
interface TaskExtra {
  workTypeName: string;
  createdBy: number | null;
}
const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
const ownerNames = ref<Record<number, string>>({});

async function loadExtra(): Promise<void> {
  try {
    const row = await get<{ work_type_snapshot?: { name?: string } | null; created_by?: number | null }>(
      `/tasks/${encodeURIComponent(String(route.params.id ?? ''))}`,
    );
    extra.value = {
      workTypeName: row.work_type_snapshot?.name ?? '',
      createdBy: row.created_by ?? null,
    };
  } catch {
    // 附加信息取不到时不影响详情展示
  }
}

async function loadOwnerNames(): Promise<void> {
  try {
    const options = await listOwnerOptions();
    const map: Record<number, string> = {};
    for (const option of options) map[option.id] = option.displayName;
    ownerNames.value = map;
  } catch {
    // 无权限时退回任务自带的负责人姓名
  }
}

const ownerLabel = computed(() => {
  const current = task.value;
  if (!current) return '—';
  return ownerNames.value[current.ownerId] || current.ownerName || `用户 ${current.ownerId}`;
});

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

const CATEGORY_TEXT: Record<string, string> = { A: 'A 类', B: 'B 类', C: 'C 类', D: 'D 类' };

const canEditTask = computed(() => {
  const current = task.value;
  if (!current || !['draft', 'todo'].includes(current.status)) return false;
  return sessionStore.hasPermission('task.create');
});
// 开发周期字段只有草稿可以改，生效后需走周期变更
const canEditCycle = computed(() => canEditTask.value && task.value?.status === 'draft');

type EditField = 'title' | 'priority' | 'startDate' | 'dueDate' | 'planDays';
const editingField = ref<EditField | null>(null);
const editValue = ref<string>('');
const editError = ref('');
const editSaving = ref(false);

function startEdit(field: EditField): void {
  const current = task.value;
  if (!current) return;
  if (field === 'startDate' || field === 'dueDate' || field === 'planDays') {
    if (!canEditCycle.value) return;
  } else if (!canEditTask.value) {
    return;
  }
  editError.value = '';
  editingField.value = field;
  const raw = current[field];
  editValue.value = raw == null ? '' : String(raw);
}

function cancelEdit(): void {
  editingField.value = null;
  editError.value = '';
}

async function saveEdit(): Promise<void> {
  const current = task.value;
  const field = editingField.value;
  if (!current || !field || editSaving.value) return;
  const value = String(editValue.value).trim();
  const body: Record<string, unknown> = {};
  if (field === 'title') {
    if (!value) {
      editError.value = '标题不能为空';
      return;
    }
    body.title = value;
  } else if (field === 'priority') {
    body.priority = value;
  } else if (field === 'planDays') {
    const days = Number(value);
    if (!Number.isFinite(days) || days <= 0) {
      editError.value = '计划人天需大于 0';
      return;
    }
    body.plan_days = days;
  } else {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body[field === 'startDate' ? 'start_date' : 'due_date'] = value;
  }
  editSaving.value = true;
  editError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(current.id))}`, { body });
    editingField.value = null;
    await load();
    await loadExtra();
  } catch (cause) {
    editError.value = messageOf(cause, '保存失败，请稍后重试');
  } finally {
    editSaving.value = false;
  }
}

// ===== 弹窗：取消 / 更新进度 / 阻塞（替代浏览器自带输入框）=====
const cancelModalVisible = ref(false);
const cancelReason = ref('');
const cancelError = ref('');
const cancelSubmitting = ref(false);
const cancelNeedsReason = computed(
  () => !['draft', 'todo'].includes(task.value?.status ?? ''),
);

function openCancelModal(): void {
  cancelReason.value = '';
  cancelError.value = '';
  cancelModalVisible.value = true;
}

async function confirmCancel(): Promise<void> {
  const current = task.value;
  if (!current || cancelSubmitting.value) return;
  // 后端要求取消必须带原因；草稿 / 未开始不让用户填写，自动写入说明
  // 取消原因选填；后端要求取消必须带原因，未填时自动写入说明
  const reason =
    cancelReason.value.trim() ||
    (cancelNeedsReason.value ? '任务取消（未填写原因）' : '草稿或未开始任务取消');
  cancelSubmitting.value = true;
  cancelError.value = '';
  try {
    await transitionTask(String(current.id), 'cancelled', reason);
    cancelModalVisible.value = false;
    await load();
  } catch (cause) {
    cancelError.value = messageOf(cause, '取消失败，请稍后重试');
  } finally {
    cancelSubmitting.value = false;
  }
}

const progressModalVisible = ref(false);
const progressValue = ref('0');
const progressError = ref('');

function openProgressModal(): void {
  progressValue.value = String(task.value?.progress ?? 0);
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
  await runAction(() => updateProgressApi(String(task.value?.id), progress));
}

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
  await runAction(() =>
    blockTaskApi(String(task.value?.id), blockReason.value.trim(), blockFollowUp.value),
  );
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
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

async function runAction(action: () => Promise<unknown>): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  actionError.value = '';
  try {
    await action();
  } catch (cause) {
    actionError.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
  await load();
}

function onStartTask(): void {
  const current = task.value;
  if (!current) return;
  void runAction(async () => {
    if (current.status === 'draft') {
      await transitionTask(String(current.id), 'todo');
      await transitionTask(String(current.id), 'active');
    } else if (current.status === 'todo') {
      await transitionTask(String(current.id), 'active');
    }
  });
}

function onUpdateProgress(): void {
  openProgressModal();
}

function onBlockTask(): void {
  openBlockModal();
}

function onCancelTask(): void {
  openCancelModal();
}

async function onEvidenceSubmitted(): Promise<void> {
  actionError.value = '';
  await load();
}

onMounted(() => {
  void load().then(() => loadExtra());
  void loadOwnerNames();
});
</script>

<template>
  <section class="task-detail">
    <nav class="task-detail-breadcrumb">
      <RouterLink to="/dashboard">工作台</RouterLink>
      <span>/</span>
      <RouterLink to="/my-work">我的计划与任务</RouterLink>
      <span>/</span>
      <span>任务详情</span>
    </nav>

    <BaseLoading v-if="loading" size="lg" text="任务加载中..." />
    <BaseEmpty v-else-if="notFound" description="任务不存在" />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />

    <template v-else-if="task">
      <div class="td-topbar">
        <div class="td-topbar-id">
          <span class="td-dot" :data-status="task.status" aria-hidden="true"></span>
          <span class="td-no">{{ task.taskNo }}</span>
          <span class="td-status-pill" data-test="task-status" :data-status="task.status">{{ statusText(task.status) }}</span>
        </div>
        <div class="td-topbar-actions">
          <StatusActions
            :status="task.status"
            :progress="task.progress"
            @start="onStartTask"
            @progress="onUpdateProgress"
            @block="onBlockTask"
            @cancel="onCancelTask"
          />
        </div>
      </div>

      <p v-if="actionError" class="task-detail-error" role="alert">{{ actionError }}</p>

      <div class="td-layout">
        <div class="td-main">
          <div v-if="editingField === 'title'" class="td-title-edit">
            <input
              v-model="editValue"
              class="td-input td-title-input"
              maxlength="200"
              aria-label="任务标题"
              @keydown.enter.prevent="saveEdit"
              @keydown.esc="cancelEdit"
            />
            <BaseButton type="button" size="sm" variant="primary" :loading="editSaving" @click="saveEdit">保存标题</BaseButton>
            <BaseButton type="button" size="sm" variant="secondary" @click="cancelEdit">取消</BaseButton>
          </div>
          <h1
            v-else
            class="td-title"
            :class="{ 'td-editable': canEditTask }"
            :title="canEditTask ? '点击修改标题' : undefined"
            @click="startEdit('title')"
          >{{ task.title }}</h1>
          <p v-if="editError && editingField === 'title'" class="task-detail-error" role="alert">{{ editError }}</p>

          <section v-if="task.blockedReason" class="task-detail-card">
            <h2>阻塞信息</h2>
            <p>{{ task.blockedReason }}</p>
            <p v-if="task.blockedFollowUpDate" class="task-detail-muted">跟进日期：{{ task.blockedFollowUpDate }}</p>
          </section>

          <section v-if="task.dod && task.dod.length > 0" class="task-detail-card">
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
            <BaseEmpty v-if="evidence.length === 0" description="暂未提交证据" />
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
          <h2 class="td-side-title">属性</h2>
          <p v-if="canEditTask" class="td-side-hint">
            {{ canEditCycle ? '草稿任务：点击属性即可修改' : '未开始任务：可修改标题和优先级' }}
          </p>

          <div class="td-prop">
            <span class="td-prop-label">状态</span>
            <span class="td-prop-value"><span class="td-dot" :data-status="task.status" aria-hidden="true"></span>{{ statusText(task.status) }}</span>
          </div>

          <div class="td-prop">
            <span class="td-prop-label">负责人</span>
            <span class="td-prop-value">{{ ownerLabel }}</span>
          </div>

          <div class="td-prop">
            <span class="td-prop-label">优先级</span>
            <span v-if="editingField === 'priority'" class="td-prop-edit">
              <select v-model="editValue" class="td-input" aria-label="优先级" @change="saveEdit">
                <option value="P0">P0</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
                <option value="P3">P3</option>
              </select>
            </span>
            <button v-else type="button" class="td-prop-value td-prop-btn" :class="{ 'td-editable': canEditTask }" :disabled="!canEditTask" @click="startEdit('priority')">
              <span class="td-priority" :data-priority="task.priority">{{ task.priority }}</span>
            </button>
          </div>

          <div class="td-prop">
            <span class="td-prop-label">起始日期</span>
            <span v-if="editingField === 'startDate'" class="td-prop-edit">
              <input v-model="editValue" type="date" class="td-input" aria-label="开始日期" @change="saveEdit" />
            </span>
            <button v-else type="button" class="td-prop-value td-prop-btn" :class="{ 'td-editable': canEditCycle }" :disabled="!canEditCycle" @click="startEdit('startDate')">{{ task.startDate || '—' }}</button>
          </div>

          <div class="td-prop">
            <span class="td-prop-label">截止日期</span>
            <span v-if="editingField === 'dueDate'" class="td-prop-edit">
              <input v-model="editValue" type="date" class="td-input" aria-label="截止日期" @change="saveEdit" />
            </span>
            <button v-else type="button" class="td-prop-value td-prop-btn" :class="{ 'td-editable': canEditCycle }" :disabled="!canEditCycle" @click="startEdit('dueDate')">{{ task.dueDate || '—' }}</button>
          </div>

          <div class="td-prop">
            <span class="td-prop-label">计划人天</span>
            <span v-if="editingField === 'planDays'" class="td-prop-edit">
              <input v-model="editValue" type="number" step="0.5" min="0.5" class="td-input" aria-label="计划人天" @keydown.enter.prevent="saveEdit" @change="saveEdit" />
            </span>
            <button v-else type="button" class="td-prop-value td-prop-btn" :class="{ 'td-editable': canEditCycle }" :disabled="!canEditCycle" @click="startEdit('planDays')">{{ Number(task.planDays) }} 人天</button>
          </div>

          <div class="td-prop">
            <span class="td-prop-label">类别</span>
            <span class="td-prop-value">{{ CATEGORY_TEXT[task.category] ?? task.category }}</span>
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
              <span class="td-progress-track"><span class="td-progress-bar" :style="{ width: Math.min(100, Math.max(0, task.progress)) + '%' }"></span></span>
              {{ task.progress }}%
            </span>
          </div>

          <div v-if="crossMonth" class="td-prop">
            <span class="td-prop-label">跨月</span>
            <span class="td-prop-value">预支 {{ crossMonth.prepaid }} 分</span>
          </div>

          <p v-if="editError && editingField !== 'title'" class="task-detail-error" role="alert">{{ editError }}</p>
          <button v-if="editingField && editingField !== 'title'" type="button" class="td-cancel-edit" @click="cancelEdit">取消修改</button>
        </aside>
      </div>

      <button type="button" class="task-detail-back" @click="router.back()">返回</button>

    </template>

    <BaseModal v-model:visible="cancelModalVisible" title="取消任务" :footer="false">
      <div class="td-modal">
        <p class="td-modal-text">
          确定取消任务「{{ task?.title }}」吗？取消后任务不再执行，此操作不可撤销。
        </p>
        <label v-if="cancelNeedsReason" class="td-modal-field">
          <span>取消原因（选填）</span>
          <textarea v-model="cancelReason" class="td-input" rows="3" placeholder="可填写取消原因"></textarea>
        </label>
        <p v-if="cancelError" class="task-detail-error" role="alert">{{ cancelError }}</p>
        <div class="td-modal-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="cancelModalVisible = false">返回</BaseButton>
          <BaseButton type="button" variant="danger" size="sm" :loading="cancelSubmitting" @click="confirmCancel">取消任务</BaseButton>
        </div>
      </div>
    </BaseModal>

    <BaseModal v-model:visible="progressModalVisible" title="更新进度" :footer="false">
      <div class="td-modal">
        <label class="td-modal-field">
          <span>当前进度（0-100）</span>
          <input v-model="progressValue" type="number" min="0" max="100" class="td-input" />
        </label>
        <p v-if="progressError" class="task-detail-error" role="alert">{{ progressError }}</p>
        <div class="td-modal-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="progressModalVisible = false">取消</BaseButton>
          <BaseButton type="button" variant="primary" size="sm" @click="confirmProgress">保存进度</BaseButton>
        </div>
      </div>
    </BaseModal>

    <BaseModal v-model:visible="blockModalVisible" title="阻塞任务" :footer="false">
      <div class="td-modal">
        <label class="td-modal-field">
          <span>阻塞原因</span>
          <textarea v-model="blockReason" class="td-input" rows="3" placeholder="请填写阻塞原因"></textarea>
        </label>
        <label class="td-modal-field">
          <span>跟进日期</span>
          <input v-model="blockFollowUp" type="date" class="td-input" />
        </label>
        <p v-if="blockError" class="task-detail-error" role="alert">{{ blockError }}</p>
        <div class="td-modal-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="blockModalVisible = false">取消</BaseButton>
          <BaseButton type="button" variant="primary" size="sm" @click="confirmBlock">确认阻塞</BaseButton>
        </div>
      </div>
    </BaseModal>
  </section>
</template>

<style scoped>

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
  color: var(--text);
}
.td-status-pill {
  padding: 1px 8px;
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: 11px;
}
.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}
.td-dot[data-status="active"] { border-color: #f59e0b; background: #f59e0b; }
.td-dot[data-status="todo"] { border-color: #6366f1; }
.td-dot[data-status="blocked"] { border-color: #ef4444; background: #ef4444; }
.td-dot[data-status="pending"] { border-color: #8b5cf6; background: #8b5cf6; }
.td-dot[data-status="accepted"] { border-color: #22c55e; background: #22c55e; }
.td-dot[data-status="rejected"] { border-color: #ef4444; }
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
.td-title-input {
  flex: 1;
  font-size: 16px;
}
.td-side {
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}
.td-side-title {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 4px;
}
.td-side-hint {
  font-size: 11px;
  color: var(--muted);
  margin-bottom: 4px;
}
.td-prop {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  min-height: 32px;
  border-bottom: 1px solid var(--border-soft);
  font-size: 12px;
}
.td-prop:last-of-type {
  border-bottom: none;
}
.td-prop-label {
  color: var(--muted);
}
.td-prop-value {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  padding: 3px 6px;
  border-radius: var(--r-sm);
  color: var(--text);
  text-align: left;
}
.td-prop-btn {
  border: none;
  background: transparent;
  font: inherit;
  width: 100%;
}
.td-prop-btn:disabled {
  cursor: default;
}
.td-priority {
  font-weight: 600;
}
.td-priority[data-priority="P0"],
.td-priority[data-priority="P1"] {
  color: var(--state-danger);
}
.td-input {
  width: 100%;
  min-height: 28px;
  padding: 3px 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  font-size: 12px;
}
.td-input:focus {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.td-progress {
  gap: 6px;
}
.td-progress-track {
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
.td-cancel-edit {
  margin-top: 6px;
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
}
.td-modal {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.td-modal-text {
  font-size: 13px;
  line-height: 1.6;
}
.td-modal-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--muted);
}
.td-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
@media (max-width: 960px) {
  .td-layout {
    grid-template-columns: 1fr;
  }
}
.task-detail {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.task-detail-breadcrumb {
  display: flex;
  gap: 5px;
  font-size: 10.5px;
  color: var(--muted);
}

.task-detail-breadcrumb a {
  color: var(--muted);
}

.task-detail-breadcrumb a:hover {
  color: var(--accent);
}

.task-detail-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.task-detail-card {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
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

.task-detail-back {
  align-self: flex-start;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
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
</style>
