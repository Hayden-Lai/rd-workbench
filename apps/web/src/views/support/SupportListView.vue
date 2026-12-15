<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import Pagination from '../../components/table/Pagination.vue';
import SupportStatusTag from '../../components/support/SupportStatusTag.vue';
import SupportPriorityTag from '../../components/support/SupportPriorityTag.vue';
import SupportTierTag from '../../components/support/SupportTierTag.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  listSupportTickets,
  type SupportTicket,
} from '../../api/support';

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('support.view'));
const canCreate = computed(() => hasPermission('support.create'));
const isSales = computed(() => sessionStore.roles.includes('sales_ops'));

const activeTab = ref<'mine' | 'all'>(isSales.value ? 'mine' : 'all');
const items = ref<SupportTicket[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const priorityFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) return;
  loading.value = true;
  error.value = '';
  try {
    const response = await listSupportTickets({
      page: page.value,
      pageSize: pageSize.value,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
      ...(priorityFilter.value ? { priority: priorityFilter.value } : {}),
      ...(keyword.value.trim() ? { keyword: keyword.value.trim() } : {}),
      scope: activeTab.value === 'all' ? 'all' : 'mine',
    });
    items.value = response.items;
    total.value = response.total;
    page.value = response.page;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function switchTab(tab: 'mine' | 'all'): Promise<void> {
  if (activeTab.value === tab) return;
  activeTab.value = tab;
  page.value = 1;
  await load();
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

function openDetail(id: string): void {
  void router.push(`/support/${id}`);
}

onMounted(load);
</script>

<template>
  <section class="support-list">
    <header class="support-head">
      <div>
        <h1>支持中心</h1>
        <p class="support-subtitle">客户支持单提交、处理与验收</p>
      </div>
      <BaseButton
        v-if="canCreate"
        type="button"
        variant="primary"
        size="sm"
        @click="router.push('/support/new')"
      >
        新建支持单
      </BaseButton>
    </header>

    <BaseError
      v-if="!canView"
      description="无权限访问支持中心（403）"
    />

    <template v-else>
      <div class="support-tabs">
        <button
          type="button"
          class="support-tab"
          :class="{ 'support-tab--active': activeTab === 'mine' }"
          @click="switchTab('mine')"
        >
          我提交的支持单
        </button>
        <button
          v-if="!isSales"
          type="button"
          class="support-tab"
          :class="{ 'support-tab--active': activeTab === 'all' }"
          @click="switchTab('all')"
        >
          内部支持
        </button>
      </div>

      <div class="support-filters">
        <select v-model="statusFilter" aria-label="状态筛选" @change="load">
          <option value="">全部状态</option>
          <option value="pending_evaluation">待评估</option>
          <option value="claimed">已领取</option>
          <option value="processing">处理中</option>
          <option value="pending_rd_acceptance">待研发验收</option>
          <option value="pending_review">待审核</option>
          <option value="closed">已关闭</option>
          <option value="cancelled">已作废</option>
        </select>
        <select v-model="priorityFilter" aria-label="优先级筛选" @change="load">
          <option value="">全部优先级</option>
          <option value="P0">P0</option>
          <option value="P1">P1</option>
          <option value="P2">P2</option>
          <option value="P3">P3</option>
        </select>
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索单号/客户/型号"
          @keyup.enter="load"
        />
      </div>

      <BaseLoading v-if="loading" size="lg" text="支持单加载中..." />
      <BaseError v-else-if="error" retryable :description="error" @retry="load" />
      <BaseEmpty v-else-if="items.length === 0" description="暂无支持单" />

      <template v-else>
        <div class="support-table-wrap">
          <table class="support-table">
            <thead>
              <tr>
                <th>单号</th>
                <th>客户</th>
                <th>型号</th>
                <th>问题摘要</th>
                <th>档位</th>
                <th>优先级</th>
                <th>状态</th>
                <th>期望时间</th>
                <th>提交人</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td class="ticket-no">{{ item.ticketNo }}</td>
                <td>{{ item.customer }}</td>
                <td>{{ item.model ?? '—' }}</td>
                <td class="issue-cell">{{ item.issue }}</td>
                <td><SupportTierTag :tier="item.tier" /></td>
                <td><SupportPriorityTag :priority="item.priority" /></td>
                <td><SupportStatusTag :status="item.status" /></td>
                <td>{{ item.expectedAt ?? '—' }}</td>
                <td>{{ item.submitterName || '—' }}</td>
                <td>
                  <BaseButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    @click="openDetail(item.id)"
                  >
                    查看详情
                  </BaseButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <Pagination
          :page="page"
          :page-size="pageSize"
          :total="total"
          @update:page="handlePageChange"
        />
      </template>
    </template>
  </section>
</template>

<style scoped>
.support-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.support-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.support-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.support-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.support-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--border);
}

.support-tab {
  padding: 7px 10px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 11.5px;
}

.support-tab--active {
  border-bottom-color: var(--accent);
  color: var(--accent);
}

.support-filters {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.support-filters select,
.support-filters input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.support-filters input {
  min-width: 210px;
}

.support-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.support-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.support-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.support-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.support-table tr:last-child td {
  border-bottom: 0;
}

.ticket-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.issue-cell {
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
