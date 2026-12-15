<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import { ApiError } from '../../api/client';
import {
  confirmPlan,
  getMyPlan,
  objectPlan,
  type Plan,
} from '../../api/plans';
import { confirmAction } from '@/utils/confirm';

const props = withDefaults(
  defineProps<{
    month: string;
    canManage?: boolean;
  }>(),
  { canManage: false },
);

const emit = defineEmits<{
  confirmed: [];
  objected: [];
}>();

const router = useRouter();

const plan = ref<Plan | null>(null);
const loading = ref(true);
const error = ref('');
const submitting = ref(false);
const categoryFilter = ref('ALL');
const objectionVisible = ref(false);
const objectionReason = ref('');
const objectionError = ref('');

const statusLabel = computed(() => {
  const status = plan.value?.status;
  if (status === 'confirmed') return '已确认';
  if (status === 'locked') return '已锁定';
  return '待确认';
});

const isDraft = computed(() => plan.value?.status === 'draft');
const bufferDays = computed(() =>
  plan.value ? plan.value.load.capacity - plan.value.load.plannedDays : 0,
);

const loadTone = computed<'ok' | 'warn' | 'over'>(() => {
  const rate = plan.value?.load.loadRate ?? 0;
  if (rate < 80) return 'ok';
  if (rate <= 100) return 'warn';
  return 'over';
});

const loadFlag = computed(() => {
  if (loadTone.value === 'ok') return '正常';
  if (loadTone.value === 'warn') return '偏高';
  return '超载';
});

const loadBarWidth = computed(() => {
  const rate = plan.value?.load.loadRate ?? 0;
  return `${Math.min(100, Math.max(0, rate))}%`;
});

const categories: Array<{ value: string; label: string }> = [
  { value: 'ALL', label: '全部' },
  { value: 'A', label: '研发交付(A)' },
  { value: 'B', label: '客户支持(B)' },
  { value: 'C', label: '技术文档(C)' },
  { value: 'D', label: '社区互动(D)' },
  { value: 'W4', label: '协作运营(W4)' },
];

