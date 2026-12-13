import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';

vi.mock('../api/profile', () => ({
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  getNotificationPrefs: vi.fn(),
  updateNotificationPrefs: vi.fn(),
}));

import ProfileView from './ProfileView.vue';
import { getProfile } from '../api/profile';
import type { ProfileInfo } from '../api/profile';

const mockedGet = vi.mocked(getProfile);

const PROFILE: ProfileInfo = {
  id: 1,
  username: 'alice',
  displayName: '爱丽丝',
  email: 'alice@example.com',
  phone: '13800000000',
  primaryRoleId: 1,
  kpiRoleId: 2,
  orgUnitId: 3,
  wecomUserid: null,
  status: 'active',
  mustChangePassword: false,
  notificationPrefs: {
    quietHoursEnabled: false,
    quietStart: null,
    quietEnd: null,
    channels: { inApp: true, wecom: false },
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(PROFILE);
});

describe('ProfileView', () => {
  it('改密码表单、强度提示、确认不一致禁用、通知偏好保存', async () => {
    const wrapper = mount(ProfileView);
    await flushPromises();

    const passwordInputs = wrapper.findAll('input[type="password"]');
    expect(passwordInputs).toHaveLength(3);

    await passwordInputs[1]?.setValue('abcdefgh');
    expect(wrapper.text()).toContain('密码强度：弱');
    await passwordInputs[1]?.setValue('abc12345');
    expect(wrapper.text()).toContain('密码强度：强');

    await passwordInputs[0]?.setValue('OldPass123');
    await passwordInputs[1]?.setValue('NewPass456');
    await passwordInputs[2]?.setValue('Mismatch1');
    expect(wrapper.text()).toContain('两次输入的新密码不一致');
    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '修改密码');
    expect(submit?.attributes('disabled')).toBeDefined();

    await passwordInputs[2]?.setValue('NewPass456');
    expect(submit?.attributes('disabled')).toBeUndefined();

    expect(
      wrapper.findAll('button').some((button) => button.text() === '保存偏好'),
    ).toBe(true);
  });
});
