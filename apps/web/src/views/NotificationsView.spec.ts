import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock('../api/notifications', () => ({
  listNotifications: vi.fn(),
  getUnreadCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

import NotificationsView from './NotificationsView.vue';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import type { NotificationItem } from '../api/notifications';

const mockedList = vi.mocked(listNotifications);
const mockedUnread = vi.mocked(getUnreadCount);
const mockedRead = vi.mocked(markNotificationRead);
const mockedReadAll = vi.mocked(markAllNotificationsRead);

const ITEMS: NotificationItem[] = [
  {
    id: '1',
    event: 'evidence.reminder',
    title: '证据提交提醒',
    body: '任务 A 证据即将截止',
    link: '/tasks/1',
    readAt: null,
    createdAt: '2026-12-13T02:00:00Z',
  },
  {
    id: '2',
    event: 'cycle.timeout',
    title: '周期变更待审批',
    body: '申请已超时',
    link: null,
    readAt: null,
    createdAt: '2026-12-12T02:00:00Z',
  },
];

function mountView() {
  return mount(NotificationsView, {
    global: { plugins: [ElementPlus] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({ items: ITEMS, page: 1, pageSize: 20, total: 2 });
  mockedUnread.mockResolvedValue({ count: 2 });
  mockedRead.mockResolvedValue(undefined);
  mockedReadAll.mockResolvedValue(undefined);
});

describe('notifications', () => {
  it('渲染列表、点击已读、全部已读、空态与轮询', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('证据提交提醒');
    expect(wrapper.text()).toContain('周期变更待审批');
    expect(wrapper.findAll('.notification-item--unread')).toHaveLength(2);

    await wrapper.find('.notification-item').trigger('click');
    await flushPromises();
    expect(mockedRead).toHaveBeenCalledWith('1');
    expect(mockedUnread).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/tasks/1');

    await wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '全部已读')
      ?.trigger('click');
    await flushPromises();
    expect(mockedReadAll).toHaveBeenCalled();
    expect(wrapper.text()).toContain('未读 0 条');

    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView();
    await flushPromises();
    expect(empty.text()).toContain('暂无消息');

    wrapper.unmount();
    empty.unmount();
  });

  it('每 30 秒刷新未读计数', async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mountView();
      await vi.advanceTimersByTimeAsync(0);
      expect(mockedUnread).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(30000);
      expect(mockedUnread).toHaveBeenCalledTimes(2);
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });
});
