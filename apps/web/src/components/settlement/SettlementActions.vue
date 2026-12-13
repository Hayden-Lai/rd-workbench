<script setup lang="ts">
import BaseButton from '../base/BaseButton.vue';
import type { SettlementStatus } from '../../api/settlement';

withDefaults(
  defineProps<{
    batchStatus: SettlementStatus;
    canPublish?: boolean;
    loading?: boolean;
  }>(),
  { canPublish: false, loading: false },
);

const emit = defineEmits<{
  'generate-draft': [];
  check: [];
  publish: [];
  'new-version': [];
}>();
</script>

<template>
  <div class="settlement-actions">
    <template v-if="batchStatus === 'draft'">
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="!canPublish || loading"
        :loading="loading"
        @click="emit('generate-draft')"
      >
        生成草稿
      </BaseButton>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="!canPublish || loading"
        @click="emit('check')"
      >
        检查异常
      </BaseButton>
      <BaseButton
        v-if="canPublish"
        type="button"
        variant="primary"
        size="sm"
        :disabled="loading"
        :loading="loading"
        @click="emit('publish')"
      >
        发布
      </BaseButton>
    </template>

    <template v-else>
      <BaseButton
        v-if="canPublish"
        type="button"
        variant="primary"
        size="sm"
        :disabled="loading"
        :loading="loading"
        @click="emit('new-version')"
      >
        生成新版本
      </BaseButton>
    </template>
  </div>
</template>

<style scoped>
.settlement-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
</style>
