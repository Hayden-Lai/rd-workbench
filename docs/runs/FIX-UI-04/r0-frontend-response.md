# FIX-UI-04 第 0 轮 frontend 原始回复（2026-12-16 02:48:26 北京时间）

<details><summary>思考过程</summary>

We need modify SalesHomeCard.vue and spec. Need inspect requirements. We need output entire files. Need careful about types.

Spec says add function contentStatusLabel(status: string): string using (status ?? '').toLowerCase(). But TypeScript strict: status param string, status ?? '' is okay though redundant. CONTENT_STATUS_LABEL typed Record<ContentDemandStatus, string> currently. If we add 5 keys that are not in ContentDemandStatus, TS error. We cannot modify api/content.ts. Could type CONTENT_STATUS_LABEL as Record<string, string> because keys now include lowercase strings beyond ContentDemandStatus. The existing map is Record<ContentDemandStatus, string>. Need change to Record<string,string> or maybe const CONTENT_STATUS_LABEL: Record<string,string> to include new keys. But spec DoD says contains all keys. We can use `Record<string, string>`; contentStatusLabel indexes with string. This is minimal and allowed. The template uses demand.status typed ContentDemandStatus; pass to function status:string okay.

But maybe also support STATUS? SUPPORT_STATUS_LABEL remains Record<SupportTicketStatus, string>. Don't alter.

Need preserve tests 6 existing, add 4 specified. But test spec suggests using `as never` to bypass type because ContentDemandStatus type only lowercase. Existing CONTENT_ITEM status property type ContentDemandStatus. For uppercase tests they use `status: 'CLAIMED' as never`. This is allowed? Hard rule says no any/@ts-ignore, but as never? They explicitly provided. okay. But maybe our lint strict? `as never` may be okay. Use exactly.

We must think about `contentStatusLabel(status: string)`: `(status ?? '').toLowerCase()` has issue if status = null at runtime but typed string. Actually `status ?? ''` handles. Return map index. Map Record<string,string> can index any string. noImplicitAny? fine.

Could we also maintain function before template. Fine.

Potential issue: need perhaps contentItems status now actual uppercase from backend despite interface. Our display fixed.

But must ensure existing test "渲染支持单与内容需求列表及两个快捷按钮" still passes: CONTENT_ITEM status 'submitted' -> map `submitted: 已提交` exists. Good.

Need modify component as full file. Keep exact plus mapping expanded, typing changed, function added, template changed line.

Spec says "查表前把状态转小写"; "未知状态显示未知状态"; new mapping. Good.

Need ensure no hardcoded colors introduced? Already existing styles with var. No changes. Fine.

Let's produce JSON metadata with status DONE, files two paths, self_review. Need concerns maybe mention type widened Record<string,string> because ContentDemandStatus type readonly file not updated. Also no extra modifications. Additionally note existing spec test 7.1 uses as never, complies typed string. Could mention no concern.

Need output entire SalesHomeCard.vue and spec. Must be careful to include entire spec. We can copy existing and append 4 its before closing describe. Existing spec has 6 its? It currently shows 6? Let's count: 1 render, 2 support empty, 3 content empty, 4 support error, 5 content error, 6 click support row. Yes 6. We append 4. Need ensure import maybe unchanged. No extra imports. The test uses CONTENT_ITEM spread with status override. Since CONTENT_ITEM object type has status: ContentDemandStatus. Spreading then status as never works? `{ ...CONTENT_ITEM, status: 'CLAIMED' as never }` okay. No type issue? The object inferred status type never? Actually `as never` fine.

Need maybe mockedContent mockResolvedValue expects Promise<ContentDemandListResponse>. Items array is `ContentDemand[]`. An object with status never is assignable to ContentDemandStatus because never assignable to union. okay.

But note `status: 'CLAIMED' as never` is used; ESLint might ban no-explicit-any? no. `as never` maybe could trigger `@typescript-eslint/no-unnecessary-type-assertion`? probably no because 'CLAIMED' is not assignable. no issue.

