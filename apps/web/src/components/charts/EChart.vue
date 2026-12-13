<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts/core';
import { BarChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';

echarts.use([
  BarChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  CanvasRenderer,
]);

const props = withDefaults(
  defineProps<{
    option: EChartsCoreOption;
    height?: string;
    loading?: boolean;
  }>(),
  { height: '320px', loading: false },
);

const el = ref<HTMLDivElement | null>(null);
let chart: ReturnType<typeof echarts.init> | null = null;

function resize(): void {
  chart?.resize();
}

onMounted(() => {
  if (!el.value) return;
  chart = echarts.init(el.value);
  chart.setOption(props.option);
  if (props.loading) {
    chart.showLoading();
  }
  window.addEventListener('resize', resize);
});

watch(
  () => props.option,
  (option) => {
    chart?.setOption(option);
  },
  { deep: true },
);

watch(
  () => props.loading,
  (loading) => {
    if (loading) {
      chart?.showLoading();
    } else {
      chart?.hideLoading();
    }
  },
);

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize);
  chart?.dispose();
  chart = null;
});
</script>

<template>
  <div ref="el" class="echart" :style="{ height, width: '100%' }"></div>
</template>

<style scoped>
.echart {
  width: 100%;
}
</style>
