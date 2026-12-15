<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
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

const now = new Date();
const month = ref(now.toISOString().slice(0, 7));
const days = ref<CalendarDay[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const importResult = ref<CalendarCsvImportResult | null>(null);
const importError = ref('');
const editVisible = ref(false);
const editingDay = ref<string | null>(null);
const editKind = ref<CalendarKind>('work');
const editNote = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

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
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    const msg = messageOf(cause);
    error.value = msg;
    ElMessage.error(msg);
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
    ElMessage.success(`导入 ${importResult.value.imported} 条`);
    await load();
  } catch (cause) {
    importError.value = messageOf(cause);
    ElMessage.error(importError.value);
  } finally {
    saving.value = false;
    input.value = '';
  }
}

function triggerFileSelect(): void {
  fileInput.value?.click();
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
      <div class="calendar-toolbar">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          :clearable="false"
          size="small"
          @change="load"
        />
        <input
          ref="fileInput"
          type="file"
          accept=".csv"
          style="display: none"
          @change="handleFile"
        >
        <el-button size="small" :loading="saving" @click="triggerFileSelect">
          导入 CSV
        </el-button>
      </div>
    </header>

    <div v-if="importResult" class="import-result">
      <el-alert
        v-if="importResult.errors.length > 0"
        type="warning"
        :closable="false"
        show-icon
      >
        <template #title>
          <ul class="import-errors">
            <li v-for="item in importResult.errors" :key="item.line">
              第 {{ item.line }} 行：{{ item.message }}
            </li>
          </ul>
        </template>
      </el-alert>
      <p v-else class="import-summary">导入 {{ importResult.imported }} 条</p>
    </div>

    <el-alert
      v-if="importError"
      type="error"
      :title="importError"
      show-icon
      class="calendar-error"
    />

    <el-skeleton v-if="loading" :rows="8" animated class="calendar-skeleton" />

    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="!hasData" description="暂无日历数据" />

    <template v-else>
      <div class="calendar-weekdays">
        <span v-for="weekday in ['一', '二', '三', '四', '五', '六', '日']" :key="weekday">
          周{{ weekday }}
        </span>
      </div>
      <div class="calendar-grid">
        <div
          v-for="(cell, index) in cells"
          :key="cell.day || `blank-${index}`"
          class="calendar-cell"
          :class="{
            'calendar-cell--blank': !cell.day,
            'calendar-cell--rest': cell.kind === 'rest',
            'calendar-cell--adjust': cell.kind === 'adjust_work',
          }"
          :data-day="cell.day || undefined"
          role="button"
          :tabindex="cell.day ? 0 : -1"
          @click="openEdit(cell.day)"
          @keydown.enter="openEdit(cell.day)"
        >
          <template v-if="cell.day">
            <span class="calendar-day-number">
              {{ Number(cell.day.slice(8, 10)) }}
            </span>
            <el-tag
              :type="cell.kind === 'work' ? 'success' : cell.kind === 'rest' ? 'info' : 'warning'"
              size="small"
              disable-transitions
            >
              {{ KIND_LABEL[cell.kind] }}
            </el-tag>
            <span v-if="cell.note" class="calendar-note">{{ cell.note }}</span>
          </template>
        </div>
      </div>
    </template>

    <el-dialog
      v-model="editVisible"
      title="编辑日期"
      width="360px"
      append-to-body
    >
      <div class="day-form">
        <p class="day-form-date">{{ editingDay }}</p>
        <el-radio-group v-model="editKind">
          <el-radio value="work">工作日</el-radio>
          <el-radio value="rest">休息日</el-radio>
          <el-radio value="adjust_work">调休</el-radio>
        </el-radio-group>
        <el-input
          v-model="editNote"
          type="textarea"
          :rows="2"
          placeholder="备注（可选）"
        />
        <div class="day-form-actions">
          <el-button size="small" @click="editVisible = false">取消</el-button>
          <el-button
            type="primary"
            size="small"
            :loading="saving"
            @click="saveDay"
          >
            保存
          </el-button>
        </div>
      </div>
    </el-dialog>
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
  flex-wrap: wrap;
}

.calendar-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.calendar-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.calendar-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.import-result {
  font-size: 11px;
}

.import-errors {
  margin: 0;
  padding-left: 16px;
  color: var(--state-warn);
  font-size: 10.5px;
  list-style: disc;
}

.import-summary {
  color: var(--fg-2);
}

.calendar-error {
  margin-top: 4px;
}

.calendar-skeleton {
  padding: var(--space-3);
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
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease);
}

.calendar-cell:hover:not(.calendar-cell--blank) {
  border-color: var(--accent-border);
}

.calendar-cell:focus-visible {
  outline: var(--focus);
  outline-offset: 2px;
}

.calendar-cell--blank {
  border-color: transparent;
  background: transparent;
  cursor: default;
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

.day-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>
