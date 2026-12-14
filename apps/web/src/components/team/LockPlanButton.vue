<script setup lang="ts">
import BaseButton from '../base/BaseButton.vue';

withDefaults(
  defineProps<{
    disabled?: boolean;
    blockingReasons?: string[];
    loading?: boolean;
    memberName?: string;
  }>(),
  { disabled: false, blockingReasons: () => [], loading: false, memberName: '' },
);

const emit = defineEmits<{
  lock: [];
}>();
</script>

<template>
  <div class="lock-plan">
    <BaseButton
      type="button"
      variant="primary"
      size="sm"
      :disabled="disabled"
      :loading="loading"
      @click="emit('lock')"
    >
      {{ memberName ? `锁定计划（${memberName}）` : '锁定计划' }}
    </BaseButton>

    <ul v-if="disabled && blockingReasons.length > 0" class="lock-reasons">
      <li v-for="(reason, index) in blockingReasons" :key="index">{{ reason }}</li>
    </ul>
  </div>
</template>

<style scoped>
.lock-plan {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.lock-reasons {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 14px;
  font-size: 10.5px;
  color: var(--state-danger);
  list-style: disc;
}
</style>
