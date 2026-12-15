<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  cancelProject,
  completeProject,
  pauseProject,
  reopenProject,
  resumeProject,
  type ProjectDetail,
  type ProjectStatusResult,
} from '../../api/projects';

type StatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

type ProjectStatusDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'done', result?: ProjectStatusResult): void;
  (e: 'cancel'): void;
};

const props = withDefaults(
  defineProps<{
    action: StatusAction;
    project: ProjectDetail;
    modelValue?: boolean;
  }>(),
  {
    modelValue: true,
  },
);

const emit = defineEmits<ProjectStatusDialogEmits>();

const TITLES: Record<StatusAction, string> = {
  pause: '暂停项目',
  resume: '恢复项目',
  complete: '完成项目',
  reopen: '重新打开项目',
  cancel: '取消项目',
};

const SUCCESS_MESSAGES: Record<StatusAction, string> = {
  pause: '项目已暂停',
  resume: '项目已恢复',
  complete: '项目已完成',
  reopen: '项目已重新打开',
  cancel: '项目已取消',
};

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const actionTitle = computed(() => TITLES[props.action]);
const reasonRequired = computed(() => props.action !== 'complete');
const reasonLabel = computed(() =>
  props.action === 'complete' ? '完成原因（选填）' : '原因',
);
const reasonPlaceholder = computed(() =>
  props.action === 'complete' ? '默认：项目完成' : '请输入原因',
);

const reason = ref('');
const reasonError = ref('');
const submitting = ref(false);
const manualAdjustVisible = ref(false);
const manualAdjustIds = ref<number[]>([]);
const manualAdjustResult = ref<ProjectStatusResult | null>(null);

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function resetDialog(): void {
  reason.value = '';
  reasonError.value = '';
  submitting.value = false;
  manualAdjustVisible.value = false;
  manualAdjustIds.value = [];
  manualAdjustResult.value = null;
}

watch(
  () => props.modelValue,
  (value) => {
    if (value) resetDialog();
  },
  { immediate: true },
);

watch(
  () => props.action,
  () => {
    if (props.modelValue) resetDialog();
  },
);

function validateReason(): boolean {
  const value = reason.value.trim();
  if (reasonRequired.value && value.length < 2) {
    reasonError.value = '必须填写原因';
    return false;
  }
  if (value.length > 500) {
    reasonError.value = '原因不能超过 500 字';
    return false;
  }
  reasonError.value = '';
  return true;
}

async function submit(): Promise<void> {
  if (submitting.value) return;
  if (!validateReason()) return;

  const trimmedReason = reason.value.trim() || '项目完成';
  submitting.value = true;
  reasonError.value = '';

  try {
    if (props.action === 'pause') {
      await pauseProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.pause);
      return;
    }

    if (props.action === 'complete') {
      await completeProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.complete);
      return;
    }

    if (props.action === 'reopen') {
      await reopenProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.reopen);
      return;
    }

    if (props.action === 'resume') {
      const result = await resumeProject(props.project.id, trimmedReason);
      if (result.needs_manual_adjust && result.needs_manual_adjust.length > 0) {
        manualAdjustIds.value = result.needs_manual_adjust;
        manualAdjustResult.value = result;
        manualAdjustVisible.value = true;
        return;
      }
      emit('done', result);
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.resume);
      return;
    }

    const result = await cancelProject(props.project.id, trimmedReason);
    emit('done', result);
    visible.value = false;
    ElMessage.success(SUCCESS_MESSAGES.cancel);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function closeManualAdjust(): void {
  const result = manualAdjustResult.value;
  manualAdjustVisible.value = false;
  manualAdjustIds.value = [];
  manualAdjustResult.value = null;
  if (!result) return;
  emit('done', result);
  visible.value = false;
}

function onCancel(): void {
  visible.value = false;
  emit('cancel');
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="actionTitle"
    width="480px"
    destroy-on-close
    :close-on-click-modal="false"
    class="project-status-dialog"
    data-testid="project-status-dialog"
    @closed="resetDialog"
  >
    <template v-if="!manualAdjustVisible">
      <el-form label-position="top" @submit.prevent>
        <el-form-item :label="reasonLabel" :required="reasonRequired">
          <el-input
            v-model="reason"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            :placeholder="reasonPlaceholder"
          />
        </el-form-item>
      </el-form>
      <p v-if="reasonError" class="project-status-error" role="alert">
        {{ reasonError }}
      </p>
    </template>

    <div v-else class="project-status-manual">
      <p class="project-status-manual-title">
        以下任务跨月或已到期，请手动调整周期
      </p>
      <ul class="project-status-manual-list">
        <li v-for="id in manualAdjustIds" :key="id">任务 #{{ id }}</li>
      </ul>
    </div>

    <template #footer>
      <template v-if="!manualAdjustVisible">
        <el-button @click="onCancel">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">
          确定
        </el-button>
      </template>
      <template v-else>
        <el-button type="primary" @click="closeManualAdjust">
          知道了
        </el-button>
      </template>
    </template>
  </el-dialog>
</template>

<style scoped>
.project-status-error {
  margin: var(--space-2) 0 0;
  color: var(--state-danger);
  font-size: var(--text-sm);
}

.project-status-manual {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.project-status-manual-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-manual-list {
  margin: 0;
  padding-left: 1.2em;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: var(--text-sm);
  color: var(--fg);
}
</style>
