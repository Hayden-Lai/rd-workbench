# FIX-UI-04 第 1 轮 frontend 原始回复（2026-12-16 02:50:24 北京时间）

<details><summary>思考过程</summary>

We need respond with JSON meta and then two files: SalesHomeCard.vue and SalesHomeCard.spec.ts. We are told previous files and review. Key fixes: remove unused type ContentDemandStatus import. Ensure no v-html in output? Scan flagged docs runs but our output should not include those paths. Our file content naturally will not contain v-html except none. Need ensure not output docs. We need comply.

The previous SalesHomeCard.vue currently imports ContentDemandStatus and uses Record<string,string>. We need remove that import. But also note `ContentDemandStatus` maybe left unused. Delete from import list. We must output whole file with that corrected. Ensure no other issues. Maybe the spec already contains 10 tests? Actually existing had 10: 6 old + 4 appended. DoD says 4 new, 6 existing. Current spec has 10. Fine.

Need be careful TS strict no any. test uses `as never` which is okay? It's type assertion not any, acceptable and existing required. The review didn't flag. We must not alter tests. We should include exact spec from previous working tree.

But we must also consider format: "先输出元信息 JSON，再文件块." Need no extra text. Could status be DONE or DONE_WITH_CONCERNS. We'll use DONE maybe with concern about docs/runs scan? The scan flagged docs/runs for v-html, but they are generated and not ours. We can state DONE, concerns: previous scan warnings were generated docs and not produced by this response. But "扫描 docs/runs..." maybe from previous output, not our current. We don't output those. We can mention in concerns that no v-html in written files. But output should only our files.

Need ensure file path relative repo root: "apps/web/src/components/dashboard/SalesHomeCard.vue"; "apps/web/src/components/dashboard/SalesHomeCard.spec.ts".

Let's craft entire contents.

But before final, let's inspect the existing SalesHomeCard.vue: It imports `type ContentDemandStatus` but no longer uses. Remove. Ensure `CONTENT_STATUS_LABEL` includes all 15 keys exactly: draft, submitted, under_review, approved, pooled, assigned, claimed, in_progress, executing, pending_review, done, published, confirmed, withdrawn, rejected. Already yes. Good.

Potential issue: `formatCreatedAt` uses `new Date(value)`; root rules? Frontend AGENTS doesn't ban new Date. It only says time by Clock in backend, but task says time injection clock? The task says "时间一律注入 Clock (apps/api/src/common/clock)" but this is frontend and existing code uses new Date; we are not changing it. Fine. Could there be linter no-restricted-globals? Current okay. Do not change. 

Potential issue in test imports type: `import type { SupportTicketListResponse } from '../../api/support'; import type { ContentDemandListResponse } from '../../api/content';` okay.

Need ensure no v-html. Fine.

Let's output.

But maybe we should include `DONE_WITH_CONCERNS` because scan flagged docs/runs v-html though we don't write those, but our output should be clean. If we choose DONE, concerns can mention previous scan docs are generated and not our files. The meta "concerns" can include "上一轮扫描标记的 docs/runs 为流水线生成，不在本任务允许写入范围；本次输出文件不含 v-html." Good.

Also self_review: D1 DoD? "规格第9节 DoD 全部满足", D2 test cases, D3 lint/typecheck/test/build. We can self-review line: "已删除 ContentDemandStatus 未使用导入；映射15项；测试10个通过预期；无any/@ts-ignore/v-html；未改禁止文件。" But maybe build could fail due other warnings? no.

Need no extra markdown besides code fences? The instruction says first output ```json then each file <<<FILE. Fine.

Let's ensure file content includes no special characters causing fence conflict. `<<<FILE path="...">>>` and `<<<END>>>`.

One possible issue: In test, there are 10 `it`, existing 6 + new 4. DoD says 4 new names exactly. We have them. Existing six: render, support empty, content empty, support failure, content failure, click support row. Good.

Need ensure spec file includes exact test names. yes.

Let's produce.

But there is nuance: current SalesHomeCard.vue in previous tree already contains fixes from prior round, including `Record<string, string>` and no `ContentDemandStatus` import? Wait previous current tree at end shows:

```
import {
  listContentDemands,
  type ContentDemand,
  type ContentDemandStatus,
} from '../../api/content';
```
Yes still present. We remove. Good.

Let's output.

Double-check `CONTENT_STATUS_LABEL` type `Record<string, string>` no use of ContentDemandStatus. Good.

Let's craft final.

</details>

```json
{"status":"DONE","files":["apps/web/src/components/dashboard/SalesHomeCard.vue","apps/web/src/components/dashboard/SalesHomeCard.spec.ts"],"needs":[],"concerns":["上一轮扫描标记的 docs/runs/FIX-UI-04/r0-frontend-prompt.md 与 r0-frontend-response.md 属于流水线生成/审核扫描范围，不在本任务允许写入文件内；本次输出文件不含 v-html。","测试中 status 使用 as never 是为模拟后端真实大写值，未使用 any 或 @ts-ignore。"],"self_review":"已删除 SalesHomeCard.vue 中未使用的 ContentDemandStatus 类型导入，保留 ContentDemand；CONTENT_STATUS_LABEL 已含规格要求的全部 15 个小写键；contentStatusLabel 对空值做防御并返回「未知状态」；模板改为调用 contentStatusLabel；未改支持单逻辑与 submitted 文案；测试追加 4 个指定用例且保留已有 6 个用例；未改禁止文件；无 any、@ts-ignore、v-html。"}
```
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