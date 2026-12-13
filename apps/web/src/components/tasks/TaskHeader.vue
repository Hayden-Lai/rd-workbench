<script setup lang="ts">
import { computed } from 'vue';
import BaseTag from '../base/BaseTag.vue';

export interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

const props = defineProps<{
  title: string;
  taskNo: string;
  status: string;
  priority: string;
  ownerName: string;
  startDate: string;
  dueDate: string;
  planDays: number;
  progress: number;
  crossMonth?: CrossMonthSummary | null;
}>();

const STATUS_COLOR: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  draft: 'default',
  todo: 'info',
  active: 'success',
  blocked: 'danger',
  pending: 'warning',
  accepted: 'primary',
  rejected: 'danger',
  cancelled: 'default',
};

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '已阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const progressWidth = computed(() => `${Math.min(100, Math.max(0, props.progress))}%`);
</script>

<template>
  <header class="task-header">
    <div class="task-header-main">
      <div class="task-header-title-row">
        <h1 class="task-header-title">{{ title }}</h1>
        <BaseTag :color="STATUS_COLOR[status] ?? 'default'">
          {{ STATUS_LABEL[status] ?? status }}
        </BaseTag>
        <BaseTag color="info" size="sm">{{ priority }}</BaseTag>
      </div>
      <p class="task-header-meta">
        {{ taskNo }} · 负责人 {{ ownerName }} · {{ startDate }} 至 {{ dueDate }} · 计划
        {{ planDays }} 人天
      </p>
    </div>

    <div class="task-header-progress">
      <div class="task-header-progress-head">
        <span>进度</span>
        <span>{{ progress }}%</span>
      </div>
      <div class="task-header-progress-track">
        <div class="task-header-progress-fill" :style="{ width: progressWidth }"></div>
      </div>
    </div>

    <dl v-if="crossMonth" class="task-cross-month">
      <div>
        <dt>已预分</dt>
        <dd>{{ crossMonth.prepaid }} 分</dd>
      </div>
      <div>
        <dt>本月预计</dt>
        <dd>
          {{ crossMonth.currentMonthPlanDays }} 人天 / {{ crossMonth.currentMonthPrepaid }} 分
        </dd>
      </div>
      <div>
        <dt>验收后</dt>
        <dd>{{ crossMonth.remaining }} 分</dd>
      </div>
    </dl>
  </header>
</template>

<style scoped>
.task-header {
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-header-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.task-header-title {
  font-size: 19px;
  font-weight: 600;
}

.task-header-meta {
  margin-top: 4px;
  font-size: 11px;
  color: var(--muted);
}

.task-header-progress {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 360px;
}

.task-header-progress-head {
  display: flex;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--muted);
}

.task-header-progress-track {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-3);
  overflow: hidden;
}

.task-header-progress-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--accent);
}

.task-cross-month {
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  margin: 0;
  padding-top: 9px;
  border-top: 1px solid var(--border);
}

.task-cross-month dt {
  font-size: 10px;
  color: var(--muted);
}

.task-cross-month dd {
  margin: 2px 0 0;
  font-family: var(--font-display);
  font-size: 14px;
}
</style>
