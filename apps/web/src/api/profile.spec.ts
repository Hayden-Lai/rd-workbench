import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./client', () => ({
  get: vi.fn(),
  patch: vi.fn(),
  put: vi.fn(),
}));

import { get, patch, put } from './client';
import {
  changePassword,
  getProfile,
  updateNotificationPrefs,
  updateProfile,
} from './profile';
import type { NotificationPrefs, ProfileInfo } from './profile';

const mockedGet = vi.mocked(get);
const mockedPatch = vi.mocked(patch);
const mockedPut = vi.mocked(put);

const PREFS: NotificationPrefs = {
  quietHoursEnabled: false,
  quietStart: null,
  quietEnd: null,
  channels: { inApp: true, wecom: false },
};
const PROFILE: ProfileInfo = {
  id: 1,
  username: 'alice',
  displayName: '爱丽丝',
  email: null,
  phone: null,
  primaryRoleId: 1,
  kpiRoleId: 2,
  orgUnitId: 3,
  wecomUserid: null,
  status: 'active',
  mustChangePassword: false,
  notificationPrefs: PREFS,
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(PROFILE);
  mockedPatch.mockResolvedValue(PROFILE);
  mockedPut.mockResolvedValue(undefined);
});

describe('profile api', () => {
  it('资料、改密码与通知偏好路径正确', async () => {
    await getProfile();
    expect(mockedGet).toHaveBeenCalledWith('/profile');

    await updateProfile({ displayName: '新名字' });
    expect(mockedPatch).toHaveBeenCalledWith('/profile', {
      body: { displayName: '新名字' },
    });

    await changePassword({ oldPassword: 'old', newPassword: 'new12345' });
    expect(mockedPut).toHaveBeenCalledWith('/profile/password', {
      body: { oldPassword: 'old', newPassword: 'new12345' },
    });

    await updateNotificationPrefs(PREFS);
    expect(mockedPut).toHaveBeenCalledWith('/profile/notification-prefs', {
      body: PREFS,
    });
  });
});
