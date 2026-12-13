<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from '../base/BaseCard.vue';
import BaseLoading from '../base/BaseLoading.vue';
import type { RealtimeScore } from '../../api/points';

const props = withDefaults(
  defineProps<{
    realtime?: RealtimeScore | null;
    loading?: boolean;
  }>(),
  { realtime: null, loading: false },
);

const layers = computed(() => {
  const value = props.realtime;
  return [
    { key: 'settled', label: '已结算', value: value?.settled ?? 0 },
    { key: 'confirmed', label: '已确认', value: value?.confirmed ?? 0 },
    { key: 'pending', label: '待确认', value: value?.pending ?? 0 },
    { key: 'estimatedMax', label: '最多可再得', value: value?.estimatedMax ?? 0 },
  ];
});

const estimatedTotal = computed(
  () =>
    props.realtime?.estimatedTotal ??
    layers.value.reduce((total, layer) => total + layer.value, 0),
);
</script>

<template>
  <BaseCard title="实时积分" data-testid="realtime-score">
    <BaseLoading v-if="loading" text="积分加载中..." />
    <template v-else>
      <div class="realtime-layers">
        <div v-for="layer in layers" :key="layer.key" class="realtime-layer">
          <span class="realtime-label">{{ layer.label }}</span>
          <span class="realtime-value">{{ layer.value }}</span>
        </div>
      </div>
      <div class="realtime-total">
        <span>预计上限</span>
        <strong>{{ estimatedTotal }}</strong>
      </div>
      <p class="realtime-note">过程参考，以结算为准</p>
    </template>
  </BaseCard>
</template>

<style scoped>
.realtime-layers {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.realtime-layer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 9px;
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.realtime-label {
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-value {
  font-family: var(--font-display);
  font-size: 16px;
  font-variant-numeric: tabular-nums;
}

.realtime-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px solid var(--border);
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-total strong {
  color: var(--accent);
  font-family: var(--font-display);
  font-size: 18px;
}

.realtime-note {
  margin-top: 7px;
  font-size: 10.5px;
  color: var(--faint);
  text-align: right;
}
</style>
