<script setup lang="ts">
type TrendDirection = 'up' | 'down' | 'flat';
type StatColor = 'default' | 'primary' | 'success' | 'warning' | 'danger';

withDefaults(
  defineProps<{
    label: string;
    value: string | number;
    unit?: string;
    trend?: TrendDirection;
    trendValue?: string | number;
    color?: StatColor;
    loading?: boolean;
    error?: string;
  }>(),
  {
    unit: '',
    trend: 'flat',
    trendValue: '',
    color: 'default',
    loading: false,
    error: '',
  },
);
</script>

<template>
  <div class="stat-card" :class="color !== 'default' ? `stat-card--${color}` : ''">
    <div class="stat-card-label">
      <span>{{ label }}</span>
      <slot name="icon" />
    </div>

    <div v-if="loading" class="stat-card-skeleton" aria-label="加载中"></div>
    <div v-else-if="error" class="stat-card-error" role="alert">{{ error }}</div>
    <template v-else>
      <div class="stat-card-value">
        {{ value }}<small v-if="unit" class="stat-card-unit">{{ unit }}</small>
      </div>
      <div v-if="trendValue !== ''" class="stat-card-trend" :class="`stat-card-trend-${trend}`">
        <span v-if="trend === 'up'" aria-hidden="true">↑</span>
        <span v-else-if="trend === 'down'" aria-hidden="true">↓</span>
        <span v-else aria-hidden="true">→</span>
        {{ trendValue }}
      </div>
    </template>

    <div v-if="$slots.footer" class="stat-card-footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 15px 17px;
  min-width: 0;
}

.stat-card--primary {
  border-color: var(--accent-border);
}

.stat-card--success {
  border-color: var(--success-border);
}

.stat-card--warning {
  border-color: var(--warn-border);
}

.stat-card--danger {
  border-color: var(--danger-border);
}

.stat-card-label {
  font-size: 10.5px;
  color: var(--muted);
  display: flex;
  align-items: center;
  gap: 5px;
  justify-content: space-between;
}

.stat-card-value {
  font-family: var(--font-display);
  font-size: 30px;
  line-height: 1.1;
  font-weight: 500;
  margin-top: 8px;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.stat-card-unit {
  font-size: 11px;
  font-family: var(--font-sans);
  color: var(--muted);
  font-weight: 400;
  margin-left: 3px;
}

.stat-card-trend {
  font-size: 10px;
  color: var(--muted);
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.stat-card-trend-up {
  color: var(--state-success);
}

.stat-card-trend-down {
  color: var(--state-danger);
}

.stat-card-trend-flat {
  color: var(--muted);
}

.stat-card-skeleton {
  height: 33px;
  margin-top: 8px;
  border-radius: 6px;
  background: var(--surface-3);
  animation: stat-pulse 1.4s ease-in-out infinite;
}

.stat-card-error {
  color: var(--state-danger);
  font-size: 12.5px;
  margin-top: 8px;
  line-height: 1.6;
}

.stat-card-footer {
  font-size: 10px;
  color: var(--muted);
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 5px;
}

@keyframes stat-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}
</style>
