下面是一个前端修复任务。请输出修改后的完整文件，每个文件一个块：<<<FILE path="相对路径">>>
整文件内容
<<<END>>>，不要输出其他内容，不要用 markdown 代码围栏包住文件内容。只允许输出下列文件。

# 修复说明
任务 PRJ-05D1 项目新建/编辑弹窗（规格 docs/specs/PRJ-05D.md 的 05D1 部分）。总管审核：只剩 2 个测试失败，请最小修改。

现象：ProjectFormDialog.spec.ts 的「create 模式必填校验：名称为空不提交」「create 模式日期校验：结束早于开始不提交」失败，createProject 被调用了 1 次，说明 submit() 里的校验没有拦住。
原因（总管核实）：组件用 script setup，测试通过 wrapper.vm 调用 defineExpose 暴露的 submit。script setup 组件暴露出去的对象会被 Vue 自动解包（proxyRefs），所以 submit 里写的 formRef.value 实际拿到的是 undefined，formRef.value?.validate() 直接得到 undefined；而下一行 if (!valid) return 只拦 false，undefined 不会被拦，于是继续提交。页面上点按钮时是在组件内部调用，没有这个问题，但校验逻辑必须在两种调用方式下都可靠。

修改要求：
1. ProjectFormDialog.vue 的 submit()：不要依赖「validate 返回 false」这一种结果。改为稳妥写法：先对必填项和日期先后做一次显式校验（名称 trim 后非空且 ≤100、PM 已选、描述 ≤2000、plan_start 与 plan_end 都有值时 plan_end 不得早于 plan_start，提示文案与现有 rules 完全一致），不通过就不提交；然后再调用表单校验显示字段错误（可用 try { await formRef.value?.validate() } catch { 不提交 }，并且 formRef.value 为空时也不能当作通过）。字段下方的错误提示仍由表单 rules 负责显示。不要改模板结构、props、emit 和接口调用。
2. 如需让测试同时验证错误文案，可以保留现有断言；已有用例名不得删除、不得修改已有用例的断言意图。
3. 不要改其他文件，不要用 any/@ts-ignore/v-html。


# 当前文件
### apps/web/src/views/projects/ProjectFormDialog.vue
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

async function submit(): Promise<void> {
  if (submitting.value) return;

  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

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