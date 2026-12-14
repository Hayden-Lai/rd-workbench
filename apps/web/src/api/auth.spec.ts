import { setActivePinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMe, login, logout } from './auth';
import { get, post } from './client';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

vi.mock('./client', () => ({
  get: vi.fn(),
  post: vi.fn(),
}));

const user = {
  id: 1,
  username: 'alice',
  displayName: '爱丽丝',
  mustChangePassword: false,
};

describe('auth api', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('login 使用 POST /auth/login 并传递 remember', async () => {
    vi.mocked(post).mockResolvedValue({ user });

    await login({ username: 'alice', password: 'secret', remember: true });

    expect(post).toHaveBeenCalledWith('/auth/login', {
      body: { username: 'alice', password: 'secret', remember: true },
    });
  });

  it('logout 使用 POST /auth/logout', async () => {
    vi.mocked(post).mockResolvedValue(undefined);

    await logout();

    expect(post).toHaveBeenCalledWith('/auth/logout');
  });

  it('getMe 使用 GET /auth/me', async () => {
    vi.mocked(get).mockResolvedValue({
      user,
      roles: ['engineer'],
      permissions: [],
      scopes: {},
    });

    await expect(getMe()).resolves.toEqual({
      user,
      roles: ['engineer'],
      permissions: [],
      scopes: {},
    });
    expect(get).toHaveBeenCalledWith('/auth/me');
  });

  it('服务端返回 roles 时 session 取到', async () => {
    vi.mocked(get).mockResolvedValue({
      user,
      roles: ['engineer', 'sales_ops'],
      permissions: [],
      scopes: {},
    });

    const pinia = createAppPinia();
    setActivePinia(pinia);
    const session = useSessionStore();

    await session.fetchMe();

    expect(session.roles).toEqual(['engineer', 'sales_ops']);
  });
});
