<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import { usePermission } from '../../composables/usePermission';

const props = defineProps<{
  status: string;
  progress: number;
}>();

const emit = defineEmits<{
  progress: [];
  block: [];
  submit: [];
  cancel: [];
}>();

const { hasPermission } = usePermission();
const canEdit = computed(() => hasPermission('task.create'));

const canProgress = computed(
  () => canEdit.value && (props.status === 'active' || props.status === 'blocked'),
);
const canBlock = computed(() => canEdit.value && props.status === 'active');
const canSubmit = computed(
  () =>
    canEdit.value &&
    (props.status === 'active' || props.status === 'blocked') &&
    props.progress >= 100,
);
const canCancel = computed(
  () =>
    canEdit.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(props.status),
);

const hasAny = computed(
  () => canProgress.value || canBlock.value || canSubmit.value || canCancel.value,
);
</script>

<template>
  <div v-if="hasAny" class="status-actions">
    <BaseButton
      v-if="canProgress"
      type="button"
      variant="secondary"
      size="sm"
      @click="emit('progress')"
    >
      更新进度
    </BaseButton>
    <BaseButton
      v-if="canBlock"
      type="button"
      variant="secondary"
      size="sm"
      @click="emit('block')"
    >
      阻塞
    </BaseButton>
    <BaseButton
      v-if="canSubmit"
      type="button"
      variant="primary"
      size="sm"
      @click="emit('submit')"
    >
      提交验收
    </BaseButton>
    <BaseButton
      v-if="canCancel"
      type="button"
      variant="danger"
      size="sm"
      @click="emit('cancel')"
    >
      取消任务
    </BaseButton>
  </div>
</template>

<style scoped>
.status-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
</style>
