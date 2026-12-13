<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseTag from '../components/base/BaseTag.vue';
import SettlementTable from '../components/settlement/SettlementTable.vue';
import SettlementActions from '../components/settlement/SettlementActions.vue';
import { usePermission } from '../composables/usePermission';
import { ApiError } from '../api/client';
import {
  checkSettlement,
  createNewVersion,
  generateDraft,
  getSettlement,
  publishSettlement,
  type SettlementBatch,
  type SettlementRow,
} from '../api/settlement';

const { hasPermission } = usePermission();
const canPublish = computed(() => hasPermission('settlement.publish'));

const periodId = ref(new Date().toISOString().slice(0, 7));
const batch = ref<SettlementBatch | null>(null);
const rows = ref<SettlementRow[]>([]);
const loading = ref(false);
const error = ref('');
const notice = ref('');
const submitting = ref(false);

const statusLabel = computed(() =>
  batch.value?.status === 'published' ? '已发布' : '草稿',
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getSettlement(periodId.value);
    batch.value = response.batch;
    rows.value = response.rows;
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) {
      batch.value = null;
      rows.value = [];
    } else {
      error.value = messageOf(cause);
    }
  } finally {
    loading.value = false;
  }
}

async function run(action: () => Promise<unknown>, successText: string): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  notice.value = '';
  error.value = '';
  try {
    await action();
    notice.value = successText;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

function handleGenerate(): void {
  void run(() => generateDraft(periodId.value), '草稿已生成');
}

async function handleCheck(): Promise<void> {
  try {
    const result = await checkSettlement(periodId.value);
    notice.value = result.blocked
      ? `存在阻断：${result.reason ?? '仍有抽检任务未验收'}（${result.unacceptedCount ?? 0} 项）`
      : '检查完成，无异常';
  } catch (cause) {
    error.value = messageOf(cause);
  }
}

function handlePublish(): void {
  void run(() => publishSettlement(periodId.value), '发布成功');
}

function handleNewVersion(): void {
  void run(() => createNewVersion(periodId.value), '新版本已生成');
}

onMounted(load);
</script>

<template>
  <section class="settlement-view">
    <header class="settlement-head">
      <div>
        <h1>结算中心</h1>
        <p class="settlement-subtitle">月度结算批次与个人结算行</p>
      </div>
      <label class="settlement-period">
        <span>期间</span>
        <input v-model="periodId" type="month" @change="load" />
      </label>
    </header>

    <BaseLoading v-if="loading" size="lg" text="结算加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />

    <template v-else>
      <div v-if="batch" class="settlement-batch">
        <div class="settlement-batch-info">
          <span class="settlement-period-label">{{ periodId }}</span>
          <BaseTag :color="batch.status === 'published' ? 'success' : 'info'">
            {{ statusLabel }}
          </BaseTag>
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
        <BaseEmpty description="该期间暂无结算批次" />
        <BaseButton
          v-if="canPublish"
          type="button"
          variant="primary"
          size="sm"
          :loading="submitting"
          @click="handleGenerate"
        >
          生成草稿
        </BaseButton>
      </div>

      <p v-if="notice" class="settlement-notice">{{ notice }}</p>

      <SettlementTable :rows="rows" :loading="loading" />
    </template>
  </section>
</template>

<style scoped>
.settlement-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.settlement-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.settlement-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.settlement-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.settlement-period {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--muted);
}

.settlement-period input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.settlement-batch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settlement-batch-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.settlement-period-label {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
}

.settlement-meta {
  font-size: 10.5px;
  color: var(--muted);
}

.settlement-empty-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.settlement-notice {
  padding: 7px 10px;
  border: 1px solid var(--success-border);
  border-radius: var(--r-md);
  background: var(--success-soft);
  color: var(--state-success);
  font-size: 11px;
}
</style>
