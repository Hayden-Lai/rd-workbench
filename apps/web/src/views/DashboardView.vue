<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseSkeleton from '../components/base/BaseSkeleton.vue';
import PageHeader from '../components/base/PageHeader.vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import type { DashboardData } from '../api/dashboard';
import type { MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';

const StructureChart = defineAsyncComponent(
  () => import('../components/charts/StructureChart.vue'),
);

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});
const canViewPoints = computed(() => hasPermission('points.view'));
const showRealtime = computed(() => role.value !== 'sales_ops');
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);

const structureData = computed(() => {
  const current = points.value;
  if (!current) return [];
  return [
    { category: 'A' as const, actual: current.a, planned: current.planCaps?.a ?? 0 },
    { category: 'B' as const, actual: current.b, planned: current.planCaps?.b ?? 0 },
    { category: 'C' as const, actual: current.c, planned: current.planCaps?.c ?? 0 },
    { category: 'D' as const, actual: current.d, planned: current.planCaps?.d ?? 0 },
  ];
});

const hasStructureData = computed(() =>
  structureData.value.some((item) => item.actual > 0 || item.planned > 0),
);

function errorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    return cause.message;
  }
  return '加载工作台失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    const dashboardPromise = import('../api/dashboard').then((module) =>
      module.getDashboard(),
    );
    const myPointsPromise = canViewPoints.value
      ? import('../api/points')
          .then((module) => module.getMyPoints())
          .catch((cause: unknown) => {
            if (cause instanceof ApiError && cause.status === 403) {
              return null;
            }
            throw cause;
          })
      : Promise.resolve(null);
    const [dashboard, myPoints] = await Promise.all([
      dashboardPromise,
      myPointsPromise,
    ]);
    data.value = dashboard;
    points.value = myPoints;
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = errorMessage(cause);
    }
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <PageHeader title="工作台" description="本月概览与待办" />

    <div v-if="loading" class="dashboard-skeleton" aria-busy="true">
      <BaseSkeleton :lines="8" />
    </div>

    <BaseEmpty v-else-if="forbidden" description="没有查看工作台的权限" />

    <BaseError
      v-else-if="error"
      retryable
      :description="error"
      @retry="load"
    />

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" />

      <div class="dashboard-grid">
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="loading"
          />
          <TaskListCard :tasks="data.tasks" :role="role" />
        </div>

        <div class="dashboard-right">
          <RealtimeScoreCard
            v-if="showRealtime"
            :realtime="points?.realtime ?? null"
          />

          <section v-if="showRealtime && points" class="dashboard-chart">
            <h2>积分结构（A/B/C/D 实得 vs 计划）</h2>
            <StructureChart v-if="hasStructureData" :data="structureData" />
            <BaseEmpty
              v-else
              class="dashboard-chart-empty"
              description="暂无积分数据"
            />
          </section>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dashboard-skeleton {
  padding: 4px 0;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(240px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.dashboard-chart {
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.dashboard-chart h2 {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 6px;
}

.dashboard-chart-empty {
  min-height: 150px;
  padding: 12px 0;
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>
