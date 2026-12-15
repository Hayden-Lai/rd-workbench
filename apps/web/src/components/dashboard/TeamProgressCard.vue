<script setup lang="ts">
import { computed } from 'vue';
import type { MyPoints } from '../../api/points';

const props = withDefaults(
  defineProps<{
    points?: MyPoints | null;
    loading?: boolean;
  }>(),
  { points: null, loading: false },
);

const hasData = computed(() => {
  const caps = props.points?.planCaps;
  if (!caps) return false;
  return (
    (caps.a ?? 0) > 0 ||
    (caps.b ?? 0) > 0 ||
    (caps.c ?? 0) > 0 ||
    (caps.d ?? 0) > 0
  );
});

const rateA = computed(() => {
  const cap = props.points?.planCaps?.a ?? 0;
  const actual = props.points?.a ?? 0;
  return cap > 0 ? Math.min(Math.round((actual / cap) * 100), 100) : 0;
});

const barItems = computed(() => {
  const points = props.points;
  const bCap = points?.planCaps?.b ?? 0;
  const cCap = points?.planCaps?.c ?? 0;
  const dCap = points?.planCaps?.d ?? 0;
  return [
    {
      key: 'B',
      actual: points?.b ?? 0,
      cap: bCap,
      rate: bCap > 0 ? Math.min(Math.round(((points?.b ?? 0) / bCap) * 100), 100) : 0,
    },
    {
      key: 'C',
      actual: points?.c ?? 0,
      cap: cCap,
      rate: cCap > 0 ? Math.min(Math.round(((points?.c ?? 0) / cCap) * 100), 100) : 0,
    },
    {
      key: 'D',
      actual: points?.d ?? 0,
      cap: dCap,
      rate: dCap > 0 ? Math.min(Math.round(((points?.d ?? 0) / dCap) * 100), 100) : 0,
    },
  ];
});
</script>

<template>
  <el-card class="team-progress-card" shadow="never" data-testid="team-progress">
    <template #header>团队进度</template>

    <el-skeleton v-if="loading" :rows="4" animated />
    <el-empty v-else-if="!hasData" description="暂无积分数据" />
    <div v-else class="team-progress-body">
      <div class="circle-wrap">
        <el-progress
          type="circle"
          :percentage="rateA"
          :width="84"
          :stroke-width="6"
        />
        <span class="circle-caption">
          {{ points?.a ?? 0 }}/{{ points?.planCaps?.a ?? 0 }}
        </span>
      </div>
      <div class="bars">
        <div v-for="item in barItems" :key="item.key" class="bar-row">
          <span class="bar-key">{{ item.key }}</span>
          <el-progress
            :percentage="item.rate"
            :stroke-width="6"
            :show-text="false"
            class="bar-progress"
          />
          <span class="bar-value">{{ item.rate }}%</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.team-progress-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.team-progress-body {
  display: flex;
  align-items: center;
  gap: 16px;
}

.circle-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.circle-caption {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.bar-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar-key {
  width: 16px;
  flex: none;
  font-size: 13px;
  color: var(--fg-2);
}

.bar-progress {
  flex: 1;
  min-width: 0;
}

.bar-value {
  width: 48px;
  flex: none;
  text-align: right;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}
</style>
