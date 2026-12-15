<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttTask } from 'frappe-gantt';
import '../../../node_modules/frappe-gantt/dist/frappe-gantt.css';
import { ApiError } from '../../api/client';
import {
  clearTaskPredecessor,
  getProjectGantt,
  setTaskPredecessor,
  type ProjectGanttTask,
} from '../../api/projects';
import { getTaskDetail, updateTaskDates } from '../../api/tasks';
import {
  createCycleChangeRequest,
  directAdjustCycle,
} from '../../api/cycle-change';
import { usePermission } from '../../composables/usePermission';
import {
  canDirectPatchDates,
  escapeHtml,
  formatGanttDate,
  ganttEndToDueDate,
  isGanttTaskLocked,
  toGanttTasks,
  type GanttTask,
  type UnscheduledTask,
} from './gantt-mapping';
import GanttAdjustDialog from './GanttAdjustDialog.vue';
import GanttPredecessorDialog from './GanttPredecessorDialog.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

interface AdjustTask {
  id: number;
  title: string;
  startDate: string;
  dueDate: string;
}

const props = defineProps<{
  projectId: string | number;
  canManage: boolean;
  status: string;
  today: string;
}>();

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const router = useRouter();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const project = ref<{
  id: number;
  code: string;
  name: string;
  status: string;
} | null>(null);
const rawTasks = ref<ProjectGanttTask[]>([]);
const ganttTasks = ref<GanttTask[]>([]);
const unscheduled = ref<UnscheduledTask[]>([]);
const viewMode = ref<'Day' | 'Week' | 'Month'>('Day');
const ganttEl = ref<HTMLElement | null>(null);
let ganttInstance: Gantt | null = null;

const processingTaskIds = new Set<string>();

const adjustDialogVisible = ref(false);
const adjustMode = ref<'adjust' | 'request'>('request');
const adjustTask = ref<AdjustTask | null>(null);
const adjustNewStartDate = ref('');
const adjustNewDueDate = ref('');
const adjustSubmitting = ref(false);

const predecessorDialogVisible = ref(false);
const predecessorTask = ref<ProjectGanttTask | null>(null);
const predecessorSubmitting = ref(false);

const canDrag = computed(() => props.canManage && props.status === 'active');
const ganttReadonly = computed(() => !canDrag.value);
const canManagePredecessor = computed(
  () => props.canManage && props.status === 'active',
);
const statusLabel = computed(
  () => PROJECT_STATUS_META[props.status]?.label ?? props.status,
);
const statusTagType = computed<ElTagType>(
  () => PROJECT_STATUS_META[props.status]?.type ?? 'info',
);

