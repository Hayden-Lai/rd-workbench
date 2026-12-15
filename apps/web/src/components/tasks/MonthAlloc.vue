<script setup lang="ts">
import { computed, watch } from 'vue';

export interface MonthAllocItem {
  month: string;
  planDays: number;
}

const props = defineProps<{
  modelValue: MonthAllocItem[];
  totalDays: number;
  startDate: string;
  dueDate: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: MonthAllocItem[]];
  invalid: [value: boolean];
}>();

const months = computed<string[]>(() => {
  const start = props.startDate;
  const end = props.dueDate;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || start > end) {
    return [];
  }
  const result: string[] = [];
  let year = Number(start.slice(0, 4));
  let month = Number(start.slice(5, 7));
  const endYear = Number(end.slice(0, 4));
  const endMonth = Number(end.slice(5, 7));
  while (year < endYear || (year === endYear && month <= endMonth)) {
    result.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return result;
});

const values = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {};
  for (const month of months.value) {
    map[month] = props.modelValue.find((item) => item.month === month)?.planDays ?? 0;
  }
  return map;
});

const total = computed(() =>
  months.value.reduce((sum, month) => sum + (values.value[month] ?? 0), 0),
);
const invalid = computed(
  () => months.value.length > 0 && Math.abs(total.value - props.totalDays) > 1e-9,
);

function setValue(month: string, value: number | undefined): void {
  const planDays =
    typeof value === 'number' && Number.isFinite(value) && value > 0
      ? Math.round(value * 2) / 2
      : 0;
  emit(
    'update:modelValue',
    months.value.map((item) => ({
      month: item,
      planDays: item === month ? planDays : (values.value[item] ?? 0),
    })),
  );
}

watch(invalid, (value) => emit('invalid', value), { immediate: true });
</script>

<template>
  <section class="month-alloc">
    <header class="month-alloc-head">
      <span class="month-alloc-title">跨月分摊</span>
      <span class="month-alloc-summary">
        合计：{{ total }} 人天 / 总人天：{{ totalDays }} 人天
      </span>
    </header>

    <div v-if="months.length === 0" class="month-alloc-hint">
      请先填写开始与截止日期
    </div>
    <div v-else class="month-alloc-list">
      <label v-for="month in months" :key="month" class="month-alloc-item">
        <span>{{ month }}</span>
        <el-input-number
          class="month-alloc-input"
          :model-value="values[month]"
          :min="0"
          :step="0.5"
          :precision="1"
          :controls="false"
          @update:model-value="setValue(month, $event)"
        />
        <span>人天</span>
      </label>
    </div>

    <p v-if="invalid" class="month-alloc-error" role="alert">
      各月分摊人天合计必须等于总人天
    </p>
  </section>
</template>

<style scoped>
.month-alloc {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.month-alloc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.month-alloc-title {
  font-size: var(--text-sm);
  font-weight: 600;
}

.month-alloc-summary {
  font-size: var(--text-xs);
  color: var(--muted);
}

.month-alloc-hint {
  font-size: var(--text-sm);
  color: var(--muted);
}

.month-alloc-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.month-alloc-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--muted);
}

.month-alloc-input {
  width: 96px;
}

.month-alloc-error {
  font-size: var(--text-xs);
  color: var(--state-danger);
}
</style>
