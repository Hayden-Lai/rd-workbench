<script setup lang="ts">
import { computed } from 'vue';
import type { NotificationItem } from '../../api/notifications';

const props = defineProps<{
  notification: NotificationItem;
}>();

const emit = defineEmits<{
  read: [id: string];
}>();

const unread = computed(() => props.notification.readAt === null);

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

function handleClick(): void {
  emit('read', props.notification.id);
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    handleClick();
  }
}
</script>

<template>
  <el-card
    class="notification-item"
    :class="{ 'notification-item--unread': unread }"
    shadow="never"
    role="button"
    tabindex="0"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <span v-if="unread" class="notification-dot" aria-label="未读"></span>
    <span class="notification-content">
      <span class="notification-title">{{ notification.title }}</span>
      <span class="notification-body">{{ notification.body }}</span>
      <span class="notification-time">{{ formatTime(notification.createdAt) }}</span>
    </span>
  </el-card>
</template>

<style scoped>
.notification-item {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease);
}

.notification-item:hover {
  border-color: var(--accent-border);
}

.notification-item--unread {
  background: var(--accent-soft);
}

.notification-item:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.notification-item :deep(.el-card__body) {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
}

.notification-dot {
  width: 7px;
  height: 7px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.notification-content {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.notification-title {
  font-size: 11.5px;
  font-weight: 550;
  color: var(--fg);
}

.notification-item--unread .notification-title {
  font-weight: 700;
}

.notification-body {
  font-size: 11px;
  color: var(--muted);
}

.notification-time {
  font-size: 10px;
  color: var(--faint);
}
</style>
