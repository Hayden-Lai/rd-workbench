<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { Component } from 'vue';
import {
  MessageBox,
  Calendar,
  CircleCheck,
  Star,
  Trophy,
  Service,
  QuestionFilled,
  Document,
  FolderOpened,
  Odometer,
} from '@element-plus/icons-vue';
import type { DashboardMetric } from '../../api/dashboard';

const METRIC_ICONS: Record<string, Component> = {
  pendingAcceptance: MessageBox,
  monthTasks: Calendar,
  completed: CircleCheck,
  points: Star,
  teamPoints: Trophy,
  companyPoints: Trophy,
  supportTickets: Service,
  pendingConfirm: QuestionFilled,
  contentDemands: Document,
  pendingProcess: FolderOpened,
};

const JUMP_MAP: Record<string, string> = {
  pendingAcceptance: '/acceptance',
  monthTasks: '/my-work',
  completed: '/my-work',
  points: '/points',
  teamPoints: '/points',
  companyPoints: '/points',
  supportTickets: '/support',
  pendingConfirm: '/support',
  contentDemands: '/content',
  pendingProcess: '/content',
};

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const router = useRouter();

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});

function iconFor(metric: DashboardMetric): Component {
  return METRIC_ICONS[metric.key] ?? Odometer;
}

function navigate(metric: DashboardMetric): void {
  const path = JUMP_MAP[metric.key];
  if (path) {
    void router.push(path);
  }
}

function displayValue(metric: DashboardMetric): string {
  if (typeof metric.value === 'string' && metric.value.trim() === '') {
    return '—';
  }
  return String(metric.value);
}
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <el-card
      v-for="metric in visibleMetrics"
      :key="metric.key"
      class="metric-card"
      shadow="never"
      :body-class="['metric-card-body']"
    >
      <button
        v-if="JUMP_MAP[metric.key]"
        type="button"
        class="metric-button metric-button--clickable"
        :data-key="metric.key"
        :aria-label="'查看：' + metric.label"
        @click="navigate(metric)"
      >
        <el-icon class="metric-icon">
          <component :is="iconFor(metric)" />
        </el-icon>
        <div class="metric-content">
          <div v-if="loading" class="metric-value-skeleton">
            <el-skeleton :rows="1" animated />
          </div>
          <div v-else class="metric-value">
            {{ displayValue(metric) }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
          </div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
      </button>
      <div
        v-else
        class="metric-button"
        :data-key="metric.key"
      >
        <el-icon class="metric-icon">
          <component :is="iconFor(metric)" />
        </el-icon>
        <div class="metric-content">
          <div v-if="loading" class="metric-value-skeleton">
            <el-skeleton :rows="1" animated />
          </div>
          <div v-else class="metric-value">
            {{ displayValue(metric) }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
          </div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.metric-card-body {
  padding: 0;
}

.metric-button {
  position: relative;
  display: flex;
  text-align: left;
  width: 100%;
  min-width: 0;
  padding: 12px 36px 12px 14px;
  border: 0;
  border-radius: var(--r-lg);
  background: transparent;
  color: var(--fg);
  cursor: default;
}

.metric-button--clickable {
  cursor: pointer;
}

.metric-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.metric-icon {
  position: absolute;
  top: 12px;
  right: 12px;
  color: var(--muted);
  font-size: 16px;
}

.metric-content {
  min-width: 0;
}

.metric-value-skeleton {
  height: 32px;
  margin-top: 4px;
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.metric-unit {
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
  margin-left: 3px;
}

.metric-label {
  margin-top: 4px;
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