function todayString(): string {
  return props.today;
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function isProjectGanttTask(value: unknown): value is ProjectGanttTask {
  if (typeof value !== 'object' || value === null) return false;
  const record: Record<string, unknown> = value as Record<string, unknown>;
  return (
    typeof record.id === 'number' &&
    typeof record.task_no === 'string' &&
    typeof record.title === 'string' &&
    typeof record.owner_id === 'number' &&
    typeof record.owner_name === 'string' &&
    typeof record.status === 'string' &&
    typeof record.progress === 'number' &&
    typeof record.start_date === 'string' &&
    typeof record.due_date === 'string' &&
    (typeof record.predecessor_task_id === 'number' ||
      record.predecessor_task_id === null) &&
    typeof record.predecessor_lag_days === 'number'
  );
}

function destroyGantt(): void {
  // frappe-gantt 1.4.0 未提供公开 destroy 方法；清空容器以释放其子节点及监听器。
  ganttInstance = null;
  if (ganttEl.value) {
    ganttEl.value.replaceChildren();
  }
}

function renderGantt(): void {
  destroyGantt();
  if (ganttTasks.value.length === 0 || !ganttEl.value) return;

  ganttInstance = new Gantt(ganttEl.value, ganttTasks.value, {
    view_mode: viewMode.value,
    readonly: ganttReadonly.value,
    language: 'zh',
    on_click: (task) => {
      void router.push(`/tasks/${task.id}`);
    },
    on_date_change: (task, start, end) =>
      handleDateChange(task, start, end),
    custom_popup_html: (task) => {
      // 所有来自接口的文本先转义，避免 XSS。
      const row = rawTasks.value.find((item) => String(item.id) === task.id);
      const rawLag = row?.predecessor_lag_days ?? 0;
      const lag = Number(rawLag);
      const safeLag =
        Number.isFinite(lag) && lag > 0 ? Math.trunc(lag) : 0;
      const lagText =
        safeLag > 0
          ? `<p>前置延期 ${escapeHtml(String(safeLag))} 天</p>`
          : '';
      return `<div>${escapeHtml(task.name)}</div>${lagText}`;
    },
  });
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  rawTasks.value = [];
  ganttTasks.value = [];
  unscheduled.value = [];
  project.value = null;
  destroyGantt();

  try {
    const response = await getProjectGantt(props.projectId);
    project.value = response.project;
    rawTasks.value = response.tasks;
    const result = toGanttTasks(response.tasks, todayString());
    ganttTasks.value = result.tasks.map((task) => {
      const row = rawTasks.value.find((item) => String(item.id) === task.id);
      if (row && isGanttTaskLocked(row.status)) {
        return {
          ...task,
          custom_class: `${task.custom_class} gantt-locked`.trim(),
        };
      }
      return task;
    });
    unscheduled.value = result.unscheduled;
    loading.value = false;
    await nextTick();
    renderGantt();
  } catch (cause) {
    error.value = messageOf(cause, '加载甘特图失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function handleViewModeChange(
  mode: string | number | boolean | undefined,
): void {
  if (mode !== 'Day' && mode !== 'Week' && mode !== 'Month') return;
  viewMode.value = mode;
  if (ganttInstance) {
    ganttInstance.change_view_mode(mode);
  }
}

function resetAdjustDialog(): void {
  const taskId = adjustTask.value ? String(adjustTask.value.id) : null;
  if (taskId) {
    processingTaskIds.delete(taskId);
  }
  adjustDialogVisible.value = false;
  adjustTask.value = null;
  adjustNewStartDate.value = '';
  adjustNewDueDate.value = '';
  adjustMode.value = 'request';
}

async function handleAdjustCancel(): Promise<void> {
  resetAdjustDialog();
  await load();
}

async function handleAdjustConfirm(payload: { reason: string }): Promise<void> {
  const current = adjustTask.value;
  if (!current || adjustSubmitting.value) return;

  adjustSubmitting.value = true;
  const taskId = String(current.id);
  try {
    const detail = await getTaskDetail(taskId);
    const newPlanDays = detail.planDays;

    if (adjustMode.value === 'adjust') {
      await directAdjustCycle(taskId, {
        reason: payload.reason,
        newStartDate: adjustNewStartDate.value,
        newDueDate: adjustNewDueDate.value,
        newPlanDays,
      });
      ElMessage.success('周期已调整');
    } else {
      await createCycleChangeRequest(taskId, {
        reason: payload.reason,
        newStartDate: adjustNewStartDate.value,
        newDueDate: adjustNewDueDate.value,
        newPlanDays,
      });
      ElMessage.success('已提交周期变更申请，审批通过后生效');
    }
  } catch (cause) {
    ElMessage.error(messageOf(cause, '周期调整失败，请稍后重试'));
  } finally {
    adjustSubmitting.value = false;
    resetAdjustDialog();
    await load();
  }
}

async function handleDateChange(
  task: FrappeGanttTask,
  start: Date,
  end: Date,
): Promise<void> {
  const row = rawTasks.value.find((item) => String(item.id) === task.id);
  if (!row) {
    await load();
    return;
  }

  // 同一任务处理中忽略新拖拽并回滚。
  if (processingTaskIds.has(task.id)) {
    await load();
    return;
  }

  if (!canDrag.value || isGanttTaskLocked(row.status)) {
    await load();
    return;
  }

  const newStartDate = formatGanttDate(start);
  const newDueDate = ganttEndToDueDate(end);

  if (newStartDate === row.start_date && newDueDate === row.due_date) {
    return;
  }

  processingTaskIds.add(task.id);

  try {
    if (canDirectPatchDates(row.status)) {
      await updateTaskDates(String(row.id), {
        startDate: newStartDate,
        dueDate: newDueDate,
      });
      ElMessage.success('周期已更新');
      await load();
      return;
    }

    adjustMode.value = hasPermission('cycle.adjust') ? 'adjust' : 'request';
    adjustTask.value = {
      id: row.id,
      title: row.title,
      startDate: row.start_date,
      dueDate: row.due_date,
    };
    adjustNewStartDate.value = newStartDate;
    adjustNewDueDate.value = newDueDate;
    adjustDialogVisible.value = true;
  } catch (cause) {
    ElMessage.error(messageOf(cause, '更新周期失败，请稍后重试'));
    await load();
  } finally {
    if (!adjustDialogVisible.value) {
      processingTaskIds.delete(task.id);
    }
  }
}

function predecessorLabel(row: unknown): string {
  if (!isProjectGanttTask(row)) return '—';
  if (row.predecessor_task_id === null) return '—';
  const predecessor = rawTasks.value.find(
    (item) => item.id === row.predecessor_task_id,
  );
  return predecessor
    ? `${predecessor.task_no} ${predecessor.title}`
    : `任务 #${row.predecessor_task_id}`;
}

function openPredecessorDialog(row: unknown): void {
  if (!isProjectGanttTask(row)) return;
  predecessorTask.value = row;
  predecessorDialogVisible.value = true;
}

async function handlePredecessorSaved(payload: {
  predecessorTaskId: number;
  lagDays: number;
}): Promise<void> {
  const current = predecessorTask.value;
  if (!current || predecessorSubmitting.value) return;

  predecessorSubmitting.value = true;
  try {
    await setTaskPredecessor(
      String(props.projectId),
      String(current.id),
      payload.predecessorTaskId,
      payload.lagDays,
    );
    ElMessage.success('前置已设置');
    predecessorDialogVisible.value = false;
    predecessorTask.value = null;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '设置前置失败，请稍后重试'));
  } finally {
    predecessorSubmitting.value = false;
  }
}

async function handlePredecessorCleared(): Promise<void> {
  const current = predecessorTask.value;
  if (!current || predecessorSubmitting.value) return;

  predecessorSubmitting.value = true;
  try {
    await clearTaskPredecessor(String(props.projectId), String(current.id));
    ElMessage.success('前置已清除');
    predecessorDialogVisible.value = false;
    predecessorTask.value = null;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '清除前置失败，请稍后重试'));
  } finally {
    predecessorSubmitting.value = false;
  }
}

