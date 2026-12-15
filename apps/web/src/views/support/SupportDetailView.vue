<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import BaseCard from '../../components/base/BaseCard.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import SupportStatusTag from '../../components/support/SupportStatusTag.vue';
import SupportPriorityTag from '../../components/support/SupportPriorityTag.vue';
import SupportTierTag from '../../components/support/SupportTierTag.vue';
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
  type SupportTransitionTarget,
} from '../../api/support';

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

const submitterLabel = computed(() => {
  if (ticket.value?.submitterName) return ticket.value.submitterName;
  if (listSubmitterName.value) return listSubmitterName.value;
  if (isSales.value && ticket.value?.submitterId === sessionStore.user?.id) {
    return sessionStore.user?.displayName ?? '—';
  }
  return '—';
});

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

async function run(action: () => Promise<unknown>): Promise<void> {
  if (actionLoading.value) return;
  actionLoading.value = true;
  error.value = '';
  try {
    await action();
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    actionLoading.value = false;
  }
}

function handleEvaluate(tier: 'S1' | 'S2' | 'S2L'): void {
  void run(() => evaluateTier(ticketId.value, tier));
}

function handleApprove(approve: boolean): void {
  void run(() => approveTier(ticketId.value, approve));
}

function handleTransition(to: SupportTransitionTarget): void {
  void run(() => transitionTicket(ticketId.value, to));
}

function handleClaim(): void {
  handleTransition('claimed');
}

function handleProcess(): void {
  handleTransition('processing');
}

function handleAccept(): void {
  handleTransition('pending_review');
}

function handleClose(): void {
  handleTransition('closed');
}

function handleSubmitEvidence(evidence: {
  rootCause: string;
  action: string;
  verification: string;
}): void {
  void run(() => submitSupportAcceptance(ticketId.value, evidence));
}

function handleConfirm(): void {
  void run(() => confirmSupportTicket(ticketId.value));
}

function handleReopen(): void {
  void run(() => reopenSupportTicket(ticketId.value, '销售申请重开'));
}

onMounted(() => {
  void load();
  if (!isSales.value) void loadUserNames();
  void loadSubmitterName();
});
</script>

<template>
  <section class="support-detail">
    <BaseLoading v-if="loading" size="lg" text="支持单加载中..." />
    <BaseError
      v-else-if="!canView"
      description="无权限查看支持单（403）"
    />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!ticket" description="暂无支持单数据" />

    <template v-else>
      <header class="support-detail-head">
        <div>
          <h1>{{ ticket.title }}</h1>
          <p class="support-detail-no">{{ ticket.ticketNo }}</p>
        </div>
        <SupportStatusTag :status="ticket.status" />
      </header>

      <BaseCard title="基本信息">
        <dl class="support-fields">
          <div><dt>单号</dt><dd>{{ ticket.ticketNo }}</dd></div>
          <div><dt>客户</dt><dd>{{ ticket.customer }}</dd></div>
          <div><dt>型号</dt><dd>{{ ticket.model ?? '—' }}</dd></div>
          <div><dt>固件版本</dt><dd>{{ ticket.fwVersion ?? '—' }}</dd></div>
          <div><dt>问题描述</dt><dd>{{ ticket.issue }}</dd></div>
          <div><dt>期望时间</dt><dd>{{ ticket.expectedAt ?? '—' }}</dd></div>
          <div><dt>联系人</dt><dd>{{ ticket.contact ?? '—' }}</dd></div>
          <div v-if="!isSales">
            <dt>优先级</dt>
            <dd><SupportPriorityTag :priority="ticket.priority" /></dd>
          </div>
          <div v-if="!isSales">
            <dt>档位</dt>
            <dd><SupportTierTag :tier="ticket.tier" /></dd>
          </div>
          <div class="field-wide"><dt>提交人</dt><dd>{{ submitterLabel }}</dd></div>
        </dl>
      </BaseCard>

      <section v-if="!isSales && internalFields.length > 0" class="internal-card" aria-label="内部评估">
        <header class="internal-card-head">
          <h2>内部评估</h2>
          <span class="internal-card-badge">🔒 仅内部可见</span>
        </header>
        <dl class="support-fields">
          <div v-for="field in internalFields" :key="field.label">
            <dt>{{ field.label }}</dt>
            <dd>{{ field.value }}</dd>
          </div>
        </dl>
      </section>

      <BaseCard title="事件时间线">
        <SupportTimeline :events="events" :user-names="userNames" />
      </BaseCard>

      <BaseCard title="操作">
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
      </BaseCard>
    </template>
  </section>
</template>

<style scoped>

.internal-card {
  padding: 12px 14px;
  border: 1px solid #fcd34d;
  border-radius: var(--r-lg);
  background: #fffbeb;
  color: #1f2937;
}
.internal-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.internal-card-head h2 {
  font-size: 13px;
  font-weight: 600;
  color: #92400e;
}
.internal-card-badge {
  padding: 1px 8px;
  border: 1px solid #fcd34d;
  border-radius: 999px;
  background: #fef3c7;
  color: #92400e;
  font-size: 11px;
}
.support-detail {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.support-detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.support-detail-head h1 {
  font-size: 19px;
  font-weight: 600;
}

.support-detail-no {
  margin-top: 3px;
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--muted);
}

.support-fields {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.support-fields dt {
  font-size: 10px;
  color: var(--muted);
}

.support-fields dd {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.field-wide {
  grid-column: span 2;
}
</style>
