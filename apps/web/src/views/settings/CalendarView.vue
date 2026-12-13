<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormTextarea from '../../components/form/FormTextarea.vue';
import { ApiError } from '../../api/client';
import {
  getCalendarMonth,
  importCalendarCsv,
  updateCalendarDay,
  type CalendarCsvImportResult,
  type CalendarDay,
  type CalendarKind,
} from '../../api/calendar';

const KIND_LABEL: Record<CalendarKind, string> = {
  work: '工作日',
  rest: '休息日',
  adjust_work: '调休',
};

const KIND_COLOR: Record<CalendarKind, 'success' | 'default' | 'warning'> = {
  work: 'success',
  rest: 'default',
  adjust_work: 'warning',
};

const now = new Date();
const month = ref(now.toISOString().slice(0, 7));
const days = ref<CalendarDay[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const toastVisible = ref(false);
const toastMessage = ref('');
const importResult = ref<CalendarCsvImportResult | null>(null);
const importError = ref('');
const editVisible = ref(false);
const editingDay = ref<string | null>(null);
const editKind = ref<CalendarKind>('work');
const editNote = ref('');

const monthOptions = computed(() => {
  const [year, monthPart] = month.value.split('-').map(Number);
  const baseYear = Number.isFinite(year)
    ? (year as number)
    : now.getUTCFullYear();
  const baseMonth = Number.isFinite(monthPart) ? (monthPart as number) : 1;
  const options: string[] = [];
  for (let offset = -12; offset <= 12; offset += 1) {
    const date = new Date(Date.UTC(baseYear, baseMonth - 1 + offset, 1));
    options.push(date.toISOString().slice(0, 7));
  }
  return options;
});

function monthCells(): Array<{ day: string; kind: CalendarKind; note: string | null }> {
  const [year, monthPart] = month.value.split('-').map(Number);
  const total = new Date(Date.UTC(year ?? 2026, monthPart ?? 1, 0)).getUTCDate();
  const firstWeekday = new Date(
    Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, 1),
  ).getUTCDay();
  const offset = (firstWeekday + 6) % 7;
  const byDay = new Map(days.value.map((day) => [day.day, day]));
  const cells: Array<{ day: string; kind: CalendarKind; note: string | null }> = [];
  for (let index = 0; index < offset; index += 1) {
    cells.push({ day: '', kind: 'work', note: null });
  }
  for (let dayNumber = 1; dayNumber <= total; dayNumber += 1) {
    const day = `${month.value}-${String(dayNumber).padStart(2, '0')}`;
    const stored = byDay.get(day);
    const weekday = new Date(
      Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, dayNumber),
    ).getUTCDay();
    cells.push({
      day,
      kind: stored?.kind ?? (weekday === 0 || weekday === 6 ? 'rest' : 'work'),
      note: stored?.note ?? null,
    });
  }
  return cells;
}

const cells = computed(() => monthCells());

const hasData = computed(() => days.value.length > 0);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作日历失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getCalendarMonth(month.value);
    days.value = response.days;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openEdit(day: string): void {
  if (!day) return;
  editingDay.value = day;
  const stored = days.value.find((item) => item.day === day);
  editKind.value = stored?.kind ?? 'work';
  editNote.value = stored?.note ?? '';
  editVisible.value = true;
}

