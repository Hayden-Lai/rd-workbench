<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseTag from '../base/BaseTag.vue';
import type { SupportEvent } from '../../api/support';

const props = defineProps<{
  events: SupportEvent[];
  userNames?: Record<number, string>;
}>();

function operatorLabel(id: number): string {
  return props.userNames?.[id] ?? `用户 ${id}`;
}

const EVENT_LABEL: Record<string, string> = {
  created: '创建',
  status_changed: '状态变更',
};

const STATUS_LABEL: Record<string, string> = {
  pending_evaluation: '待评估',
  claimed: '已领取',
  processing: '处理中',
  pending_rd_acceptance: '待研发验收',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已作废',
};

function statusLabel(value: string | null): string {
  if (!value) return '—';
  return STATUS_LABEL[value] ?? value;
}

function formatTime(value: string): string {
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
</script>

<template>
  <section class="support-timeline">
    <BaseEmpty v-if="events.length === 0" description="暂无事件记录" />
    <ol v-else class="timeline-list">
      <li v-for="event in events" :key="event.id" class="timeline-item">
        <span class="timeline-dot" aria-hidden="true"></span>
        <div class="timeline-body">
          <div class="timeline-head">
            <BaseTag color="info" size="sm">
              {{ EVENT_LABEL[event.eventType] ?? event.eventType }}
            </BaseTag>
            <span class="timeline-status">
              {{ statusLabel(event.fromStatus) }} → {{ statusLabel(event.toStatus) }}
            </span>
            <span class="timeline-time">{{ formatTime(event.createdAt) }}</span>
          </div>
          <p class="timeline-meta">操作人：{{ operatorLabel(event.operatorId) }}</p>
          <p v-if="event.note" class="timeline-note">{{ event.note }}</p>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.support-timeline {
  display: flex;
  flex-direction: column;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-item {
  display: flex;
  gap: 9px;
}

.timeline-dot {
  width: 7px;
  height: 7px;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.timeline-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.timeline-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.timeline-status {
  font-size: 11px;
  color: var(--fg-2);
}

.timeline-time {
  font-size: 10px;
  color: var(--faint);
}

.timeline-meta,
.timeline-note {
  font-size: 10.5px;
  color: var(--muted);
}
</style>