const filteredTasks = computed(() => {
  if (!plan.value) return [];
  if (categoryFilter.value === 'ALL') return plan.value.tasks;
  return plan.value.tasks.filter(
    (task) => task.category === categoryFilter.value,
  );
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    plan.value = await getMyPlan(props.month);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function categoryLabel(category: string): string {
  const labels: Record<string, string> = {
    A: '研发交付',
    B: '客户支持',
    C: '技术文档',
    D: '社区互动',
    W4: '协作运营',
  };
  return labels[category] ?? category;
}

function statusDotColor(status: string): string {
  const colors: Record<string, string> = {
    draft: 'var(--muted)',
    todo: 'var(--muted)',
    active: 'var(--accent)',
    blocked: 'var(--state-danger)',
    pending: 'var(--state-warn)',
    accepted: 'var(--state-success)',
    rejected: 'var(--state-danger)',
    cancelled: 'var(--muted)',
  };
  return colors[status] ?? 'var(--muted)';
}

function statusText(status: string): string {
  const texts: Record<string, string> = {
    draft: '草稿',
    todo: '待开始',
    active: '进行中',
    blocked: '阻塞',
    pending: '待验收',
    accepted: '已验收',
    rejected: '已驳回',
    cancelled: '已取消',
  };
  return texts[status] ?? status;
}

function statusTone(status: string): string {
  const tones: Record<string, string> = {
    draft: 'muted',
    todo: 'muted',
    active: 'info',
    blocked: 'danger',
    pending: 'warn',
    accepted: 'ok',
    rejected: 'danger',
    cancelled: 'muted',
  };
  return tones[status] ?? 'muted';
}

async function handleConfirm(): Promise<void> {
  if (!plan.value || submitting.value) return;

  const confirmed = await confirmAction(
    `确认后计划锁定，之后调整需走周期变更。将锁定 ${plan.value.month} 计划，已排 ${plan.value.load.plannedDays} 人天。`,
    { title: '确认计划', confirmText: '确认锁定', cancelText: '取消' },
  );
  if (!confirmed) return;

  submitting.value = true;
  try {
    await confirmPlan(plan.value.month);
    ElMessage.success('计划已确认');
    emit('confirmed');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  objectionReason.value = '';
  objectionError.value = '';
  objectionVisible.value = true;
}

async function submitObjection(): Promise<void> {
  if (!plan.value || submitting.value) return;
  if ([...objectionReason.value.trim()].length < 10) {
    objectionError.value = '异议原因至少 10 个字';
    return;
  }

  submitting.value = true;
  try {
    await objectPlan(plan.value.month, objectionReason.value.trim());
    ElMessage.success('异议已提交');
    objectionVisible.value = false;
    emit('objected');
    await load();
  } catch (cause) {
    objectionError.value = messageOf(cause);
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function showChangeRecordNotice(): void {
  ElMessage.info('变更记录功能开发中');
}

function handleMoreCommand(command: string): void {
  if (command === 'export') {
    ElMessage.info('导出功能开发中');
    return;
  }
  if (command === 'diff') {
    ElMessage.info('版本差异功能开发中');
  }
}

function goNewTask(): void {
  void router.push('/tasks/new').catch(() => {
    ElMessage.info('新建任务功能开发中');
  });
}

watch(
  () => props.month,
  () => {
    void load();
  },
);

onMounted(load);
</script>

<template>
  <div class="my-plan-tab">
    <div class="plan-page-head">
      <div>
        <h2 class="plan-page-title">我的计划</h2>
        <p class="plan-page-subtitle">核对本月容量、校验和计划分，确认无误后再锁定。</p>
      </div>

      <div v-if="plan" class="plan-head-actions">
        <el-dropdown
          trigger="click"
          :teleported="false"
          :persistent="false"
          @command="handleMoreCommand"
        >
          <el-button class="more-button">更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="export">导出计划</el-dropdown-item>
              <el-dropdown-item command="diff">版本差异</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <el-button
          v-if="canManage && isDraft"
          type="primary"
          class="confirm-plan-button"
          :loading="submitting"
          @click="handleConfirm"
        >
          确认计划
        </el-button>
        <el-button
          v-else-if="canManage && !isDraft"
          link
          type="primary"
          class="change-record-button"
          @click="showChangeRecordNotice"
        >
          变更记录
        </el-button>
      </div>
    </div>

    <el-skeleton v-if="loading" :rows="6" animated class="plan-skeleton" />

    <template v-else-if="error">
      <el-alert type="error" :title="error" :closable="false" show-icon />
      <el-button class="retry-button" @click="load">重试</el-button>
    </template>

    <el-empty
      v-else-if="!plan"
      description="本月还没有计划，先新建一个任务吧"
    >
      <el-button type="primary" @click="goNewTask">新建任务</el-button>
    </el-empty>

    <template v-else>
      <div class="plan-status-line">
        <el-tag v-if="isDraft" type="warning" effect="plain">
          待确认
        </el-tag>
        <el-tag v-else type="success" effect="plain">
          {{ statusLabel }}
        </el-tag>
      </div>

      <div class="plan-metrics">
        <section class="plan-metric">
          <span class="plan-metric-label">容量与排期</span>
          <div class="plan-metric-pair">
            <div class="plan-stat">
              <span class="plan-stat-key">容量</span>
              <span class="plan-stat-value">
                {{ plan.load.capacity }} <small>人天</small>
              </span>
            </div>
            <div class="plan-stat">
              <span class="plan-stat-key">已排</span>
              <span class="plan-stat-value">
                {{ plan.load.plannedDays }} <small>人天</small>
              </span>
            </div>
            <div class="plan-stat">
              <span class="plan-stat-key">缓冲余额</span>
              <span class="plan-stat-value">
                {{ bufferDays }} <small>人天</small>
              </span>
            </div>
          </div>
        </section>

        <section class="plan-metric">
          <span class="plan-metric-label">负荷</span>
          <div class="plan-load-row">
            <span class="plan-load-percent">
              {{ Number(plan.load.loadRate).toFixed(1) }}%
            </span>
            <span class="plan-load-flag" :class="`is-${loadTone}`">
              {{ loadFlag }}
            </span>
          </div>
          <div class="plan-load-track">
            <div
              class="plan-load-fill"
              :class="`is-${loadTone}`"
              :style="{ width: loadBarWidth }"
            ></div>
          </div>
        </section>
      </div>

      <el-radio-group v-model="categoryFilter" class="category-filter" size="small">
        <el-radio-button
          v-for="category in categories"
          :key="category.value"
          :value="category.value"
        >
          {{ category.label }}
        </el-radio-button>
      </el-radio-group>

      <el-table :data="filteredTasks" row-key="id" class="plan-task-table">
        <el-table-column label="任务名称" min-width="220">
          <template #default="{ row }">
            <span
              class="plan-task-name"
              :class="{ 'is-cancelled': row.status === 'cancelled' }"
            >
              {{ row.title }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="分类" width="120">
          <template #default="{ row }">
            <el-tag size="small" type="info">{{ categoryLabel(row.category) }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <span class="plan-status-cell">
              <i
                class="plan-status-dot"
                :style="{ backgroundColor: statusDotColor(row.status) }"
              ></i>
              <span :class="['plan-status-text', `is-${statusTone(row.status)}`]">
                {{ statusText(row.status) }}
              </span>
            </span>
          </template>
        </el-table-column>

        <el-table-column label="计划人天" width="110" align="right">
          <template #default="{ row }">
            <span class="plan-days">{{ row.planDays }}</span>
          </template>
        </el-table-column>

        <template #empty>
          <span>暂无计划任务</span>
        </template>
      </el-table>

      <div v-if="canManage && isDraft" class="plan-objection-row">
        <el-button link type="primary" class="objection-button" @click="openObjection">
          提出异议
        </el-button>
      </div>
    </template>

    <el-dialog
      v-model="objectionVisible"
      title="提出异议"
      width="480px"
      class="objection-dialog"
    >
      <p class="objection-hint">
        异议会交给组长。计划在被处理前保持待确认，不会因此锁定。
      </p>
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="异议内容" required>
          <el-input
            v-model="objectionReason"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            class="objection-textarea"
            placeholder="请描述需要调整的计划内容及原因"
          />
          <p v-if="objectionError" class="objection-error-text">
            {{ objectionError }}
          </p>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="objectionVisible = false">取消</el-button>
        <el-button
          type="primary"
          class="submit-objection-button"
          :loading="submitting"
          @click="submitObjection"
        >
          提交
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.my-plan-tab {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.plan-page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.plan-page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
}

.plan-page-subtitle {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.plan-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plan-status-line {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.plan-status-line p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.plan-metrics {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  gap: 12px;
}

.plan-metric {
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  min-width: 0;
}

.plan-metric-label {
  display: block;
  margin-bottom: 8px;
  color: var(--muted);
  font-size: 12px;
}

.plan-metric-pair {
  display: flex;
  gap: 22px;
  flex-wrap: wrap;
}

.plan-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.plan-stat-key {
  color: var(--muted);
  font-size: 12px;
}

.plan-stat-value {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.plan-stat-value small {
  margin-left: 2px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 400;
}

.plan-load-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.plan-load-percent {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.plan-load-flag {
  font-size: 12px;
  font-weight: 600;
}

.plan-load-flag.is-ok {
  color: var(--state-success);
}

.plan-load-flag.is-warn {
  color: var(--state-warn);
}

.plan-load-flag.is-over {
  color: var(--state-danger);
}

.plan-load-track {
  height: 8px;
  margin-top: 10px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--surface-3);
}

.plan-load-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--state-success);
}

.plan-load-fill.is-ok {
  background: var(--state-success);
}

.plan-load-fill.is-warn {
  background: var(--state-warn);
}

.plan-load-fill.is-over {
  background: var(--state-danger);
}

.category-filter {
  display: flex;
  flex-wrap: wrap;
  margin-top: 4px;
}

.plan-task-name {
  font-weight: 600;
  line-height: 1.4;
}

.plan-task-name.is-cancelled {
  color: var(--muted);
  font-weight: 400;
  text-decoration: line-through;
}

.plan-status-cell {
  display: inline-flex;
  align-items: center;
}

.plan-status-dot {
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  display: inline-block;
  flex: 0 0 8px;
}

.plan-status-text.is-ok {
  color: var(--state-success);
}

.plan-status-text.is-danger {
  color: var(--state-danger);
}

.plan-status-text.is-warn {
  color: var(--state-warn);
}

.plan-status-text.is-info {
  color: var(--accent);
}

.plan-status-text.is-muted {
  color: var(--muted);
}

.plan-days {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.plan-objection-row {
  display: flex;
  justify-content: flex-end;
  padding-top: 2px;
}

.objection-hint {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.objection-error-text {
  width: 100%;
  margin: 4px 0 0;
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.5;
}
</style>