async function saveDay(): Promise<void> {
  if (!editingDay.value || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateCalendarDay(
      editingDay.value,
      editKind.value,
      editNote.value.trim() || undefined,
    );
    editVisible.value = false;
    toastMessage.value = '保存成功';
    toastVisible.value = true;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function handleFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  saving.value = true;
  importError.value = '';
  try {
    importResult.value = await importCalendarCsv(file);
    toastMessage.value = `导入 ${importResult.value.imported} 条`;
    toastVisible.value = true;
    await load();
  } catch (cause) {
    importError.value = messageOf(cause);
  } finally {
    saving.value = false;
    input.value = '';
  }
}

onMounted(load);
</script>

<template>
  <section class="calendar-view">
    <header class="calendar-head">
      <div>
        <h1>工作日历</h1>
        <p class="calendar-subtitle">维护每日工作日、休息日与调休</p>
      </div>
      <label class="calendar-month">
        <span>月份</span>
        <select v-model="month" @change="load">
          <option v-for="option in monthOptions" :key="option" :value="option">
            {{ option }}
          </option>
        </select>
      </label>
    </header>

    <div class="calendar-import">
      <label class="import-button">
        <span>{{ saving ? '处理中...' : '导入 CSV' }}</span>
        <input
          type="file"
          accept=".csv"
          :disabled="saving"
          @change="handleFile"
        />
      </label>
      <div v-if="importResult" class="import-result">
        <p>导入 {{ importResult.imported }} 条</p>
        <ul v-if="importResult.errors.length > 0" class="import-errors">
          <li v-for="item in importResult.errors" :key="item.line">
            第 {{ item.line }} 行：{{ item.message }}
          </li>
        </ul>
      </div>
      <p v-if="importError" class="calendar-error" role="alert">
        {{ importError }}
      </p>
    </div>

    <BaseLoading v-if="loading" size="lg" text="工作日历加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!hasData" description="暂无日历数据" />

    <template v-else>
      <div class="calendar-weekdays">
        <span v-for="weekday in ['一', '二', '三', '四', '五', '六', '日']" :key="weekday">
          周{{ weekday }}
        </span>
      </div>
      <div class="calendar-grid">
        <button
          v-for="(cell, index) in cells"
          :key="cell.day || `blank-${index}`"
          type="button"
          class="calendar-cell"
          :class="{
            'calendar-cell--blank': !cell.day,
            'calendar-cell--rest': cell.kind === 'rest',
            'calendar-cell--adjust': cell.kind === 'adjust_work',
          }"
          :data-day="cell.day || undefined"
          :disabled="!cell.day"
          @click="openEdit(cell.day)"
        >
          <template v-if="cell.day">
            <span class="calendar-day-number">
              {{ Number(cell.day.slice(8, 10)) }}
            </span>
            <BaseTag :color="KIND_COLOR[cell.kind]" size="sm">
              {{ KIND_LABEL[cell.kind] }}
            </BaseTag>
            <span v-if="cell.note" class="calendar-note">{{ cell.note }}</span>
          </template>
        </button>
      </div>
    </template>

    <BaseModal
      :visible="editVisible"
      title="编辑日期"
      :footer="false"
      @update:visible="!$event && (editVisible = false)"
    >
      <div class="day-form">
        <p class="day-form-date">{{ editingDay }}</p>
        <label class="kind-option">
          <input v-model="editKind" type="radio" value="work" />
          <span>工作日</span>
        </label>
        <label class="kind-option">
          <input v-model="editKind" type="radio" value="rest" />
          <span>休息日</span>
        </label>
        <label class="kind-option">
          <input v-model="editKind" type="radio" value="adjust_work" />
          <span>调休</span>
        </label>
        <FormTextarea v-model="editNote" label="备注" :rows="2" />
        <div class="day-form-actions">
          <BaseButton
            type="button"
            variant="secondary"
            size="sm"
            @click="editVisible = false"
          >
            取消
          </BaseButton>
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :disabled="saving"
            :loading="saving"
            @click="saveDay"
          >
            保存
          </BaseButton>
        </div>
      </div>
    </BaseModal>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.calendar-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.calendar-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.calendar-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.calendar-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.calendar-month {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--muted);
}

.calendar-month select {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.calendar-import {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
}

.import-button {
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg-2);
  font-size: 11px;
  cursor: pointer;
}

.import-button input {
  display: none;
}

.import-result {
  font-size: 11px;
  color: var(--fg-2);
}

.import-errors {
  margin: 3px 0 0;
  padding-left: 16px;
  color: var(--state-danger);
  font-size: 10.5px;
}

.calendar-error {
  font-size: 11px;
  color: var(--state-danger);
}

.calendar-weekdays,
.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.calendar-weekdays {
  font-size: 10.5px;
  color: var(--muted);
  text-align: center;
}

.calendar-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-height: 70px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg-2);
  text-align: left;
}

.calendar-cell:hover:not(:disabled) {
  border-color: var(--accent-border);
}

.calendar-cell--blank {
  border-color: transparent;
  background: transparent;
}

.calendar-cell--rest {
  background: var(--surface-2);
}

.calendar-cell--adjust {
  border-color: var(--warn-border);
}

.calendar-day-number {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--fg);
}

.calendar-note {
  overflow: hidden;
  max-width: 100%;
  font-size: 9.5px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.day-form-date {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
}

.kind-option {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--fg-2);
}

.day-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>
