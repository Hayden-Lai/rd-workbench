<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseModal from '../components/base/BaseModal.vue';
import BaseTag from '../components/base/BaseTag.vue';
import BaseToast from '../components/base/BaseToast.vue';
import Pagination from '../components/table/Pagination.vue';
import ContentDemandForm from '../components/content/ContentDemandForm.vue';
import ContentDemandReviewDialog from '../components/content/ContentDemandReviewDialog.vue';
import ContentDemandAssignDialog from '../components/content/ContentDemandAssignDialog.vue';
import ContentDemandActions from '../components/content/ContentDemandActions.vue';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { ApiError } from '../api/client';
import {
  assignContentDemand,
  claimContentDemand,
  confirmPublishContentDemand,
  createContentDemand,
  deleteContentDemand,
  listContentDemands,
  reviewContentDemand,
  withdrawContentDemand,
  type ContentDemand,
  type ContentDemandInput,
} from '../api/content';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(
  () =>
    hasPermission('content.request.create') ||
    hasPermission('content.request.view') ||
    hasPermission('content.request.review') ||
    hasPermission('content.request.claim') ||
    hasPermission('content.request.assign') ||
    hasPermission('content.request.delete'),
);
const canCreate = computed(() => hasPermission('content.request.create'));

const items = ref<ContentDemand[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');
const submitting = ref(false);

const createVisible = ref(false);
const reviewVisible = ref(false);
const assignVisible = ref(false);
const selected = ref<ContentDemand | null>(null);

const toastVisible = ref(false);
const toastMessage = ref('');

const currentUserId = computed(() => sessionStore.user?.id ?? 0);
const permissions = computed(() => sessionStore.permissions);

const STATUS_META: Record<
  string,
  { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  draft: { label: '草稿', color: 'default' },
  submitted: { label: '待评估', color: 'warning' },
  pooled: { label: '已入池', color: 'info' },
  rejected: { label: '已驳回', color: 'danger' },
  withdrawn: { label: '已撤回', color: 'default' },
  claimed: { label: '已认领', color: 'primary' },
  executing: { label: '执行中', color: 'primary' },
  pending_review: { label: '待审核', color: 'warning' },
  published: { label: '已发布', color: 'success' },
  confirmed: { label: '已确认', color: 'success' },
};

const KIND_LABEL: Record<string, string> = {
  ARTICLE: '文档',
  VIDEO: '视频',
  TUTORIAL: '课程',
  CASE_STUDY: '案例',
  WHITEPAPER: '白皮书',
  OTHER: '其他',
};

function statusMeta(status: string) {
  return STATUS_META[status] ?? { label: status, color: 'default' as const };
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载内容需求失败，请稍后重试';
}

function notify(message: string): void {
  toastMessage.value = message;
  toastVisible.value = true;
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const response = await listContentDemands({
      page: page.value,
      pageSize: pageSize.value,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
      ...(keyword.value.trim() ? { keyword: keyword.value.trim() } : {}),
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

async function runAction(action: () => Promise<unknown>, success: string): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await action();
    notify(success);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

async function submitCreate(input: ContentDemandInput): Promise<void> {
  await runAction(async () => {
    await createContentDemand(input);
    createVisible.value = false;
  }, '提交成功');
}

function openReview(demand: ContentDemand): void {
  selected.value = demand;
  reviewVisible.value = true;
}

function openAssign(demand: ContentDemand): void {
  selected.value = demand;
  assignVisible.value = true;
}

async function submitReview(input: {
  result: 'approve' | 'reject';
  reason: string;
}): Promise<void> {
  if (!selected.value) return;
  const id = selected.value.id;
  await runAction(async () => {
    await reviewContentDemand(id, input);
    reviewVisible.value = false;
  }, '评估已提交');
}

async function submitAssign(assigneeId: number): Promise<void> {
  if (!selected.value) return;
  const id = selected.value.id;
  await runAction(async () => {
    await assignContentDemand(id, assigneeId);
    assignVisible.value = false;
  }, '指派成功');
}

function claim(demand: ContentDemand): void {
  void runAction(() => claimContentDemand(demand.id), '认领成功');
}

function withdraw(demand: ContentDemand): void {
  void runAction(() => withdrawContentDemand(demand.id), '已撤回');
}

function confirmPublish(demand: ContentDemand): void {
  void runAction(() => confirmPublishContentDemand(demand.id), '已确认发布');
}

function remove(demand: ContentDemand): void {
  void runAction(() => deleteContentDemand(demand.id), '已删除');
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

onMounted(load);
</script>

<template>
  <section class="content-demand">
    <header class="content-head">
      <div>
        <h1>内容需求</h1>
        <p class="content-subtitle">销售内容需求提交、评估、指派与认领</p>
      </div>
      <BaseButton
        v-if="canCreate"
        type="button"
        variant="primary"
        size="sm"
        @click="createVisible = true"
      >
        新建内容需求
      </BaseButton>
    </header>

    <BaseError v-if="!canView" description="无权限访问内容需求（403）" />

    <template v-else>
      <div class="content-filters">
        <select v-model="statusFilter" aria-label="状态筛选" @change="load">
          <option value="">全部状态</option>
          <option value="submitted">待评估</option>
          <option value="pooled">已入池</option>
          <option value="claimed">已认领</option>
          <option value="executing">执行中</option>
          <option value="pending_review">待审核</option>
          <option value="published">已发布</option>
          <option value="confirmed">已确认</option>
          <option value="withdrawn">已撤回</option>
          <option value="rejected">已驳回</option>
        </select>
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索需求编号或标题"
          @keyup.enter="load"
        />
      </div>

      <p v-if="error" class="content-error" role="alert">{{ error }}</p>

      <BaseLoading v-if="loading" size="lg" text="内容需求加载中..." />
      <BaseEmpty v-else-if="items.length === 0" description="暂无内容需求" />

      <template v-else>
        <div class="content-table-wrap">
          <table class="content-table">
            <thead>
              <tr>
                <th>需求编号</th>
                <th>标题</th>
                <th>类型</th>
                <th>期望时间</th>
                <th>提交人</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="demand in items" :key="demand.id">
                <td class="demand-no">{{ demand.demandNo }}</td>
                <td>{{ demand.title }}</td>
                <td>{{ KIND_LABEL[demand.kind] ?? demand.kind }}</td>
                <td>{{ demand.expectedAt ?? '—' }}</td>
                <td>{{ demand.submitterId }}</td>
                <td>
                  <BaseTag :color="statusMeta(demand.status).color" size="sm">
                    {{ statusMeta(demand.status).label }}
                  </BaseTag>
                </td>
                <td>
                  <ContentDemandActions
                    :demand="demand"
                    :current-user-id="currentUserId"
                    :permissions="permissions"
                    @review="openReview(demand)"
                    @assign="openAssign(demand)"
                    @claim="claim(demand)"
                    @withdraw="withdraw(demand)"
                    @confirm-publish="confirmPublish(demand)"
                    @delete="remove(demand)"
                  />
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

    <BaseModal v-model:visible="createVisible" title="新建内容需求" :footer="false">
      <ContentDemandForm
        :submitting="submitting"
        @submit="submitCreate"
        @cancel="createVisible = false"
      />
    </BaseModal>

    <ContentDemandReviewDialog
      v-model:visible="reviewVisible"
      :submitting="submitting"
      @submit="submitReview"
      @cancel="reviewVisible = false"
    />

    <ContentDemandAssignDialog
      v-model:visible="assignVisible"
      :submitting="submitting"
      @submit="submitAssign"
      @cancel="assignVisible = false"
    />

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.content-demand {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.content-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.content-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.content-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.content-filters {
  display: flex;
  gap: 8px;
}

.content-filters select,
.content-filters input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.content-filters input {
  min-width: 220px;
}

.content-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.content-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.content-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.content-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.content-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.content-table tr:last-child td {
  border-bottom: 0;
}

.demand-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
</style>