onMounted(() => {
  void load();
});

onBeforeUnmount(() => {
  destroyGantt();
});
</script>

<template>
  <section class="project-gantt">
    <header class="project-gantt-head">
      <div>
        <h1>{{ project?.name ?? '项目甘特图' }}</h1>
        <p class="project-gantt-subtitle">
          {{ project?.code ?? '' }} · {{ statusLabel }}
        </p>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <template #default>
        <el-button size="small" type="primary" @click="load">重试</el-button>
      </template>
    </el-alert>

    <template v-else>
      <div v-if="ganttTasks.length === 0" class="project-gantt-empty">
        <el-empty description="暂无可排期的任务" />
      </div>

      <template v-else>
        <div class="project-gantt-grid">
          <div class="project-gantt-main">
            <div class="project-gantt-toolbar">
              <el-radio-group
                v-model="viewMode"
                size="small"
                @change="handleViewModeChange"
              >
                <el-radio-button value="Day">日</el-radio-button>
                <el-radio-button value="Week">周</el-radio-button>
                <el-radio-button value="Month">月</el-radio-button>
              </el-radio-group>
            </div>

            <div ref="ganttEl" class="project-gantt-chart"></div>

            <section class="plane-card project-gantt-predecessors">
              <h2>任务前置关系</h2>
              <el-table
                :data="rawTasks"
                size="small"
                class="project-gantt-table"
              >
                <el-table-column label="任务" min-width="150">
                  <template #default="{ row }">
                    {{ row.task_no }} {{ row.title }}
                  </template>
                </el-table-column>
                <el-table-column label="前置任务" min-width="170">
                  <template #default="{ row }">
                    {{ predecessorLabel(row) }}
                  </template>
                </el-table-column>
                <el-table-column label="前置延期" width="100">
                  <template #default="{ row }">
                    {{ row.predecessor_lag_days }} 天
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ row }">
                    <el-button
                      v-if="canManagePredecessor"
                      link
                      type="primary"
                      size="small"
                      @click="openPredecessorDialog(row)"
                    >
                      设置前置
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </section>
          </div>

          <aside class="project-gantt-aside">
            <section class="plane-card">
              <h2>属性</h2>
              <dl class="property-list">
                <div>
                  <dt>项目状态</dt>
                  <dd>
                    <el-tag :type="statusTagType" effect="light">
                      {{ statusLabel }}
                    </el-tag>
                  </dd>
                </div>
                <div>
                  <dt>任务数</dt>
                  <dd>{{ rawTasks.length }}</dd>
                </div>
                <div>
                  <dt>可拖拽</dt>
                  <dd>{{ canDrag ? '是' : '否' }}</dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </template>

      <div v-if="unscheduled.length > 0" class="project-gantt-unscheduled">
        <p class="project-gantt-unscheduled-title">
          未排期任务 {{ unscheduled.length }} 个
        </p>
        <ul>
          <li v-for="item in unscheduled" :key="item.id">
            {{ item.task_no }} {{ item.title }}
          </li>
        </ul>
      </div>
    </template>

    <GanttAdjustDialog
      v-model="adjustDialogVisible"
      :task="adjustTask"
      :mode="adjustMode"
      :new-start-date="adjustNewStartDate"
      :new-due-date="adjustNewDueDate"
      :submitting="adjustSubmitting"
      @confirm="handleAdjustConfirm"
      @cancel="handleAdjustCancel"
    />

    <GanttPredecessorDialog
      v-model="predecessorDialogVisible"
      :project-id="projectId"
      :task="predecessorTask"
      :tasks="rawTasks"
      :submitting="predecessorSubmitting"
      @saved="handlePredecessorSaved"
      @cleared="handlePredecessorCleared"
    />
  </section>
</template>

<style scoped>
.project-gantt {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-gantt-head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-gantt-subtitle {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-gantt-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
}

.project-gantt-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-gantt-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-aside {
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

.project-gantt-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.project-gantt-chart {
  min-height: 200px;
}

.project-gantt-predecessors {
  display: flex;
  flex-direction: column;
}

.project-gantt-unscheduled {
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-gantt-unscheduled-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-gantt-unscheduled ul {
  margin: 0;
  padding-left: 18px;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-gantt-chart :deep(.gantt-normal .bar) {
  fill: var(--accent);
}

.project-gantt-chart :deep(.gantt-done .bar) {
  fill: var(--state-success);
}

.project-gantt-chart :deep(.gantt-blocked .bar) {
  fill: var(--muted);
}

.project-gantt-chart :deep(.gantt-overdue .bar) {
  fill: var(--state-danger);
}

.project-gantt-chart :deep(.gantt-locked .bar) {
  fill: var(--muted);
  opacity: 0.7;
}

.project-gantt-table :deep(th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: var(--text-xs);
}

.project-gantt-table :deep(td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-gantt-grid {
    flex-direction: column;
  }

  .project-gantt-aside {
    width: 100%;
  }
}
</style>
