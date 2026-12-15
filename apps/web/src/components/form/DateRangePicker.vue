<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    start: string;
    end: string;
    label?: string;
    required?: boolean;
    disabled?: boolean;
    error?: string;
  }>(),
  {
    label: '日期范围',
    required: false,
    disabled: false,
    error: '',
  },
);

const emit = defineEmits<{
  'update:start': [value: string];
  'update:end': [value: string];
}>();

const internalStart = ref(props.start);
const internalEnd = ref(props.end);
const open = ref(false);
const panelRef = ref<HTMLElement | null>(null);
const triggerId = useId();

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function formatDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function parseInitialView(): { year: number; month: number } {
  const first = props.start || props.end;
  if (first) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(first);
    if (match && match[1] && match[2]) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      if (year > 0 && month >= 1 && month <= 12) {
        return { year, month };
      }
    }
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

const initialView = parseInitialView();
const viewYear = ref(initialView.year);
const viewMonth = ref(initialView.month);

watch(
  () => props.start,
  (value) => {
    internalStart.value = value;
    if (value) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (match && match[1] && match[2]) {
        viewYear.value = Number(match[1]);
        viewMonth.value = Number(match[2]);
      }
    }
  },
);

watch(
  () => props.end,
  (value) => {
    internalEnd.value = value;
    if (value) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (match && match[1] && match[2]) {
        viewYear.value = Number(match[1]);
        viewMonth.value = Number(match[2]);
      }
    }
  },
);

const displayText = computed(() => {
  if (internalStart.value && internalEnd.value) {
    return `${internalStart.value} 至 ${internalEnd.value}`;
  }
  if (internalStart.value) {
    return `${internalStart.value} 至`;
  }
  return '请选择开始和结束日期';
});

const currentMonthText = computed(() => `${viewYear.value}-${pad(viewMonth.value)}`);

const calendarCells = computed(() => {
  const year = viewYear.value;
  const month = viewMonth.value;
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(formatDate(year, month, day));
  }
  return cells;
});

function isSelected(dateStr: string): boolean {
  return dateStr === internalStart.value || dateStr === internalEnd.value;
}

function isInRange(dateStr: string): boolean {
  const start = internalStart.value;
  const end = internalEnd.value;
  if (!start) {
    return false;
  }
  if (end) {
    return dateStr >= start && dateStr <= end;
  }
  return dateStr === start;
}

function openPanel(): void {
  if (props.disabled) {
    return;
  }
  open.value = true;
  void nextTick(() => {
    panelRef.value?.focus();
  });
}

function closePanel(): void {
  open.value = false;
}

function clearSelection(): void {
  internalStart.value = '';
  internalEnd.value = '';
  emit('update:start', '');
  emit('update:end', '');
}

function selectDate(dateStr: string): void {
  if (!internalStart.value || (internalStart.value && internalEnd.value)) {
    internalStart.value = dateStr;
    internalEnd.value = '';
    emit('update:start', dateStr);
    emit('update:end', '');
    return;
  }

  if (dateStr < internalStart.value) {
    internalStart.value = dateStr;
    emit('update:start', dateStr);
    emit('update:end', '');
    return;
  }

  internalEnd.value = dateStr;
  emit('update:end', dateStr);
  closePanel();
}

function prevMonth(): void {
  if (viewMonth.value === 1) {
    viewMonth.value = 12;
    viewYear.value -= 1;
  } else {
    viewMonth.value -= 1;
  }
}

function nextMonth(): void {
  if (viewMonth.value === 12) {
    viewMonth.value = 1;
    viewYear.value += 1;
  } else {
    viewMonth.value += 1;
  }
}

function displayDay(dateStr: string): number {
  return Number(dateStr.slice(8, 10));
}
</script>

