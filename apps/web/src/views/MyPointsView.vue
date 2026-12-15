<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import FeedbackBadge from '../components/points/FeedbackBadge.vue';
import PointsBreakdown from '../components/points/PointsBreakdown.vue';
import PointsRateCard from '../components/points/PointsRateCard.vue';
import KpiCard from '../components/points/KpiCard.vue';
import CrossMonthLines from '../components/points/CrossMonthLines.vue';
import { ApiError } from '../api/client';
import {
  getMyPoints,
  getMySettlement,
  type MyPoints,
  type MySettlementRow,
} from '../api/points';

const month = ref('');
const selectedMonth = ref('');
const points = ref<MyPoints | null>(null);
const settlement = ref<MySettlementRow | null>(null);
const loading = ref(true);
const error = ref('');
const searchingDefault = ref(false);

let defaultSearchResult: { month: string; points: MyPoints | null } | null =
  null;

function currentMonthValue(): string {
  return new Date().toISOString().slice(0, 7);
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载积分失败，请稍后重试';
}

function hasPointsData(data: MyPoints): boolean {
  return (
    data.total !== 0 ||
    data.a !== 0 ||
    data.b !== 0 ||
    data.c !== 0 ||
    data.d !== 0 ||
    data.realtime.settled !== 0 ||
    data.realtime.confirmed !== 0 ||
    data.realtime.pending !== 0 ||
    data.realtime.estimatedMax !== 0
  );
}

function prevMonth(monthValue: string): string {
  const [year, monthNumber] = monthValue.split('-').map(Number);
  const date = new Date(year, monthNumber - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

async function findLatestMonthWithData(): Promise<string> {
  const current = currentMonthValue();
  let cursor = current;
  defaultSearchResult = null;

  for (let index = 0; index < 12; index += 1) {
    try {
      const data = await getMyPoints(cursor);
      if (hasPointsData(data)) {
        defaultSearchResult = { month: cursor, points: data };
        return cursor;
      }
    } catch (cause) {
      if (!(cause instanceof ApiError && cause.status === 404)) {
        throw cause;
      }
    }

    cursor = prevMonth(cursor);
  }

  defaultSearchResult = { month: current, points: null };
  return current;
}

async function load(): Promise<void> {
  if (!month.value) {
    return;
  }

  loading.value = true;
  error.value = '';

  try {
    let pointsData: MyPoints | null;
    const canUseDefaultCache =
      defaultSearchResult !== null &&
      defaultSearchResult.month === month.value &&
      selectedMonth.value === '';

    if (canUseDefaultCache) {
      pointsData = defaultSearchResult.points;
    } else {
      pointsData = await getMyPoints(month.value).catch((cause: unknown) => {
        if (cause instanceof ApiError && cause.status === 404) {
          return null;
        }
        throw cause;
      });
    }

    const settlementData = await getMySettlement(month.value);
    points.value = pointsData;
    settlement.value = settlementData;
  } catch (cause) {
    const message = messageOf(cause);
    error.value = message;
    ElMessage.error(message);
  } finally {
    loading.value = false;
  }
}

async function restoreDefault(): Promise<void> {
  searchingDefault.value = true;
  error.value = '';

  try {
    month.value = await findLatestMonthWithData();
  } catch (cause) {
    const message = messageOf(cause);
    month.value = currentMonthValue();
    error.value = message;
    ElMessage.error(message);
    return;
  } finally {
    searchingDefault.value = false;
  }

  await load();
}

async function handleMonthChange(value: string | null): Promise<void> {
  if (value === null || value === '') {
    selectedMonth.value = '';
    month.value = '';
    defaultSearchResult = null;
    await restoreDefault();
    return;
  }

  selectedMonth.value = value;
  month.value = value;
  defaultSearchResult = null;
  await load();
}

onMounted(() => {
  void restoreDefault();
});
</script>

<template>
  <section class="my-points">
    <header class="my-points__header">
      <div>
        <h1 class="my-points__title">我的积分与结算</h1>
        <p class="my-points__subtitle">过程参考，以结算为准</p>
      </div>

      <el-date-picker
        v-model="month"
        type="month"
        format="YYYY-MM"
        value-format="YYYY-MM"
        clearable
        placeholder="选择月份"
        class="my-points__month"
        @change="handleMonthChange"
      />
    </header>

    <el-skeleton
      v-if="loading || searchingDefault"
      :rows="6"
      animated
      class="my-points__skeleton"
    />

    <div v-else-if="error" class="my-points__state">
      <el-alert type="error" :title="error" show-icon :closable="false" />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <el-empty
      v-else-if="!points"
      description="该月份暂无积分数据，请选择其他月份"
    />

    <template v-else-if="points">
      <section class="points-card points-card--inline">
        <span class="points-card__muted">两档反馈</span>
        <FeedbackBadge
          :feedback="points.feedback === 'attention' ? 'attention' : 'normal'"
        />
      </section>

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

      <section class="points-card">
        <h2 class="points-card__title">跨月任务明细</h2>
        <CrossMonthLines :items="points.crossMonthItems ?? []" />
      </section>

      <section class="points-card">
        <h2 class="points-card__title">结算结果</h2>
        <el-empty v-if="!settlement" description="未发布结算" />
        <el-descriptions
          v-else
          :column="4"
          border
          class="settlement-descriptions"
        >
          <el-descriptions-item label="总分">
            {{ settlement.totalPoints }}
          </el-descriptions-item>
          <el-descriptions-item label="A 完成率">
            {{ settlement.aRate }}%
          </el-descriptions-item>
          <el-descriptions-item label="A 占比">
            {{ settlement.aShare }}%
          </el-descriptions-item>
          <el-descriptions-item label="规则版本">
            {{ settlement.ruleVersionNo }}
          </el-descriptions-item>
        </el-descriptions>
      </section>
    </template>
  </section>
</template>

<style scoped>
.my-points {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--bg);
}

.my-points__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-points__title {
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
}

.my-points__subtitle {
  margin-top: 4px;
  font-size: var(--text-xs);
  color: var(--muted);
}

.my-points__month {
  width: 160px;
}

.my-points__skeleton {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.my-points__state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.points-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.points-card--inline {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

.points-card__muted {
  font-size: var(--text-xs);
  color: var(--muted);
}

.points-card__title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.settlement-descriptions {
  width: 100%;
}
</style>
