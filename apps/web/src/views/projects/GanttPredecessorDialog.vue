<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ProjectGanttTask } from '../../api/projects';

type GanttPredecessorDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (
    e: 'saved',
    payload: { predecessorTaskId: number; lagDays: number },
  ): void;
  (e: 'cleared'): void;
};

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    projectId: string | number;
    task: ProjectGanttTask | null;
    tasks: ProjectGanttTask[];
    submitting?: boolean;
  }>(),
  {
    modelValue: false,
    task: null,
    tasks: () => [],
    submitting: false,
  },
);

const emit = defineEmits<GanttPredecessorDialogEmits>();

const predecessorTaskId = ref<number | null>(null);
const lagDays = ref(0);
const error = ref('');

const availableTasks = computed(() =>
  props.tasks.filter(
    (item) => item.id !== props.task?.id && item.status !== 'cancelled',
  ),
);

const availableTaskIds = computed(() =>
  availableTasks.value.map((item) => item.id),
);

function initFromTask(): void {
  error.value = '';
  const current = props.task;
  if (!current) {
    predecessorTaskId.value = null;
    lagDays.value = 0;
    return;
  }

  predecessorTaskId.value = current.predecessor_task_id;
  lagDays.value = Math.min(
    5,
    Math.max(0, current.predecessor_lag_days),
  );
}

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) initFromTask();
  },
);

function handleClose(): void {
  error.value = '';
  emit('update:modelValue', false);
}

function handleSave(): void {
  if (props.submitting || predecessorTaskId.value === null) return;
  emit('saved', {
    predecessorTaskId: predecessorTaskId.value,
    lagDays: lagDays.value,
  });
}

function handleClear(): void {
  if (props.submitting) return;
  emit('cleared');
}

function setPredecessorTaskId(id: number | null): void {
  predecessorTaskId.value = id;
}

defineExpose({
  availableTaskIds,
  setPredecessorTaskId,
});
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="设置前置任务"
    width="480px"
    append-to-body
    @update:model-value="handleClose"
  >
    <el-form label-position="top">
      <el-form-item label="前置任务">
        <el-select
          v-model="predecessorTaskId"
          placeholder="选择前置任务（可选）"
          clearable
          :teleported="false"
          style="width: 100%"
        >
          <el-option
            v-for="option in availableTasks"
            :key="option.id"
            :label="`${option.task_no} · ${option.title}`"
            :value="option.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="predecessorTaskId" label="延期天数（0-5）">
        <el-input-number
          v-model="lagDays"
          :min="0"
          :max="5"
          :step="1"
          step-strictly
        />
      </el-form-item>
    </el-form>
    <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button
        v-if="task?.predecessor_task_id"
        size="small"
        type="danger"
        :disabled="submitting"
        @click="handleClear"
      >
        清除前置
      </el-button>
      <el-button size="small" @click="handleClose">取消</el-button>
      <el-button
        size="small"
        type="primary"
        :loading="submitting"
        :disabled="!predecessorTaskId || submitting"
        @click="handleSave"
      >
        保存
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.gantt-dialog-error {
  margin: var(--space-2) 0 0;
  font-size: var(--text-sm);
  color: var(--state-danger);
}
</style>
