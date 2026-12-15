<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  ElButton,
  ElEmpty,
  ElMessage,
  ElResult,
  ElSkeleton,
  ElTag,
} from 'element-plus';
import SupportTimeline from '../../components/support/SupportTimeline.vue';
import SupportActions from '../../components/support/SupportActions.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import { listOwnerOptions } from '../../api/tasks';
import {
  approveTier,
  confirmSupportTicket,
  evaluateTier,
  getSupportEvents,
  listSupportTickets,
  getSupportTicket,
  reopenSupportTicket,
  submitSupportAcceptance,
  transitionTicket,
  type SupportEvent,
  type SupportTicket,
} from '../../api/support';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  pending_evaluation: { label: '待评估', type: 'info' },
  claimed: { label: '已领取', type: 'info' },
  processing: { label: '处理中', type: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', type: 'warning' },
  pending_review: { label: '待审核', type: 'info' },
  closed: { label: '已关闭', type: 'success' },
  cancelled: { label: '已作废', type: 'danger' },
};

const PRIORITY_TYPE: Record<string, ElTagType> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'info',
};

const TIER_META: Record<string, { label: string; type: ElTagType }> = {
  S1: { label: 'S1', type: 'danger' },
  S2: { label: 'S2', type: 'warning' },
  S2L: { label: 'S2L', type: 'primary' },
  PROJECT: { label: '项目支持', type: 'info' },
};

const route = useRoute();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const ticket = ref<SupportTicket | null>(null);
const events = ref<SupportEvent[]>([]);
// 用户 id → 姓名（用于显示处理人、时间线操作人）
const userNames = ref<Record<number, string>>({});
// 详情接口不返回提交人姓名，从列表接口补齐
const listSubmitterName = ref('');
const loading = ref(true);
const actionLoading = ref(false);
const error = ref('');

const ticketId = computed(() => String(route.params.id ?? ''));
const canView = computed(() => hasPermission('support.view'));
const roles = computed(() => sessionStore.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));

const currentUser = computed(() => ({
  id: sessionStore.user?.id ?? 0,
  roles: roles.value,
  permissions: sessionStore.permissions,
}));

const statusMeta = computed(
  () =>
    STATUS_META[ticket.value?.status ?? ''] ?? {
      label: ticket.value?.status ?? '—',
      type: 'info' as ElTagType,
    },
);

const priorityType = computed<ElTagType>(
  () => PRIORITY_TYPE[ticket.value?.priority ?? ''] ?? 'info',
);

const tierMeta = computed(
  () =>
    TIER_META[ticket.value?.tier ?? ''] ?? {
      label: ticket.value?.tier ?? '—',
      type: 'info' as ElTagType,
    },
);

const assigneeLabel = computed(() => {
  const id = ticket.value?.assigneeId;
  if (id == null) return '尚未分配';
  return userNames.value[id] ?? `用户 ${id}`;
});

// 内部备注保存在事件时间线中，以「内部备注：」开头
const internalNote = computed(() => {
  const notes = events.value
    .map((event) => event.note ?? '')
    .filter((note) => note.startsWith('内部备注：'))
    .map((note) => note.slice('内部备注：'.length).trim());
  if (notes.length > 0) return notes.join('；');
  return ticket.value?.isInternal ? '内部支持' : '暂无备注';
});

// 关联任务：从「生成 B 类任务 TS-B-xxxx」事件中取任务编号
const linkedTask = computed(() => {
  for (const event of events.value) {
    const matched = (event.note ?? '').match(/生成 B 类任务\s+(\S+)/);
    if (matched) return matched[1];
  }
  return ticket.value?.isDuplicate ? '重复单' : '尚未生成';
});

const internalFields = computed(() => {
  if (!ticket.value || isSales.value) return [];
  return [
    { label: '处理人', value: assigneeLabel.value },
    { label: '根因', value: ticket.value.rootCause ?? '尚未评估' },
    { label: '动作', value: ticket.value.action ?? '尚未评估' },
    { label: '验证', value: ticket.value.verification ?? '尚未评估' },
    { label: '内部备注', value: internalNote.value },
    { label: '关联任务', value: linkedTask.value },
  ];
});

const submitterLabel = computed(() => {
  if (ticket.value?.submitterName) return ticket.value.submitterName;
  if (listSubmitterName.value) return listSubmitterName.value;
  if (isSales.value && ticket.value?.submitterId === sessionStore.user?.id) {
    return sessionStore.user?.displayName ?? '—';
  }
  return '—';
});

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

async function loadSubmitterName(): Promise<void> {
  if (isSales.value) return;
  try {
    const result = await listSupportTickets({ scope: 'all', pageSize: 100 });
    const row = result.items.find((item) => String(item.id) === ticketId.value);
    listSubmitterName.value = row?.submitterName ?? '';
  } catch {
    // 取不到时保持原显示
  }
}