<template>
  <div class="date-range">
    <label v-if="label" class="date-range-label" :for="triggerId">
      {{ label }}
      <span v-if="required" class="date-range-required" aria-hidden="true">*</span>
    </label>
    <button
      :id="triggerId"
      type="button"
      class="date-range-trigger"
      :class="{ 'date-range-trigger--error': Boolean(error) }"
      :disabled="disabled"
      aria-label="日期范围"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="openPanel"
      @keydown.enter.prevent="openPanel"
      @keydown.space.prevent="openPanel"
      @keydown.delete.prevent="clearSelection"
      @keydown.backspace.prevent="clearSelection"
    >
      <span>{{ displayText }}</span>
    </button>
    <p v-if="error" class="date-range-error" role="alert">{{ error }}</p>

    <div
      v-if="open"
      ref="panelRef"
      class="date-range-panel"
      tabindex="-1"
      @keydown.esc="closePanel"
    >
      <div class="date-range-panel-head">
        <button
          type="button"
          class="date-range-nav date-range-prev"
          aria-label="上个月"
          @click="prevMonth"
        >
          ‹
        </button>
        <span class="date-range-month">{{ currentMonthText }}</span>
        <button
          type="button"
          class="date-range-nav date-range-next"
          aria-label="下个月"
          @click="nextMonth"
        >
          ›
        </button>
      </div>

      <div class="date-range-weekdays">
        <span
          v-for="weekday in ['日', '一', '二', '三', '四', '五', '六']"
          :key="weekday"
          class="date-range-weekday"
        >
          {{ weekday }}
        </span>
      </div>

      <div class="date-range-grid">
        <template v-for="(cell, index) in calendarCells" :key="index">
          <span v-if="cell === null" class="date-range-cell date-range-cell--empty"></span>
          <button
            v-else
            type="button"
            class="date-range-cell date-range-day"
            :class="{
              'date-range-day--selected': isSelected(cell),
              'date-range-day--in-range': isInRange(cell),
            }"
            :aria-label="cell"
            @click="selectDate(cell)"
            @keydown.enter.prevent="selectDate(cell)"
          >
            {{ displayDay(cell) }}
          </button>
        </template>
      </div>

      <div class="date-range-panel-foot">
        <button type="button" class="date-range-clear" @click="clearSelection">清除</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.date-range {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  position: relative;
}

.date-range-label {
  font-size: 12px;
  font-weight: 550;
  color: var(--fg-2);
  line-height: 1.4;
}

.date-range-required {
  color: var(--state-danger);
  margin-left: 2px;
}

.date-range-trigger {
  width: 100%;
  height: 36px;
  padding: 0 11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--motion) var(--ease),
    box-shadow var(--motion) var(--ease);
}

.date-range-trigger:hover:not(:disabled) {
  border-color: var(--border-strong);
}

.date-range-trigger:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: var(--focus);
}

.date-range-trigger:disabled {
  background: var(--surface-2);
  color: var(--muted);
  cursor: not-allowed;
  opacity: 0.7;
}

.date-range-trigger--error {
  border-color: var(--state-danger);
}

.date-range-error {
  font-size: 11.5px;
  color: var(--state-danger);
  line-height: 1.5;
  margin: 0;
}

.date-range-panel {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 20;
  width: 280px;
  padding: 8px;
  border: 1px solid var(--border-strong);
  border-radius: var(--r-md);
  background: var(--surface);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
}

.date-range-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.date-range-nav {
  width: 28px;
  height: 28px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  cursor: pointer;
}

.date-range-nav:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

.date-range-month {
  font-size: 13px;
  font-weight: 600;
  color: var(--fg);
}

.date-range-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
  margin-bottom: 4px;
}

.date-range-weekday {
  text-align: center;
  font-size: 10.5px;
  color: var(--muted);
}

.date-range-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}

.date-range-cell {
  height: 32px;
  border-radius: var(--r-md);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.date-range-cell--empty {
  pointer-events: none;
}

.date-range-day {
  border: 1px solid transparent;
  background: transparent;
  color: var(--fg);
  font-size: 12px;
  cursor: pointer;
}

.date-range-day:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

.date-range-day:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.date-range-day--in-range {
  background: color-mix(in oklab, var(--accent), transparent 86%);
  border-radius: 0;
}

.date-range-day--selected {
  background: var(--accent);
  color: #fff;
  border-radius: var(--r-md);
}

.date-range-panel-foot {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
}

.date-range-clear {
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 12px;
  padding: 4px 10px;
  cursor: pointer;
}

.date-range-clear:hover {
  border-color: var(--danger-border);
  color: var(--state-danger);
}
</style>
