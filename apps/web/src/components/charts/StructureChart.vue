<script setup lang="ts">
import { computed } from 'vue';
import type { EChartsCoreOption } from 'echarts/core';
import BaseEmpty from '../base/BaseEmpty.vue';
import EChart from './EChart.vue';

type Category = 'A' | 'B' | 'C' | 'D';

const props = defineProps<{
  data: Array<{ category: Category; actual: number; planned: number }>;
}>();

const isEmpty = computed(
  () =>
    props.data.length === 0 ||
    props.data.every((item) => item.actual === 0 && item.planned === 0),
);

const chartOption = computed<EChartsCoreOption>(() => ({
  tooltip: { trigger: 'axis' },
  legend: { show: true },
  grid: { left: 32, right: 16, top: 32, bottom: 24 },
  xAxis: {
    type: 'category',
    data: props.data.map((item) => item.category),
  },
  yAxis: { type: 'value' },
  series: [
    {
      name: '实得分',
      type: 'bar',
      data: props.data.map((item) => item.actual),
    },
    {
      name: '计划分',
      type: 'bar',
      data: props.data.map((item) => item.planned),
    },
  ],
}));
</script>

<template>
  <BaseEmpty v-if="isEmpty" description="暂无积分数据" />
  <EChart v-else :option="chartOption" height="320px" />
</template>
