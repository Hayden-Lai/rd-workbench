<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseCard from '../components/base/BaseCard.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseTag from '../components/base/BaseTag.vue';
import TeamLoadList from '../components/team/TeamLoadList.vue';
import PlanTaskList from '../components/team/PlanTaskList.vue';
import LockPlanButton from '../components/team/LockPlanButton.vue';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { getTeamLoad, type TeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type TeamPlan,
  type TeamPlanTask,
} from '../api/plans';
import { ApiError } from '../api/client';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const month = ref(new Date().toISOString().slice(0, 7));
const loads = ref<TeamLoad[]>([]);
const plans = ref<TeamPlan[]>([]);
const tasks = ref<TeamPlanTask[]>([]);
const loading = ref(true);
const error = ref('');
const blockingReasons = ref<string[]>([]);
const locking = ref(false);

const isGroupLeader = computed(
  () =>
    sessionStore.roles.includes('group_leader') &&
    !sessionStore.roles.includes('manager') &&
    !sessionStore.roles.includes('boss'),
);
const canLock = computed(() => hasPermission('plan.lock'));
const visibleLoads = computed(() => {
  if (!isGroupLeader.value || loads.value.length === 0) {
    return loads.value;
  }
  const group = loads.value[0]?.orgUnit;
  return loads.value.filter((item) => item.orgUnit === group);
});
const planStatus = computed(() => {
  if (plans.value.some((plan) => plan.status === 'draft')) return 'draft';
  if (plans.value.some((plan) => plan.status === 'confirmed')) return 'confirmed';
  if (plans.value.length > 0) return 'locked';
  return 'draft';
});
const statusLabel = computed(() => {
  if (planStatus.value === 'confirmed') return '已确认';
  if (planStatus.value === 'locked') return '已锁定';
  return '草稿';
});
const lockTarget = computed(
  () => plans.value.find((plan) => plan.status !== 'locked') ?? null,
);
const lockDisabled = computed(
  () => !lockTarget.value || blockingReasons.value.length > 0,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [loadRows, planRows, taskRows] = await Promise.all([
      getTeamLoad(month.value),
      getTeamPlans(month.value),
      getPlanTasks(month.value),
    ]);
    loads.value = loadRows;
    plans.value = planRows;
    tasks.value = taskRows;

    const target = planRows.find((plan) => plan.status !== 'locked');
    if (target) {
      const validation = await validatePlan(target.id);
      blockingReasons.value = validation.hardBlocks.map((item) => item.message);
    } else {
      blockingReasons.value = [];
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function handleLock(): Promise<void> {
  if (!lockTarget.value || lockDisabled.value || locking.value) return;
  locking.value = true;
  try {
    await lockPlan(lockTarget.value.id);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    locking.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="team-plan">
    <header class="team-plan-head">
      <div>
        <h1>计划与任务（团队/本组）</h1>
        <p class="team-plan-subtitle">{{ month }} · 成员负荷与计划任务</p>
      </div>
      <div class="team-plan-status">
        <span class="team-plan-month">{{ month }}</span>
        <BaseTag color="info">{{ statusLabel }}</BaseTag>
      </div>
    </header>

    <BaseLoading v-if="loading" size="lg" text="团队计划加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="plans.length === 0 && visibleLoads.length === 0" description="暂无团队计划数据" />

    <template v-else>
      <div v-if="canLock" class="team-plan-lock">
        <LockPlanButton
          :disabled="lockDisabled"
          :blocking-reasons="blockingReasons"
          :loading="locking"
          @lock="handleLock"
        />
      </div>

      <BaseCard title="成员负荷">
        <TeamLoadList :items="visibleLoads" />
      </BaseCard>

      <BaseCard title="计划与任务">
        <PlanTaskList :items="tasks" />
      </BaseCard>
    </template>
  </section>
</template>

<style scoped>
.team-plan {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.team-plan-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.team-plan-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.team-plan-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.team-plan-status {
  display: flex;
  align-items: center;
  gap: 7px;
}

.team-plan-month {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--muted);
}

.team-plan-lock {
  display: flex;
  justify-content: flex-end;
}
</style>
