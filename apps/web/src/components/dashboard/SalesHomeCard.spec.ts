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
