<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import DateRangePicker from '../components/form/DateRangePicker.vue';
import FormInput from '../components/form/FormInput.vue';
import FormSelect from '../components/form/FormSelect.vue';
import FormTextarea from '../components/form/FormTextarea.vue';
import DodEditor, { type DodItem } from '../components/tasks/DodEditor.vue';
import MonthAlloc, { type MonthAllocItem } from '../components/tasks/MonthAlloc.vue';
import { ApiError } from '../api/client';
import { createTask, listOwnerOptions, type TaskOwnerOption } from '../api/tasks';
import { listWorkTypeOptions, type WorkType } from '../api/work-types';
import { useSessionStore } from '../stores/session';

const router = useRouter();
const sessionStore = useSessionStore();

const title = ref('');
const workTypeCode = ref('');
const priority = ref('P2');
const ownerId = ref<number | ''>('');
const startDate = ref('');
const dueDate = ref('');
const planDays = ref(1);
const description = ref('');
const dod = ref<DodItem[]>([]);
const allocs = ref<MonthAllocItem[]>([]);

const workTypes = ref<WorkType[]>([]);
const ownerOptions = ref<TaskOwnerOption[]>([]);
const typesLoading = ref(true);
const typesError = ref('');
const ownersLoading = ref(true);
const ownersError = ref('');
const forbidden = ref(false);
const submitting = ref(false);
const submitError = ref('');

const priorityOptions = [
  { value: 'P0', label: 'P0' },
  { value: 'P1', label: 'P1' },
  { value: 'P2', label: 'P2' },
  { value: 'P3', label: 'P3' },
];

const selectedType = computed(
  () => workTypes.value.find((item) => item.code === workTypeCode.value) ?? null,
);

const months = computed<string[]>(() => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate.value) || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate.value)) {
    return [];
  }
  if (startDate.value > dueDate.value) {
    return [];
  }
  const result: string[] = [];
  let year = Number(startDate.value.slice(0, 4));
  let month = Number(startDate.value.slice(5, 7));
  const endYear = Number(dueDate.value.slice(0, 4));
  const endMonth = Number(dueDate.value.slice(5, 7));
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

const isCrossMonth = computed(() => months.value.length > 1);
const allocTotal = computed(() =>
  allocs.value.reduce((sum, item) => sum + Number(item.planDays || 0), 0),
);
const allocInvalid = computed(
  () =>
    isCrossMonth.value &&
    Math.abs(allocTotal.value - Number(planDays.value || 0)) > 1e-9,
);

const dodInvalid = computed(
  () =>
    dod.value.length === 0 ||
    dod.value.some(
      (item) =>
        !item.deliverable.trim() || !item.criteria.trim() || !item.evidenceReq.trim(),
    ),
);

const canSubmit = computed(
  () =>
    title.value.trim().length > 0 &&
    selectedType.value !== null &&
    ownerId.value !== '' &&
    startDate.value.length > 0 &&
    dueDate.value.length > 0 &&
    Number(planDays.value) > 0 &&
    !dodInvalid.value &&
    !allocInvalid.value &&
    !submitting.value,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '请求失败，请稍后重试';
}

function ownerLabel(owner: TaskOwnerOption): string {
  return owner.orgUnitName ? `${owner.displayName}（${owner.orgUnitName}）` : owner.displayName;
}

function setDefaultOwner(): void {
  const currentUserId = sessionStore.user?.id;
  if (currentUserId && ownerOptions.value.some((item) => item.id === currentUserId)) {
    ownerId.value = currentUserId;
    return;
  }
  ownerId.value = ownerOptions.value[0]?.id ?? '';
}

async function loadTypes(): Promise<void> {
  typesLoading.value = true;
  typesError.value = '';
  forbidden.value = false;
  try {
    workTypes.value = await listWorkTypeOptions();
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      typesError.value = messageOf(cause);
    }
  } finally {
    typesLoading.value = false;
  }
}

async function loadOwners(): Promise<void> {
  ownersLoading.value = true;
  ownersError.value = '';
  try {
    ownerOptions.value = await listOwnerOptions();
    setDefaultOwner();
  } catch (cause) {
    ownersError.value = messageOf(cause);
  } finally {
    ownersLoading.value = false;
  }
}

async function loadOptions(): Promise<void> {
  await Promise.all([loadTypes(), loadOwners()]);
}

function onTypeChange(value: string | number): void {
  workTypeCode.value = String(value);
  const type = selectedType.value;
  if (!type) return;
  planDays.value = type.defaultDays;
  dod.value = type.dodTemplate.map((item) => ({ ...item }));
}

