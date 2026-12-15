<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../api/client';
import { ensurePeriod, getPeriodByMonth } from '../api/period';
import {
  checkSettlement,
  createNewVersion,
  generateDraft,
  getSettlement,
  publishSettlement,
  type SettlementBatch,
  type SettlementRow,
} from '../api/settlement';
import SettlementActions from '../components/settlement/SettlementActions.vue';
import SettlementTable from '../components/settlement/SettlementTable.vue';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';

const sessionStore = useSessionStore();
const canPublish = computed(() =>
  sessionStore.permissions.includes('settlement.publish'),
);
const canCreatePeriod = computed(() =>
  sessionStore.permissions.includes('config.admin'),
);

const month = ref('');
const userPickedMonth = ref(false);
const resolvingDefault = ref(false);
const periodId = ref<number | null>(null);
const periodMissing = ref(false);
const batch = ref<SettlementBatch | null>(null);
const rows = ref<SettlementRow[]>([]);
const loading = ref(false);
const error = ref('');
const submitting = ref(false);

const statusLabel = computed(() =>
  batch.value?.status === 'published' ? '已发布' : '草稿',
);

const periodMissingDescription = computed(() =>
  month.value ? `${month.value} 该月期间尚未创建` : '该月期间尚未创建',
);

const batchMissingDescription = computed(() =>
  month.value ? `${month.value} 该期间暂无结算批次` : '该期间暂无结算批次',
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

function buildRecentMonths(anchor: string, count: number): string[] {
  const [yearText, monthText] = anchor.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(monthIndex) ||
    monthIndex < 1 ||
    monthIndex > 12
  ) {
    return [anchor];
  }

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(year, monthIndex - 1 - index, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
}

async function resolveDefaultMonth(): Promise<void> {
  if (userPickedMonth.value) {
    return;
  }

  resolvingDefault.value = true;
  try {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const candidates = buildRecentMonths(currentMonth, 12);

    for (const candidate of candidates) {
      const info = await getPeriodByMonth(candidate);
      if (!info) {
        continue;
      }

      try {
        const settlement = await getSettlement(info.id);
        if (settlement.rows.length > 0) {
          month.value = candidate;
          return;
        }
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) {
          continue;
        }
        throw cause;
      }
    }

    month.value = currentMonth;
  } finally {
    resolvingDefault.value = false;
  }
}

async function resolvePeriod(): Promise<number | null> {
  const info = await getPeriodByMonth(month.value);
  if (!info) {
    periodId.value = null;
    periodMissing.value = true;
    return null;
  }

  periodId.value = info.id;
  periodMissing.value = false;
  return info.id;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  periodMissing.value = false;
  try {
    const id = await resolvePeriod();
    if (id === null) {
      batch.value = null;
      rows.value = [];
      return;
    }

    try {
      const response = await getSettlement(id);
      batch.value = response.batch;
      rows.value = response.rows;
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        batch.value = null;
        rows.value = [];
      } else {
        throw cause;
      }
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function initialize(): Promise<void> {
  error.value = '';
  try {
    await resolveDefaultMonth();
  } catch (cause) {
    error.value = messageOf(cause);
    return;
  }
  await load();
}

async function retry(): Promise<void> {
  if (userPickedMonth.value) {
    await load();
    return;
  }
  await initialize();
}

async function run(
  action: () => Promise<unknown>,
  successText: string,
): Promise<void> {
  if (submitting.value) {
    return;
  }

  submitting.value = true;
  error.value = '';
  try {
    await action();
    ElMessage.success(successText);
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function handleGenerate(): void {
  const id = periodId.value;
  if (id === null) {
    return;
  }
  void run(() => generateDraft(id), '草稿已生成');
}

async function handleCheck(): Promise<void> {
  if (submitting.value) {
    return;
  }

  const id = periodId.value;
  if (id === null) {
    return;
  }

  submitting.value = true;
  try {
    const result = await checkSettlement(id);
    if (result.blocked) {
      ElMessage.warning(
        `存在阻断：${result.reason ?? '仍有抽检任务未验收'}（${result.unacceptedCount ?? 0} 项）`,
      );
    } else {
      ElMessage.success('检查完成，无异常');
    }
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

async function handlePublish(): Promise<void> {
  if (submitting.value) {
    return;
  }

  const id = periodId.value;
  if (id === null) {
    return;
  }

  const confirmed = await confirmDanger(
    '发布后结算结果将对外可见，确定发布吗？',
    { title: '发布结算', confirmText: '发布' },
  );
  if (!confirmed) {
    return;
  }

  await run(() => publishSettlement(id), '发布成功');
}

function handleNewVersion(): void {
  const id = periodId.value;
  if (id === null) {
    return;
  }
  void run(() => createNewVersion(id), '新版本已生成');
}

function handleCreatePeriod(): void {
  if (submitting.value) {
    return;
  }
  const targetMonth = month.value;
  void run(() => ensurePeriod(targetMonth), '期间已创建');
}

function onMonthChange(): void {
  userPickedMonth.value = true;
  void load();
}

onMounted(initialize);
</script>

<template>
  <section class="settlement-view">
    <header class="settlement-head">
      <div>
        <h1>结算中心</h1>
        <p class="settlement-subtitle">月度结算批次与个人结算行</p>
      </div>
      <el-date-picker
        v-model="month"
        type="month"
        value-format="YYYY-MM"
        format="YYYY-MM"
        :clearable="false"
        :disabled="resolvingDefault"
        @change="onMonthChange"
      />
    </header>

    <el-skeleton v-if="resolvingDefault || loading" :rows="6" animated />

    <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <el-button type="primary" @click="retry">重试</el-button>
      </template>
    </el-result>

    <template v-else>
      <div v-if="periodMissing" class="settlement-empty-actions">
        <el-empty :description="periodMissingDescription" />

        <el-button
          v-if="canCreatePeriod"
          type="primary"
          :loading="submitting"
          @click="handleCreatePeriod"
        >
          创建期间
        </el-button>
      </div>

      <template v-else>
        <div v-if="batch" class="settlement-batch">
          <div class="settlement-batch-info">
            <span class="settlement-period-label">{{ month }}</span>
            <el-tag :type="batch.status === 'published' ? 'success' : 'info'">
              {{ statusLabel }}
            </el-tag>
            <span class="settlement-meta">版本 v{{ batch.version }}</span>
            <span v-if="batch.publishedAt" class="settlement-meta">
              发布于 {{ batch.publishedAt.slice(0, 10) }}
            </span>
          </div>

          <SettlementActions
            :batch-status="batch.status"
            :can-publish="canPublish"
            :loading="submitting"
            @generate-draft="handleGenerate"
            @check="handleCheck"
            @publish="handlePublish"
            @new-version="handleNewVersion"
          />
        </div>

        <div v-else class="settlement-empty-actions">
          <el-empty :description="batchMissingDescription" />
          <el-button
            v-if="canPublish"
            type="primary"
            :disabled="submitting"
            :loading="submitting"
            @click="handleGenerate"
          >
            生成草稿
          </el-button>
        </div>

        <SettlementTable :rows="rows" :loading="loading" />
      </template>
    </template>
  </section>
</template>

<style scoped>
.settlement-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.settlement-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-2);
}

.settlement-head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
}

.settlement-subtitle {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--muted);
}

.settlement-batch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settlement-batch-info {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.settlement-period-label {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: 600;
}

.settlement-meta {
  font-size: var(--text-xs);
  color: var(--muted);
}

.settlement-empty-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}
</style>
