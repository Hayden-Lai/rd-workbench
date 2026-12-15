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

async function loadFirstPage(): Promise<void> {
  page.value = 1;
  await load();
}

watch(month, () => {
  void loadFirstPage();
});

function handleLocalFilterChange(): void {
  if (page.value !== 1) {
    void loadFirstPage();
  }
}

async function handlePageChange(payload: {
  page: number;
  pageSize: number;
}): Promise<void> {
  page.value = payload.page;
  pageSize.value = payload.pageSize;
  await load();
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

      <el-tab-pane label="任务" name="tasks">
        <div class="task-panel">
          <p v-if="isBoss" class="boss-scope-hint">
            BOSS 视图：显示全部任务
          </p>

          <div class="task-toolbar">
            <el-radio-group v-model="view" size="small">
              <el-radio-button value="list">列表</el-radio-button>
              <el-radio-button value="board">看板</el-radio-button>
            </el-radio-group>
          </div>

          <div class="quick-tabs">
            <el-radio-group
              v-model="quickFilter"
              size="small"
              @change="handleLocalFilterChange"
            >
              <el-radio-button
                v-for="tab in quickTabs"
                :key="tab.key"
                :value="tab.key"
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
              @input="handleLocalFilterChange"
            />
            <el-select
              v-model="statusFilter"
              clearable
              placeholder="全部状态"
              class="filter-select"
              :teleported="false"
              @change="handleLocalFilterChange"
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
              :teleported="false"
              @change="handleLocalFilterChange"
            >
              <el-option
                v-for="option in priorityOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
          </div>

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
          <el-empty
            v-else-if="visibleTasks.length === 0"
            :description="emptyText"
          />

          <template v-else>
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
