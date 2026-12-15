<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import DodEditor, { type DodItem } from '../components/tasks/DodEditor.vue';
import MonthAlloc, { type MonthAllocItem } from '../components/tasks/MonthAlloc.vue';
import { ApiError } from '../api/client';
import { createTask, listOwnerOptions, type TaskOwnerOption } from '../api/tasks';
import { listProjectOptions, type ProjectOption } from '../api/projects';
import { listWorkTypeOptions, type WorkType } from '../api/work-types';
import { useSessionStore } from '../stores/session';

const router = useRouter();
const route = useRoute();
const sessionStore = useSessionStore();

const title = ref('');
const workTypeCode = ref('');
const priority = ref('P2');
const ownerId = ref<number | ''>('');
const dateRange = ref<[string, string] | null>(null);
const planDays = ref(1);
const description = ref('');
const dod = ref<DodItem[]>([]);
const allocs = ref<MonthAllocItem[]>([]);
const submitAttempted = ref(false);

const workTypes = ref<WorkType[]>([]);
const ownerOptions = ref<TaskOwnerOption[]>([]);
const typesLoading = ref(true);
const typesError = ref('');
const ownersLoading = ref(true);
const ownersError = ref('');
const forbidden = ref(false);
const submitting = ref(false);
const submitError = ref('');

const projectOptions = ref<ProjectOption[]>([]);
const projectId = ref<number | ''>('');
const projectOptionsLoaded = ref(false);

const priorityOptions = [
  { value: 'P0', label: 'P0' },
  { value: 'P1', label: 'P1' },
  { value: 'P2', label: 'P2' },
  { value: 'P3', label: 'P3' },
];

const selectedType = computed(
  () => workTypes.value.find((item) => item.code === workTypeCode.value) ?? null,
);

const isCategoryA = computed(() => selectedType.value?.category === 'A');
const showProjectSelect = computed(
  () =>
    isCategoryA.value &&
    projectOptionsLoaded.value &&
    projectOptions.value.length > 0,
);

const startDate = computed(() => dateRange.value?.[0] ?? '');
const dueDate = computed(() => dateRange.value?.[1] ?? '');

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

const fieldErrors = computed<Record<string, string>>(() => {
  if (!submitAttempted.value) {
    return {};
  }
  return {
    title: title.value.trim().length > 0 ? '' : '该字段为必填项',
    workType: selectedType.value !== null ? '' : '该字段为必填项',
    owner: ownerId.value !== '' ? '' : '该字段为必填项',
    dateRange:
      startDate.value.length > 0 && dueDate.value.length > 0 ? '' : '该字段为必填项',
    planDays: Number(planDays.value) > 0 ? '' : '该字段为必填项',
  };
});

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

async function loadProjectOptions(): Promise<void> {
  if (!sessionStore.hasPermission('project.view')) {
    projectOptionsLoaded.value = false;
    return;
  }
  try {
    projectOptions.value = await listProjectOptions();
    projectOptionsLoaded.value = true;
    applyProjectIdFromQuery();
  } catch {
    projectOptions.value = [];
    projectOptionsLoaded.value = false;
  }
}

function applyProjectIdFromQuery(): void {
  const raw = route.query.project_id;
  if (typeof raw !== 'string' || raw === '') return;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) return;
  if (projectOptions.value.some((item) => item.id === parsed)) {
    projectId.value = parsed;
  }
}

async function loadOptions(): Promise<void> {
  await Promise.all([loadTypes(), loadOwners(), loadProjectOptions()]);
}

