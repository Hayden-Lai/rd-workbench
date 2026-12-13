<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import type { DashboardData } from '../api/dashboard';
import type { MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';

const RoleMetrics = defineAsyncComponent(
  () => import('../components/dashboard/RoleMetrics.vue'),
);
const TaskListCard = defineAsyncComponent(
  () => import('../components/dashboard/TaskListCard.vue'),
);
const RealtimeScoreCard = defineAsyncComponent(
  () => import('../components/dashboard/RealtimeScoreCard.vue'),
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
    <header class="dashboard-header">
      <h1>工作台</h1>
      <p class="dashboard-subtitle">本月概览与待办任务</p>
    </header>

    <BaseLoading v-if="loading" size="lg" text="工作台加载中..." />

    <BaseEmpty
      v-else-if="forbidden"
      description="没有查看工作台的权限"
    />

    <BaseError
      v-else-if="error"
      retryable
      :description="error"
      @retry="load"
    />

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" />

      <div class="dashboard-grid">
        <TaskListCard :tasks="data.tasks" />
        <RealtimeScoreCard
          v-if="showRealtime"
          :realtime="points?.realtime ?? null"
        />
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

.dashboard-header h1 {
  font-size: 20px;
  font-weight: 600;
}

.dashboard-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(240px, 1fr);
  gap: 12px;
  align-items: start;
}
</style>
