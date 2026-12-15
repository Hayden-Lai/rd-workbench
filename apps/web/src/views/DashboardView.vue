<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import QuickActionsCard from '../components/dashboard/QuickActionsCard.vue';
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getMyPoints, type MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';
import { usePermission } from '../composables/usePermission';

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const canCreateTask = computed(() => hasPermission('task.create'));

// 角色优先级与后端一致：sales_ops > boss > manager > group_leader > engineer
const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});

const isSalesOps = computed(() => role.value === 'sales_ops');

const canViewPoints = computed(() => hasPermission('points.view'));
const isManagerLevel = computed(
  () => role.value === 'manager' || role.value === 'boss',
);
const isIndividual = computed(
  () => role.value === 'engineer' || role.value === 'group_leader',
);
const showRealtime = computed(() => isIndividual.value);
const showTeamProgress = computed(() => isManagerLevel.value);
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
const hasSettlement = computed(
  () => role.value !== 'sales_ops' && hasPermission('settlement.view'),
);

const SHANGHAI_NOW_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  hour: '2-digit',
  hour12: false,
});

interface ShanghaiNowMeta {
  year: string;
  month: string;
  hour: number;
}

function getShanghaiNowMeta(): ShanghaiNowMeta {
  const parts = SHANGHAI_NOW_FORMATTER.formatToParts(new Date());
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hourText = get('hour');
  const parsedHour = Number(hourText);
  return {
    year: get('year'),
    month: get('month'),
    hour: Number.isFinite(parsedHour) ? parsedHour : 0,
  };
}

function greetingPrefix(hour: number): string {
  if (hour >= 5 && hour <= 11) return '早上好';
  if (hour >= 12 && hour <= 17) return '下午好';
  return '晚上好';
}

const currentMonth = computed(() => {
  const { year, month } = getShanghaiNowMeta();
  return `${year} 年 ${Number(month)} 月`;
});

const greeting = computed(() => {
  const { hour } = getShanghaiNowMeta();
  return `${greetingPrefix(hour)}，${sessionStore.user?.displayName ?? '同事'}`;
});

const roleDescription = computed(() => {
  if (isManagerLevel.value) return '处理待验收事项，并查看团队本月进度。';
  if (role.value === 'sales_ops') return '跟进支持单与内容需求。';
  return '查看本月任务与积分进度。';
});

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
    const [dashboard, myPoints] = await Promise.all([
      getDashboard(),
      canViewPoints.value
        ? getMyPoints().catch((cause: unknown) => {
            if (cause instanceof ApiError && cause.status === 403) {
              return null;
            }
            throw cause;
          })
        : Promise.resolve(null),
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

function goNewTask(): void {
  void router.push('/tasks/new');
}

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <header class="dashboard-header">
      <div class="header-left">
        <div class="header-title-row">
          <h1>{{ greeting }}</h1>
          <span class="month-badge">{{ currentMonth }}</span>
        </div>
        <p class="header-description">{{ roleDescription }}</p>
      </div>
      <el-button
        v-if="canCreateTask"
        type="primary"
        :icon="Plus"
        data-testid="create-task-button"
        @click="goNewTask"
      >
        新建任务
      </el-button>
    </header>

    <div v-if="loading" class="page-skeleton" aria-busy="true">
      <el-skeleton :rows="10" animated />
    </div>

    <el-empty v-else-if="forbidden" description="没有查看工作台的权限" />

    <el-alert
      v-else-if="error"
      type="error"
      :closable="false"
      class="page-error"
      show-icon
    >
      <template #title>
        <span>{{ error }}</span>
        <el-button
          size="small"
          text
          type="primary"
          class="retry-button"
          @click="load"
        >
          重试
        </el-button>
      </template>
    </el-alert>

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" :loading="false" />

      <SalesHomeCard v-if="isSalesOps" />

      <div v-else class="dashboard-grid">
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="false"
          />
          <TaskListCard :tasks="data.tasks" :role="role" :loading="false" />
        </div>

        <div class="dashboard-right">
          <template v-if="showRealtime">
            <RealtimeScoreCard
              :realtime="points?.realtime ?? null"
              :loading="false"
            />
          </template>

          <template v-if="showTeamProgress">
            <TeamProgressCard :points="points" :loading="false" />
          </template>

          <template v-if="!isSalesOps">
            <QuickActionsCard
              :role="role"
              :has-acceptance-review="canReviewAcceptance"
              :has-settlement="hasSettlement"
            />
          </template>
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
  padding: 0 0 8px;
}

.dashboard-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.header-left {
  min-width: 0;
}

.header-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--fg);
}

.month-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-size: 12px;
  font-weight: 600;
}

.header-description {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 13px;
}

.page-skeleton {
  padding: 4px 0;
}

.page-error {
  align-items: flex-start;
}

.retry-button {
  margin-left: 8px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-grid--single {
  grid-template-columns: 1fr;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 1100px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>
