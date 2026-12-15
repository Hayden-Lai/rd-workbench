import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

class ResizeObserverMock {
  observe(): void {
    // jsdom 无 ResizeObserver，Element Plus 表格需要此 API。
  }

  unobserve(): void {
    // jsdom 无 ResizeObserver，Element Plus 表格需要此 API。
  }

  disconnect(): void {
    // jsdom 无 ResizeObserver，Element Plus 表格需要此 API。
  }
}

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/support', () => ({ listSupportTickets: vi.fn() }));

import SupportListView from './SupportListView.vue';
import { listSupportTickets } from '../../api/support';
import type { SupportTicket } from '../../api/support';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listSupportTickets);

const ITEMS: SupportTicket[] = [
  {
    id: '1',
    ticketNo: 'ST-20261214-0001',
    title: '设备无法启动',
    customer: '客户甲',
    model: 'M1',
    fwVersion: '1.0.0',
    issue: '设备无法启动',
    repro: '上电',
    expectedAt: '2026-12-20',
    contact: '张三',
    priority: 'P1',
    tier: 'S2',
    status: 'pending_evaluation',
    submitterName: '销售一',
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
  },
];

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(SupportListView, {
    global: { plugins: [pinia, ElementPlus] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({
    items: ITEMS,
    page: 1,
    pageSize: 20,
    total: 1,
  });
});

describe('support list roles', () => {
  it('销售仅显示我提交的页签，请求 scope=mine 且无分数列', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view']);
    await flushPromises();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).not.toContain('内部支持');
    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'mine' }),
    );
    expect(wrapper.text()).not.toContain('分数');
    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('结算');
  });

  it('研发显示两个页签，切换内部支持请求 scope=all', async () => {
    const wrapper = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(wrapper.text()).toContain('内部支持');

    const internal = wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text() === '内部支持');
    await internal?.trigger('click');
    await flushPromises();
    expect(mockedList).toHaveBeenLastCalledWith(
      expect.objectContaining({ scope: 'all' }),
    );
  });

  it('非销售角色默认打开内部支持并请求 scope=all', async () => {
    mountView(['engineer'], ['support.view']);
    await flushPromises();

    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'all' }),
    );
  });

  it('销售角色默认打开我提交的支持单并请求 scope=mine', async () => {
    mountView(['sales_ops'], ['support.view']);
    await flushPromises();

    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'mine' }),
    );
  });
});

describe('support list states', () => {
  it('加载、空、错误、无权限状态', async () => {
    mockedList.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['engineer'], ['support.view']);
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(empty.text()).toContain('暂无支持单');

    mockedList.mockRejectedValue(new Error('boom'));
    const failed = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(failed.text()).toContain('加载支持单失败');
    expect(failed.text()).toContain('重试');

    mockedList.mockClear();
    const forbidden = mountView(['engineer'], []);
    await flushPromises();
    expect(forbidden.text()).toContain('无权限访问支持中心');
    expect(mockedList).not.toHaveBeenCalled();
  });
});
