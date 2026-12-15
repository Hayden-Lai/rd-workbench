<script setup lang="ts">
import { computed, ref, watch } from 'vue';

interface AdjustTask {
  id: number;
  title: string;
  startDate: string;
  dueDate: string;
}

type GanttAdjustDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirm', payload: { reason: string }): void;
  (e: 'cancel'): void;
};

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    task: AdjustTask | null;
    mode: 'adjust' | 'request';
    newStartDate: string;
    newDueDate: string;
    submitting?: boolean;
  }>(),
  {
    modelValue: false,
    task: null,
    mode: 'request',
    newStartDate: '',
    newDueDate: '',
    submitting: false,
  },
);

const emit = defineEmits<GanttAdjustDialogEmits>();

const reason = ref('');
const error = ref('');

const reasonRemaining = computed(() =>
  Math.max(0, 20 - reason.value.trim().length),
);

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      reason.value = '';
      error.value = '';
    }
  },
);

function handleClose(): void {
  error.value = '';
  emit('update:modelValue', false);
  emit('cancel');
}

function handleConfirm(): void {
  if (props.submitting || reasonRemaining.value > 0) return;
  emit('confirm', { reason: reason.value.trim() });
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    :title="mode === 'adjust' ? '调整周期' : '申请周期变更'"
    width="480px"
    append-to-body
    @update:model-value="handleClose"
  >
    <div class="gantt-adjust-info">
      <p><strong>任务：</strong>{{ task?.title }}</p>
      <p><strong>原周期：</strong>{{ task?.startDate }} ~ {{ task?.dueDate }}</p>
      <p><strong>新周期：</strong>{{ newStartDate }} ~ {{ newDueDate }}</p>
    </div>
    <el-form label-position="top">
      <el-form-item label="原因">
        <el-input
          v-model="reason"
          type="textarea"
          :rows="3"
          maxlength="2000"
          placeholder="请填写调整原因（至少 20 字）"
        />
      </el-form-item>
    </el-form>
    <p v-if="reasonRemaining > 0" class="gantt-dialog-hint">
      还需 {{ reasonRemaining }} 字
    </p>
    <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button size="small" @click="handleClose">取消</el-button>
      <el-button
        size="small"
        type="primary"
        :loading="submitting"
        :disabled="reasonRemaining > 0 || submitting"
        @click="handleConfirm"
      >
        {{ mode === 'adjust' ? '确认调整' : '提交申请' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.gantt-adjust-info {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.gantt-adjust-info p {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.gantt-dialog-hint {
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.gantt-dialog-error {
  margin: var(--space-2) 0 0;
  font-size: var(--text-sm);
  color: var(--state-danger);
}
</style>
