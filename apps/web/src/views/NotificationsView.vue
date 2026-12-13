<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import Pagination from '../components/table/Pagination.vue';
import NotificationItem from '../components/notify/NotificationItem.vue';
import { ApiError } from '../api/client';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem as NotificationRow,
} from '../api/notifications';

const router = useRouter();

const items = ref<NotificationRow[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const unreadCount = ref(0);
const loading = ref(true);
const error = ref('');
const marking = ref(false);

let timer: ReturnType<typeof setInterval> | null = null;

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载消息失败，请稍后重试';
}

async function loadList(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listNotifications({
      page: page.value,
      pageSize: pageSize.value,
    });
    items.value = response.items;
    total.value = response.total;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function refreshUnread(): Promise<void> {
  try {
    const response = await getUnreadCount();
    unreadCount.value = response.count;
  } catch {
    // 轮询失败静默处理，避免打断阅读。
  }
}

async function handleRead(id: string): Promise<void> {
  const target = items.value.find((item) => item.id === id);
  if (!target || target.readAt !== null) {
    return;
  }
  marking.value = true;
  try {
    await markNotificationRead(id);
    target.readAt = new Date().toISOString();
    unreadCount.value = Math.max(0, unreadCount.value - 1);
    if (target.link) {
      await router.push(target.link);
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    marking.value = false;
  }
}

async function handleReadAll(): Promise<void> {
  if (unreadCount.value === 0 || marking.value) return;
  marking.value = true;
  try {
    await markAllNotificationsRead();
    const now = new Date().toISOString();
    items.value = items.value.map((item) => (item.readAt ? item : { ...item, readAt: now }));
    unreadCount.value = 0;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    marking.value = false;
  }
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await loadList();
}

onMounted(async () => {
  await Promise.all([loadList(), refreshUnread()]);
  timer = setInterval(() => {
    void refreshUnread();
  }, 30000);
});

onUnmounted(() => {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
});
</script>

<template>
  <section class="notifications-view">
    <header class="notifications-head">
      <div>
        <h1>消息中心</h1>
        <p class="notifications-subtitle">未读 {{ unreadCount }} 条</p>
      </div>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="unreadCount === 0 || marking"
        :loading="marking"
        @click="handleReadAll"
      >
        全部已读
      </BaseButton>
    </header>

    <BaseLoading v-if="loading" size="lg" text="消息加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="loadList" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无消息" />

    <template v-else>
      <div class="notifications-list">
        <NotificationItem
          v-for="item in items"
          :key="item.id"
          :notification="item"
          @read="handleRead"
        />
      </div>

      <Pagination
        :page="page"
        :page-size="pageSize"
        :total="total"
        @update:page="handlePageChange"
      />
    </template>
  </section>
</template>

<style scoped>
.notifications-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.notifications-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.notifications-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.notifications-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.notifications-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
</style>