async function loadUserNames(): Promise<void> {
  try {
    const options = await listOwnerOptions();
    const map: Record<number, string> = {};
    for (const option of options) map[option.id] = option.displayName;
    userNames.value = map;
  } catch {
    // 无权限时退回显示「用户 id」
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const [detail, eventRows] = await Promise.all([
      getSupportTicket(ticketId.value),
      getSupportEvents(ticketId.value),
    ]);
    ticket.value = detail;
    events.value = eventRows;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function run(
  action: () => Promise<unknown>,
  successMessage?: string,
): Promise<void> {
  if (actionLoading.value) return;
  actionLoading.value = true;
  try {
    await action();
    if (successMessage) ElMessage.success(successMessage);
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    actionLoading.value = false;
  }
}

function handleEvaluate(tier: 'S1' | 'S2' | 'S2L'): void {
  void run(() => evaluateTier(ticketId.value, tier), '评估完成');
}

function handleApprove(approve: boolean, reason?: string): void {
  void run(
    () => approveTier(ticketId.value, approve, reason),
    approve ? '已审批通过' : '已驳回',
  );
}

function handleClaim(): void {
  void run(() => transitionTicket(ticketId.value, 'claimed'), '已认领');
}

function handleProcess(): void {
  void run(() => transitionTicket(ticketId.value, 'processing'), '已开始处理');
}

function handleAccept(): void {
  void run(
    () => transitionTicket(ticketId.value, 'pending_review'),
    '研发验收完成',
  );
}

function handleClose(): void {
  void run(() => transitionTicket(ticketId.value, 'closed'), '已关闭');
}

function handleSubmitEvidence(evidence: {
  rootCause: string;
  action: string;
  verification: string;
}): void {
  void run(
    () => submitSupportAcceptance(ticketId.value, evidence),
    '已提交处理证据',
  );
}

function handleConfirm(): void {
  void run(() => confirmSupportTicket(ticketId.value), '已确认');
}

function handleReopen(): void {
  void run(
    () => reopenSupportTicket(ticketId.value, '销售申请重开'),
    '已申请重开',
  );
}

onMounted(() => {
  void load();
  if (!isSales.value) void loadUserNames();
  void loadSubmitterName();
});
</script>

<template>
  <section class="support-detail">
    <ElSkeleton v-if="loading" :rows="3" animated class="support-detail-skeleton" />

    <ElEmpty
      v-else-if="!canView"
      description="无权限查看支持单（403）"
    />

    <ElResult v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <ElButton type="primary" @click="load">重试</ElButton>
      </template>
    </ElResult>

    <ElEmpty v-else-if="!ticket" description="暂无支持单数据" />

    <template v-else>
      <header class="support-detail-head">
        <div class="support-detail-heading">
          <h1>{{ ticket.title }}</h1>
          <p class="support-detail-no">{{ ticket.ticketNo }}</p>
        </div>
        <div class="support-detail-head-actions">
          <ElTag :type="statusMeta.type" effect="light">
            {{ statusMeta.label }}
          </ElTag>
          <SupportActions
            :ticket="ticket"
            :current-user="currentUser"
            :loading="actionLoading"
            @evaluate="handleEvaluate"
            @approve="handleApprove"
            @claim="handleClaim"
            @process="handleProcess"
            @submit-evidence="handleSubmitEvidence"
            @accept="handleAccept"
            @close="handleClose"
            @confirm="handleConfirm"
            @reopen="handleReopen"
          />
        </div>
      </header>

      <div class="support-detail-grid">
        <div class="support-detail-main">
          <section class="plane-card">
            <h2>基本信息</h2>
            <dl class="support-fields">
              <div>
                <dt>客户</dt>
                <dd>{{ ticket.customer }}</dd>
              </div>
              <div>
                <dt>型号</dt>
                <dd>{{ ticket.model ?? '—' }}</dd>
              </div>
              <div>
                <dt>固件版本</dt>
                <dd>{{ ticket.fwVersion ?? '—' }}</dd>
              </div>
              <div>
                <dt>问题描述</dt>
                <dd>{{ ticket.issue }}</dd>
              </div>
              <div>
                <dt>期望时间</dt>
                <dd>{{ ticket.expectedAt ?? '—' }}</dd>
              </div>
              <div>
                <dt>联系人</dt>
                <dd>{{ ticket.contact ?? '—' }}</dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
            </dl>
          </section>

          <section
            v-if="!isSales && internalFields.length > 0"
            class="internal-card"
            aria-label="内部评估"
          >
            <header class="internal-card-head">
              <h2>内部评估</h2>
              <span class="internal-card-badge">仅内部可见</span>
            </header>
            <dl class="support-fields">
              <div v-for="field in internalFields" :key="field.label">
                <dt>{{ field.label }}</dt>
                <dd>{{ field.value }}</dd>
              </div>
            </dl>
          </section>

          <section class="plane-card">
            <h2>事件时间线</h2>
            <SupportTimeline
              :events="events"
              :user-names="userNames"
              :is-sales="isSales"
            />
          </section>
        </div>

        <aside class="support-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>状态</dt>
                <dd>
                  <ElTag :type="statusMeta.type" effect="light">
                    {{ statusMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>优先级</dt>
                <dd>
                  <ElTag :type="priorityType" effect="light">
                    {{ ticket.priority }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>档位</dt>
                <dd>
                  <ElTag :type="tierMeta.type" effect="light">
                    {{ tierMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
              <div v-if="!isSales">
                <dt>处理人</dt>
                <dd>{{ assigneeLabel }}</dd>
              </div>
              <div>
                <dt>创建时间</dt>
                <dd>{{ formatDateTime(ticket.createdAt) }}</dd>
              </div>
              <div>
                <dt>更新时间</dt>
                <dd>{{ formatDateTime(ticket.updatedAt) }}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </template>
  </section>
</template>

<style scoped>
.support-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.support-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.support-detail-heading {
  min-width: 0;
}

.support-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.support-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.support-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.support-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.support-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .support-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.support-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.internal-card {
  padding: var(--space-4);
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-lg);
  background: var(--warn-soft);
  color: var(--fg);
}

.internal-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.internal-card-head h2 {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--state-warn);
}

.internal-card-badge {
  padding: 2px 8px;
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-pill);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

@media (max-width: 1023px) {
  .support-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .support-detail-head-actions {
    justify-content: flex-start;
  }

  .support-detail-grid {
    flex-direction: column;
  }

  .support-detail-aside {
    width: 100%;
  }
}
</style>