Need ensure the new function uses map typed as Record<string, string>, but when accessing `CONTENT_STATUS_LABEL[status.toLowerCase()]` returns string | undefined? In TS with noUncheckedIndexedAccess? likely not enabled? But `?? '未知状态'` fine. If noUncheckedIndexedAccess, type `string | undefined`; nullish coalescing okay.

Could use `const key = (status ?? '').toLowerCase(); return CONTENT_STATUS_LABEL[key] ?? '未知状态';`. Good.

Need maybe include `contentStatusLabel` in template. In SFC script setup, function accessible. Good.

Let's draft component full. Potential issue: import order? Fine.

Now write.

Need output first JSON then file blocks. Ensure no prose.

</details>

{"status":"DONE","files":["apps/web/src/components/dashboard/SalesHomeCard.vue","apps/web/src/components/dashboard/SalesHomeCard.spec.ts"],"needs":[],"concerns":["将 CONTENT_STATUS_LABEL 类型从 Record<ContentDemandStatus, string> 放宽为 Record<string, string>，因为需要补齐的 5 个状态不在 apps/web/src/api/content.ts 的 ContentDemandStatus 联合类型中，而该文件属只读范围。","规格提供的用例中 status: 'CLAIMED' as never 与原内容保持一致，可绕过接口类型限制模拟后端真实大写返回值。"],"self_review":"D1 已按规格 FIX-UI-04 补齐 15 个中文状态映射、新增 contentStatusLabel 归一化大写状态并返回未知状态，视觉与权限不变；D2 在 describe 内追加 4 个用例且未改动已有 6 个用例；D3 无 any/@ts-ignore/v-html，未改禁止文件，样式仍使用 CSS 变量。"}

<<<FILE path="apps/web/src/components/dashboard/SalesHomeCard.vue">>>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  listSupportTickets,
  type SupportTicket,
  type SupportTicketStatus,
} from '../../api/support';
import {
  listContentDemands,
  type ContentDemand,
  type ContentDemandStatus,
} from '../../api/content';

const router = useRouter();

const supportItems = ref<SupportTicket[]>([]);
const supportLoading = ref(true);
const supportError = ref(false);

const contentItems = ref<ContentDemand[]>([]);
const contentLoading = ref(true);
const contentError = ref(false);

const SUPPORT_STATUS_LABEL: Record<SupportTicketStatus, string> = {
  pending_evaluation: '待评估',
  claimed: '已认领',
  processing: '处理中',
  pending_rd_acceptance: '待研发确认',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已取消',
};

const CONTENT_STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  submitted: '已提交',
  under_review: '评估中',
  approved: '已通过',
  pooled: '已入池',
  assigned: '已指派',
  claimed: '已认领',
  in_progress: '进行中',
  executing: '执行中',
  pending_review: '待审核',
  done: '已完成',
  published: '已发布',
  confirmed: '已确认',
  withdrawn: '已撤回',
  rejected: '已驳回',
};

function contentStatusLabel(status: string): string {
  const key = (status ?? '').toLowerCase();
  return CONTENT_STATUS_LABEL[key] ?? '未知状态';
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16).replace('T', ' ');
  }
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}