function onOwnerChange(value: string | number): void {
  ownerId.value = typeof value === 'number' ? value : '';
}

function onDatesChange(): void {
  if (!isCrossMonth.value) {
    allocs.value = [];
    return;
  }
  allocs.value = months.value.map((month) => ({
    month,
    planDays: allocs.value.find((item) => item.month === month)?.planDays ?? 0,
  }));
}

function onStartDateChange(value: string): void {
  startDate.value = value;
  onDatesChange();
}

function onEndDateChange(value: string): void {
  dueDate.value = value;
  onDatesChange();
}

async function submit(): Promise<void> {
  if (!canSubmit.value || !selectedType.value) return;
  const ownerIdValue = ownerId.value;
  if (ownerIdValue === '') {
    submitError.value = '请选择负责人';
    return;
  }
  submitting.value = true;
  submitError.value = '';
  try {
    const task = await createTask({
      title: title.value.trim(),
      category: selectedType.value.category,
      workTypeCode: selectedType.value.code,
      priority: priority.value,
      ownerId: ownerIdValue,
      startDate: startDate.value,
      dueDate: dueDate.value,
      planDays: Number(planDays.value),
      dod: dod.value,
      isCrossMonth: isCrossMonth.value,
      ...(isCrossMonth.value ? { monthAllocs: allocs.value } : {}),
    });
    await router.push(`/tasks/${task.id}`);
  } catch (cause) {
    submitError.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

onMounted(loadOptions);
</script>

<template>
  <section class="new-task">
    <header class="new-task-head">
      <div>
        <h1>新建任务</h1>
        <p class="new-task-subtitle">填写任务信息与 DoD 验收标准</p>
      </div>
      <BaseButton type="button" variant="ghost" size="sm" @click="router.back()">
        返回
      </BaseButton>
    </header>

    <BaseLoading v-if="typesLoading || ownersLoading" text="选项加载中..." />
    <BaseEmpty v-else-if="forbidden" description="没有获取工作类型的权限" />
    <BaseError
      v-else-if="typesError || ownersError"
      retryable
      :description="typesError || ownersError"
      @retry="loadOptions"
    />
    <BaseEmpty v-else-if="workTypes.length === 0" description="暂无可选工作类型" />
    <BaseEmpty v-else-if="ownerOptions.length === 0" description="暂无可选负责人" />

    <form v-else class="new-task-form" @submit.prevent="submit">
      <div class="new-task-grid">
        <FormInput v-model="title" label="任务标题" required placeholder="请输入任务标题" />
        <FormSelect
          :model-value="workTypeCode"
          label="工作类型"
          required
          :options="workTypes.map((item) => ({ value: item.code, label: `${item.name}（${item.code}）` }))"
          @update:model-value="onTypeChange"
        />
        <FormSelect v-model="priority" label="优先级" required :options="priorityOptions" />
        <FormSelect
          :model-value="ownerId"
          label="负责人"
          required
          :options="ownerOptions.map((item) => ({ value: item.id, label: ownerLabel(item) }))"
          @update:model-value="onOwnerChange"
        />
        <DateRangePicker
          :start="startDate"
          :end="dueDate"
          required
          @update:start="onStartDateChange"
          @update:end="onEndDateChange"
        />
        <FormInput
          :model-value="String(planDays)"
          type="number"
          label="计划人天"
          required
          @update:model-value="planDays = Number($event)"
        />
      </div>

      <p v-if="selectedType" class="new-task-type-hint">
        固定分值 {{ selectedType.fixedPoints }} · 默认人天 {{ selectedType.defaultDays }}
      </p>

      <FormTextarea v-model="description" label="任务描述" :rows="3" />

      <DodEditor v-model="dod" :template="selectedType?.dodTemplate ?? []" />
      <p v-if="dodInvalid" class="new-task-hint">请先完善 DoD 验收标准</p>

      <MonthAlloc
        v-if="isCrossMonth"
        v-model="allocs"
        :total-days="Number(planDays)"
        :start-date="startDate"
        :due-date="dueDate"
      />

      <p v-if="submitError" class="new-task-error" role="alert">{{ submitError }}</p>

      <div class="new-task-footer">
        <BaseButton type="submit" variant="primary" :loading="submitting" :disabled="!canSubmit">
          创建任务
        </BaseButton>
      </div>
    </form>
  </section>
</template>

<style scoped>
.new-task {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.new-task-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.new-task-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.new-task-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.new-task-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.new-task-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.new-task-type-hint {
  font-size: 10.5px;
  color: var(--muted);
}

.new-task-hint {
  font-size: 10.5px;
  color: var(--state-warn);
}

.new-task-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.new-task-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
