<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import PointsBreakdown from '../components/points/PointsBreakdown.vue';
import PointsRateCard from '../components/points/PointsRateCard.vue';
import FeedbackBadge from '../components/points/FeedbackBadge.vue';
import KpiCard from '../components/points/KpiCard.vue';
import CrossMonthLines from '../components/points/CrossMonthLines.vue';
import { ApiError } from '../api/client';
import {
  getMyPoints,
  getMySettlement,
  type MyPoints,
  type MySettlementRow,
} from '../api/points';

const month = ref(new Date().toISOString().slice(0, 7));
const points = ref<MyPoints | null>(null);
const settlement = ref<MySettlementRow | null>(null);
const loading = ref(true);
const error = ref('');

const hasData = computed(() => points.value !== null);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载积分失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [pointsData, settlementData] = await Promise.all([
      getMyPoints(month.value).catch((cause: unknown) => {
        if (cause instanceof ApiError && cause.status === 404) {
          return null;
        }
        throw cause;
      }),
      getMySettlement(month.value),
    ]);
    points.value = pointsData;
    settlement.value = settlementData;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="my-points">
    <header class="my-points-head">
      <div>
        <h1>我的积分与结算</h1>
        <p class="my-points-subtitle">过程参考，以结算为准</p>
      </div>
      <label class="my-points-month">
        <span>月份</span>
        <input v-model="month" type="month" @change="load" />
      </label>
    </header>

    <BaseLoading v-if="loading" size="lg" text="积分加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!hasData" description="暂无积分数据" />

    <template v-else-if="points">
      <div class="my-points-feedback">
        <span class="my-points-feedback-label">两档反馈</span>
        <FeedbackBadge :feedback="points.feedback === 'attention' ? 'attention' : 'normal'" />
      </div>

      <PointsBreakdown
        :a="points.a"
        :b="points.b"
        :c="points.c"
        :d="points.d"
        :total="points.total"
      />

      <PointsRateCard :a-rate="points.aRate" :a-share="points.aShare" />

      <KpiCard
        v-if="points.kpiRaw !== undefined"
        :kpi-raw="points.kpiRaw"
        :kpi-capped="points.kpiCapped ?? 0"
        :kpi-score="points.kpiScore ?? 0"
        :grade="points.grade"
      />

      <section class="my-points-section">
        <h2>跨月任务明细</h2>
        <CrossMonthLines :items="points.crossMonthItems ?? []" />
      </section>

      <section class="my-points-section">
        <h2>结算结果</h2>
        <BaseEmpty v-if="!settlement" description="未发布结算" />
        <div v-else class="my-points-settlement">
          <span>总分 {{ settlement.totalPoints }}</span>
          <span>A 完成率 {{ settlement.aRate }}%</span>
          <span>A 占比 {{ settlement.aShare }}%</span>
          <span>规则版本 {{ settlement.ruleVersionNo }}</span>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.my-points {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.my-points-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.my-points-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.my-points-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.my-points-month {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--muted);
}

.my-points-month input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.my-points-feedback {
  display: flex;
  align-items: center;
  gap: 8px;
}

.my-points-feedback-label {
  font-size: 10.5px;
  color: var(--muted);
}

.my-points-section {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.my-points-section h2 {
  font-size: 12px;
  font-weight: 600;
}

.my-points-settlement {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 11.5px;
  color: var(--fg-2);
}
</style>