function onTypeChange(value: string): void {
  workTypeCode.value = value;
  const type = selectedType.value;
  if (!type) return;
  planDays.value = type.defaultDays;
  dod.value = type.dodTemplate.map((item) => ({ ...item }));
  if (type.category !== 'A') {
    projectId.value = '';
  }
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

watch(dateRange, () => {
  onDatesChange();
});

async function submit(): Promise<void> {
  submitAttempted.value = true;
  if (!canSubmit.value || !selectedType.value) {
    return;
  }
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
      ...(projectId.value !== '' ? { project_id: Number(projectId.value) } : {}),
    });
    ElMessage.success('创建成功');
    await router.push(`/tasks/${task.id}`);
  } catch (cause) {
    const errorMessage = messageOf(cause);
    submitError.value = errorMessage;
    ElMessage.error(errorMessage);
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
      <el-button @click="router.back()">返回</el-button>
    </header>

    <el-skeleton v-if="typesLoading || ownersLoading" :rows="6" animated />
    <el-empty v-else-if="forbidden" description="没有获取工作类型的权限" />
    <div v-else-if="typesError || ownersError" class="new-task-load-error">
      <el-alert type="error" :title="typesError || ownersError" :closable="false" />
      <el-button @click="loadOptions">重试</el-button>
    </div>
    <el-empty v-else-if="workTypes.length === 0" description="暂无可选工作类型" />
    <el-empty v-else-if="ownerOptions.length === 0" description="暂无可选负责人" />

    <el-form v-else label-position="top" class="new-task-form" @submit.prevent="submit">
      <div class="new-task-grid">
        <el-form-item
          label="任务标题"
          required
          :error="fieldErrors.title || ''"
          data-testid="task-title-item"
        >
          <el-input v-model="title" placeholder="请输入任务标题" />
        </el-form-item>

        <el-form-item
          label="工作类型"
          required
          :error="fieldErrors.workType || ''"
        >
          <el-select v-model="workTypeCode" style="width: 100%" @change="onTypeChange">
            <el-option
              v-for="item in workTypes"
              :key="item.code"
              :label="`${item.name}（${item.code}）`"
              :value="item.code"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="优先级" required>
          <el-select v-model="priority" style="width: 100%">
            <el-option
              v-for="option in priorityOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item
          label="负责人"
          required
          :error="fieldErrors.owner || ''"
        >
          <el-select v-model="ownerId" style="width: 100%">
            <el-option
              v-for="item in ownerOptions"
              :key="item.id"
              :label="ownerLabel(item)"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item
          v-if="showProjectSelect"
          label="所属项目（可选）"
        >
          <el-select v-model="projectId" style="width: 100%" clearable>
            <el-option
              label="不挂项目"
              :value="''"
            />
            <el-option
              v-for="item in projectOptions"
              :key="item.id"
              :label="`${item.code} ${item.name}`"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item
          label="起止日期"
          required
          :error="fieldErrors.dateRange || ''"
        >
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始日期"
            end-placeholder="截止日期"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item
          label="计划人天"
          required
          :error="fieldErrors.planDays || ''"
        >
          <el-input-number
            v-model="planDays"
            :min="1"
            :step="1"
            :precision="0"
            style="width: 100%"
          />
        </el-form-item>
      </div>

      <p v-if="selectedType" class="new-task-type-hint">
        固定分值 {{ selectedType.fixedPoints }} · 默认人天 {{ selectedType.defaultDays }}
      </p>

      <el-form-item label="任务描述">
        <el-input v-model="description" type="textarea" :rows="3" />
      </el-form-item>

      <DodEditor v-model="dod" :template="selectedType?.dodTemplate ?? []" />
      <p v-if="dodInvalid" class="new-task-hint">请先完善 DoD 验收标准</p>

      <MonthAlloc
        v-if="isCrossMonth"
        v-model="allocs"
        :total-days="Number(planDays)"
        :start-date="startDate"
        :due-date="dueDate"
      />

      <el-alert
        v-if="submitError"
        type="error"
        :title="submitError"
        :closable="false"
        class="new-task-submit-error"
      />

      <div class="new-task-footer">
        <el-button
          type="primary"
          native-type="submit"
          :loading="submitting"
          :disabled="submitting"
          @click="submitAttempted = true"
        >
          创建任务
        </el-button>
      </div>
    </el-form>
  </section>
</template>

<style scoped>
.new-task {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.new-task-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-2);
}

.new-task-head h1 {
  font-size: var(--text-xl);
  font-weight: 600;
}

.new-task-subtitle {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--muted);
}

.new-task-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.new-task-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.new-task-type-hint {
  font-size: var(--text-xs);
  color: var(--muted);
}

.new-task-hint {
  font-size: var(--text-xs);
  color: var(--state-warn);
}

.new-task-load-error {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.new-task-submit-error {
  margin-top: var(--space-2);
}

.new-task-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
