# PRJ-05D1 第 4 轮 frontend 原始回复（2026-12-16 03:30:25 北京时间）

```json
{"status":"DONE","files":["apps/web/src/views/projects/ProjectFormDialog.vue"],"needs":[],"concerns":[],"self_review":"已按任务要求最小修改 submit()：先做显式校验（名称 trim 非空且 ≤100、PM 已选、描述 ≤2000、plan_end 不早于 plan_start），不通过直接 return；随后用 try/catch 包裹 formRef.value?.validate()，formRef.value 为空或校验失败均不提交。未改模板结构、props、emit、接口调用，未引入 any/@ts-ignore/v-html，未改其他文件。"}
```
<<<FILE path="apps/web/src/views/projects/ProjectFormDialog.vue">>>
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProject,
  listMemberOptions,
  updateProject,
  type MemberOption,
  type ProjectCreatePayload,
  type ProjectDeliverable,
  type ProjectDetail,
  type ProjectDifficulty,
  type ProjectPriority,
  type ProjectUpdatePayload,
} from '../../api/projects';

type ProjectFormDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'saved', project: ProjectDetail): void;
  (e: 'cancel'): void;
};

interface ProjectFormState {
  name: string;
  description: string;
  difficulty: ProjectDifficulty;
  priority: ProjectPriority;
  pm_id: number | null;
  member_ids: number[];
  plan_start: string;
  plan_end: string;
  deliverablesText: string;
}

const props = withDefaults(
  defineProps<{
    mode: 'create' | 'edit';
    project?: ProjectDetail | null;
    modelValue?: boolean;
  }>(),
  {
    project: null,
    modelValue: true,
  },
);

const emit = defineEmits<ProjectFormDialogEmits>();

const DIFFICULTY_OPTIONS: Array<{
  label: string;
  value: ProjectDifficulty;
}> = [
  { label: 'S', value: 'S' },
  { label: 'M', value: 'M' },
  { label: 'L', value: 'L' },
  { label: 'XL', value: 'XL' },
];

const PRIORITY_OPTIONS: Array<{
  label: string;
  value: ProjectPriority;
}> = [
  { label: 'P0', value: 'P0' },
  { label: 'P1', value: 'P1' },
  { label: 'P2', value: 'P2' },
  { label: 'P3', value: 'P3' },
];

const visible = computed<boolean>({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const isEdit = computed(() => props.mode === 'edit');

const form = reactive<ProjectFormState>({
  name: '',
  description: '',
  difficulty: 'M',
  priority: 'P2',
  pm_id: null,
  member_ids: [],
  plan_start: '',
  plan_end: '',
  deliverablesText: '',
});

const formRef = ref<FormInstance>();
const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const submitting = ref(false);

const originalDeliverables = computed<ProjectDeliverable[]>(
  () => props.project?.deliverables ?? [],
);

const rules: FormRules = {
  name: [
    {
      validator: (_rule, value: unknown, callback) => {
        const name = typeof value === 'string' ? value.trim() : '';
        if (!name) {
          callback(new Error('请输入项目名称'));
          return;
        }
        if (name.length > 100) {
          callback(new Error('项目名称不能超过 100 字'));
          return;
        }
        callback();
      },
      trigger: 'blur',
    },
  ],
  pm_id: [
    {
      validator: (_rule, value: unknown, callback) => {
        if (value === null || value === undefined || value === '') {
          callback(new Error('请选择 PM'));
          return;
        }
        callback();
      },
      trigger: 'change',
    },
  ],
  description: [
    {
      validator: (_rule, value: unknown, callback) => {
        const description = typeof value === 'string' ? value : '';
        if (description.trim().length > 2000) {
          callback(new Error('描述不能超过 2000 字'));
          return;
        }
        callback();
      },
      trigger: 'blur',
    },
  ],
  plan_end: [
    {
      validator: (_rule, _value, callback) => {
        if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
          callback(new Error('结束日期不能早于开始日期'));
          return;
        }
        callback();
      },
      trigger: 'change',
    },
  ],
};

function toDifficulty(value: string): ProjectDifficulty {
  const found = DIFFICULTY_OPTIONS.find((option) => option.value === value);
  return found?.value ?? 'M';
}

function toPriority(value: string): ProjectPriority {
  const found = PRIORITY_OPTIONS.find((option) => option.value === value);
  return found?.value ?? 'P2';
}

function initForm(): void {
  if (isEdit.value && props.project) {
    form.name = props.project.name;
    form.description = props.project.description ?? '';
    form.difficulty = toDifficulty(props.project.difficulty);
    form.priority = toPriority(props.project.priority);
    form.pm_id = props.project.pm_id;
    form.member_ids = [];
    form.plan_start = props.project.plan_start ?? '';
    form.plan_end = props.project.plan_end ?? '';
    form.deliverablesText = (props.project.deliverables ?? [])
      .map((item) => item.text)
      .join('\n');
    return;
  }

  form.name = '';
  form.description = '';
  form.difficulty = 'M';
  form.priority = 'P2';
  form.pm_id = null;
  form.member_ids = [];
  form.plan_start = '';
  form.plan_end = '';
  form.deliverablesText = '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function loadMemberOptions(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause);
  } finally {
    memberOptionsLoading.value = false;
  }
}

watch(
  () => props.modelValue,
  (visibleValue) => {
    if (visibleValue) {
      initForm();
      void loadMemberOptions();
    }
  },
  { immediate: true },
);

watch(
  () => props.project,
  () => {
    if (props.modelValue) initForm();
  },
);

watch(
  () => props.mode,
  () => {
    if (props.modelValue) initForm();
  },
);

function splitDeliverableLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function submitCreate(): Promise<ProjectDetail> {
  const pmId = form.pm_id;
  if (pmId === null) {
    return Promise.reject(new Error('请选择 PM'));
  }

  const payload: ProjectCreatePayload = {
    name: form.name.trim(),
    ...(form.description.trim() ? { description: form.description.trim() } : {}),
    difficulty: form.difficulty,
    priority: form.priority,
    pm_id: pmId,
    ...(form.member_ids.length > 0 ? { member_ids: form.member_ids } : {}),
    deliverables: splitDeliverableLines(form.deliverablesText),
  };

  return createProject(payload);
}

function submitEdit(): Promise<ProjectDetail> {
  if (!props.project) {
    return Promise.reject(new Error('缺少项目数据'));
  }

  const pmId = form.pm_id;
  if (pmId === null) {
    return Promise.reject(new Error('请选择 PM'));
  }

  const lineTexts = splitDeliverableLines(form.deliverablesText);
  const deliverables: ProjectDeliverable[] = lineTexts.map((text) => {
    const existing = originalDeliverables.value.find(
      (item) => item.text === text,
    );
    return existing ? { text, done: existing.done } : { text, done: false };
  });

  const payload: ProjectUpdatePayload = {
    name: form.name.trim(),
    ...(form.description.trim() ? { description: form.description.trim() } : {}),
    difficulty: form.difficulty,
    priority: form.priority,
    pm_id: pmId,
    deliverables,
  };

  return updateProject(props.project.id, payload);
}

function validateFormExplicitly(): boolean {
  const name = form.name.trim();
  if (!name) {
    ElMessage.error('请输入项目名称');
    return false;
  }
  if (name.length > 100) {
    ElMessage.error('项目名称不能超过 100 字');
    return false;
  }

  if (form.pm_id === null || form.pm_id === undefined || form.pm_id === '') {
    ElMessage.error('请选择 PM');
    return false;
  }

  if (form.description.trim().length > 2000) {
    ElMessage.error('描述不能超过 2000 字');
    return false;
  }

  if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
    ElMessage.error('结束日期不能早于开始日期');
    return false;
  }

  return true;
}

async function submit(): Promise<void> {
  if (submitting.value) return;

  if (!validateFormExplicitly()) return;

  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  submitting.value = true;
  try {
    let saved: ProjectDetail;
    if (isEdit.value) {
      saved = await submitEdit();
    } else {
      saved = await submitCreate();
    }
    ElMessage.success(isEdit.value ? '项目已更新' : '项目已创建');
    emit('saved', saved);
    visible.value = false;
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function onCancel(): void {
  visible.value = false;
  emit('cancel');
}

defineExpose({ form, submit });
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑项目' : '新建项目'"
    width="640px"
    destroy-on-close
    :close-on-click-modal="false"
    class="project-form-dialog"
    data-testid="project-form-dialog"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @submit.prevent
    >
      <div class="project-form-grid">
        <el-form-item class="project-form-span-2" label="项目名称" prop="name" required>
          <el-input
            v-model="form.name"
            placeholder="请输入项目名称"
            maxlength="100"
            clearable
          />
        </el-form-item>

        <el-form-item class="project-form-span-2" label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入项目描述"
          />
        </el-form-item>

        <el-form-item label="难度" prop="difficulty">
          <el-select v-model="form.difficulty" class="project-form-full">
            <el-option
              v-for="option in DIFFICULTY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="优先级" prop="priority">
          <el-select v-model="form.priority" class="project-form-full">
            <el-option
              v-for="option in PRIORITY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="PM" prop="pm_id" required>
          <el-select
            v-model="form.pm_id"
            filterable
            placeholder="请选择 PM"
            :loading="memberOptionsLoading"
            class="project-form-full"
          >
            <el-option
              v-for="option in memberOptions"
              :key="option.id"
              :label="option.display_name"
              :value="option.id"
            />
            <template #empty>
              <span v-if="memberOptionsError">{{ memberOptionsError }}</span>
              <span v-else>暂无成员可选</span>
            </template>
          </el-select>
        </el-form-item>

        <el-form-item v-if="!isEdit" label="成员" prop="member_ids">
          <el-select
            v-model="form.member_ids"
            multiple
            clearable
            filterable
            placeholder="请选择成员"
            class="project-form-full"
          >
            <el-option
              v-for="option in memberOptions"
              :key="option.id"
              :label="option.display_name"
              :value="option.id"
            />
            <template #empty>
              <span v-if="memberOptionsError">{{ memberOptionsError }}</span>
              <span v-else>暂无成员可选</span>
            </template>
          </el-select>
        </el-form-item>

        <el-form-item label="计划开始" prop="plan_start">
          <el-date-picker
            v-model="form.plan_start"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择开始日期"
            class="project-form-full"
          />
        </el-form-item>

        <el-form-item label="计划结束" prop="plan_end">
          <el-date-picker
            v-model="form.plan_end"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择结束日期"
            class="project-form-full"
          />
        </el-form-item>

        <el-form-item class="project-form-span-2" label="交付物" prop="deliverablesText">
          <el-input
            v-model="form.deliverablesText"
            type="textarea"
            :rows="4"
            placeholder="每行一个交付物"
          />
        </el-form-item>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="onCancel">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.project-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: var(--space-4);
}

.project-form-span-2 {
  grid-column: span 2;
}

.project-form-full {
  width: 100%;
}

@media (max-width: 720px) {
  .project-form-grid {
    grid-template-columns: 1fr;
  }

  .project-form-span-2 {
    grid-column: span 1;
  }
}
</style>
<<<END>>>