async function loadSupport(): Promise<void> {
  supportLoading.value = true;
  supportError.value = false;
  try {
    const result = await listSupportTickets({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    supportItems.value = result.items;
  } catch {
    supportError.value = true;
    supportItems.value = [];
  } finally {
    supportLoading.value = false;
  }
}

async function loadContent(): Promise<void> {
  contentLoading.value = true;
  contentError.value = false;
  try {
    const result = await listContentDemands({ page: 1, pageSize: 5 });
    contentItems.value = result.items;
  } catch {
    contentError.value = true;
    contentItems.value = [];
  } finally {
    contentLoading.value = false;
  }
}

function goSupport(id: string): void {
  void router.push(`/support/${id}`);
}

function goContent(id: number): void {
  void router.push(`/content/${id}`);
}

function goNewSupport(): void {
  void router.push('/support/new');
}

function goNewContent(): void {
  void router.push('/content/new');
}

onMounted(() => {
  void loadSupport();
  void loadContent();
});
</script>

<template>
  <div class="sales-home" data-testid="sales-home-card">
    <div class="sales-lists">
      <el-card
        class="sales-panel"
        shadow="never"
        data-testid="sales-support-panel"
      >
        <template #header>我提交的支持单</template>

        <el-skeleton v-if="supportLoading" :rows="3" animated />

        <template v-else-if="supportError">
          <el-alert
            type="error"
            :closable="false"
            show-icon
            class="sales-error"
          >
            <template #title>支持单列表加载失败</template>
          </el-alert>
          <el-button
            data-testid="support-retry"
            size="small"
            link
            type="primary"
            class="sales-retry"
            @click="loadSupport"
          >
            重试
          </el-button>
        </template>

        <el-empty
          v-else-if="supportItems.length === 0"
          description="暂无支持单"
        >
          <el-button
            data-testid="empty-support-create"
            link
            type="primary"
            @click="goNewSupport"
          >
            提交支持单
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li
            v-for="ticket in supportItems"
            :key="ticket.id"
            class="sales-list-item"
          >
            <button
              type="button"
              class="sales-row-button"
              @click="goSupport(ticket.id)"
            >
              <span class="sales-row-head">
                <span class="sales-row-no">{{ ticket.ticketNo }}</span>
                <span class="sales-row-title">{{ ticket.title }}</span>
              </span>
              <span class="sales-row-meta">
                {{ SUPPORT_STATUS_LABEL[ticket.status] ?? ticket.status }} ·
                {{ formatCreatedAt(ticket.createdAt) }}
              </span>
            </button>
          </li>
        </ul>
      </el-card>

      <el-card
        class="sales-panel"
        shadow="never"
        data-testid="sales-content-panel"
      >
        <template #header>内容需求</template>

        <el-skeleton v-if="contentLoading" :rows="3" animated />

        <template v-else-if="contentError">
          <el-alert
            type="error"
            :closable="false"
            show-icon
            class="sales-error"
          >
            <template #title>内容需求列表加载失败</template>
          </el-alert>
          <el-button
            data-testid="content-retry"
            size="small"
            link
            type="primary"
            class="sales-retry"
            @click="loadContent"
          >
            重试
          </el-button>
        </template>

        <el-empty
          v-else-if="contentItems.length === 0"
          description="暂无内容需求"
        >
          <el-button
            data-testid="empty-content-create"
            link
            type="primary"
            @click="goNewContent"
          >
            新建内容需求
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li
            v-for="demand in contentItems"
            :key="demand.id"
            class="sales-list-item"
          >
            <button
              type="button"
              class="sales-row-button"
              @click="goContent(demand.id)"
            >
              <span class="sales-row-head">
                <span class="sales-row-no">{{ demand.demandNo }}</span>
                <span class="sales-row-title">{{ demand.title }}</span>
              </span>
              <span class="sales-row-meta">
                {{ contentStatusLabel(demand.status) }} ·
                {{ formatCreatedAt(demand.createdAt) }}
              </span>
            </button>
          </li>
        </ul>
      </el-card>
    </div>

    <el-card
      class="sales-actions"
      shadow="never"
      data-testid="sales-quick-actions"
    >
      <template #header>快捷操作</template>
      <div class="sales-quick-grid">
        <el-button
          type="primary"
          class="sales-quick-button"
          @click="goNewSupport"
        >
          提交支持单
        </el-button>
        <el-button plain class="sales-quick-button" @click="goNewContent">
          新建内容需求
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.sales-home {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sales-lists {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.sales-panel,
.sales-actions {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.sales-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.sales-list-item {
  margin: 0;
  padding: 0;
}

.sales-row-button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  text-align: left;
  cursor: pointer;
}

.sales-row-button:hover {
  border-color: var(--accent-border);
}

.sales-row-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.sales-row-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.sales-row-no {
  flex: none;
  color: var(--muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.sales-row-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 550;
}

.sales-row-meta {
  flex: none;
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}

.sales-error {
  align-items: flex-start;
  margin-bottom: 8px;
}

.sales-retry {
  margin: 0;
}

.sales-quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

@media (max-width: 1100px) {
  .sales-lists {
    grid-template-columns: 1fr;
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/SalesHomeCard.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('../../api/support', () => ({
  listSupportTickets: vi.fn(),
}));

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
}));

import SalesHomeCard from './SalesHomeCard.vue';
import { listSupportTickets } from '../../api/support';
import { listContentDemands } from '../../api/content';
import type { SupportTicketListResponse } from '../../api/support';
import type { ContentDemandListResponse } from '../../api/content';

const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);

const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = {
  id: '1',
  ticketNo: 'S-001',
  title: '支持单标题',
  customer: '客户A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P2',
  tier: 'S1',
  status: 'pending_evaluation',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

const CONTENT_ITEM: ContentDemandListResponse['items'][number] = {
  id: 1,
  demandNo: 'C-001',
  title: '内容需求标题',
  audience: '行业用户',
  expectedAt: '2026-12-25',
  kind: 'ARTICLE',
  refs: [],
  format: '公众号文章',
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

function mountCard() {
  return mount(SalesHomeCard, {
    global: {
      plugins: [ElementPlus],
    },
  });
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  pushMock.mockReset();
  mockedSupport.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedContent.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('sales home card', () => {
  it('渲染支持单与内容需求列表及两个快捷按钮', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });
    mockedContent.mockResolvedValue({
      items: [CONTENT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).toContain('内容需求');
    expect(wrapper.text()).toContain('支持单标题');
    expect(wrapper.text()).toContain('内容需求标题');
    expect(wrapper.text()).toContain('提交支持单');
    expect(wrapper.text()).toContain('新建内容需求');
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('支持单列表为空时显示空状态与新建按钮', async () => {
    mockedContent.mockResolvedValue({
      items: [CONTENT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    expect(wrapper.find('[data-testid="empty-support-create"]').exists()).toBe(true);
  });

  it('内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    expect(wrapper.find('[data-testid="empty-content-create"]').exists()).toBe(true);
  });

  it('支持单加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedSupport
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: [SUPPORT_ITEM],
        page: 1,
        pageSize: 5,
        total: 1,
      });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('支持单列表加载失败');
    const retry = wrapper.find('[data-testid="support-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('支持单标题');
    expect(wrapper.text()).not.toContain('支持单列表加载失败');
  });

  it('内容需求加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedContent
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: [CONTENT_ITEM],
        page: 1,
        pageSize: 5,
        total: 1,
      });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('内容需求列表加载失败');
    const retry = wrapper.find('[data-testid="content-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('内容需求标题');
    expect(wrapper.text()).not.toContain('内容需求列表加载失败');
  });

  it('点击支持单行跳转支持单详情', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    const row = wrapper.find('.sales-row-button');
    expect(row.exists()).toBe(true);
    await row.trigger('click');
    expect(pushMock).toHaveBeenCalledWith('/support/1');
  });

  it('内容需求状态为大写 CLAIMED 时显示「已认领」', async () => {
    mockedContent.mockResolvedValue({
      items: [{ ...CONTENT_ITEM, status: 'CLAIMED' as never }],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('已认领');
    expect(wrapper.text()).not.toContain('CLAIMED');
  });

  it('内容需求状态为大写 EXECUTING 时显示「执行中」', async () => {
    mockedContent.mockResolvedValue({
      items: [{ ...CONTENT_ITEM, status: 'EXECUTING' as never }],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('执行中');
    expect(wrapper.text()).not.toContain('EXECUTING');
  });

  it('内容需求状态为小写 claimed 时仍显示「已认领」', async () => {
    mockedContent.mockResolvedValue({
      items: [{ ...CONTENT_ITEM, status: 'claimed' }],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('已认领');
    expect(wrapper.text()).not.toContain('claimed');
  });

  it('内容需求状态为未知值时显示「未知状态」而非英文原值', async () => {
    mockedContent.mockResolvedValue({
      items: [{ ...CONTENT_ITEM, status: 'SOME_NEW_STATUS' as never }],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('未知状态');
    expect(wrapper.text()).not.toContain('SOME_NEW_STATUS');
  });
});
<<<END>>>