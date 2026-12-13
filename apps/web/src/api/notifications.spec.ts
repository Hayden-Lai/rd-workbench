import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./client', () => ({
  get: vi.fn(),
  post: vi.fn(),
}));

import { get, post } from './client';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notifications';

const mockedGet = vi.mocked(get);
const mockedPost = vi.mocked(post);

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockImplementation(async (path: string) => {
    if (path === '/notifications') {
      return { items: [], page: 1, pageSize: 20, total: 0 };
    }
    if (path === '/notifications/unread-count') {
      return { count: 3 };
    }
    throw new Error(`unexpected get ${path}`);
  });
  mockedPost.mockResolvedValue(undefined);
});

describe('notifications api', () => {
  it('请求路径与参数正确', async () => {
    await listNotifications({ page: 2, pageSize: 10 });
    expect(mockedGet).toHaveBeenCalledWith('/notifications', {
      query: { page: 2, pageSize: 10 },
    });

    await markNotificationRead('9');
    expect(mockedPost).toHaveBeenCalledWith('/notifications/9/read');

    await markAllNotificationsRead();
    expect(mockedPost).toHaveBeenCalledWith('/notifications/read-all');

    const unread = await getUnreadCount();
    expect(unread.count).toBe(3);
    expect(mockedGet).toHaveBeenCalledWith('/notifications/unread-count');
  });
});
