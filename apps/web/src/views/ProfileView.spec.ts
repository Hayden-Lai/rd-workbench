import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../api/profile', () => ({
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  getNotificationPrefs: vi.fn(),
  updateNotificationPrefs: vi.fn(),
}));

import ProfileView from './ProfileView.vue';
import {
  changePassword,
  getProfile,
  updateNotificationPrefs,
  updateProfile,
} from '../api/profile';
import type { ProfileInfo } from '../api/profile';
import { ApiError } from '../api/client';

enableAutoUnmount(afterEach);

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

function mountProfile() {
  return mount(ProfileView, {
    attachTo: document.body,
    global: { plugins: [ElementPlus] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
  mockedGet.mockResolvedValue(PROFILE);
});

describe('ProfileView', () => {
  it('改密码表单、强度提示、确认不一致禁用、通知偏好保存', async () => {
    const wrapper = mountProfile();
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

  it('加载中显示骨架屏', () => {
    mockedGet.mockImplementation(() => new Promise<ProfileInfo>(() => {}));
    const wrapper = mountProfile();

    expect(wrapper.find('.el-skeleton').exists()).toBe(true);
  });

  it('加载失败显示错误和重试按钮，点击重试后重新加载', async () => {
    mockedGet.mockRejectedValueOnce(
      new ApiError({
        code: 'PROFILE_LOAD_FAILED',
        message: '加载失败',
        status: 500,
      }),
    );

    const wrapper = mountProfile();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');

    const retry = wrapper
      .findAll('button')
      .find((button) => button.text() === '重试');
    expect(retry).toBeTruthy();

    await retry!.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('用户名');
    expect(wrapper.text()).toContain(PROFILE.username);
  });

  it('编辑资料弹窗打开、保存成功', async () => {
    vi.mocked(updateProfile).mockResolvedValue({
      ...PROFILE,
      displayName: '新名字',
    });

    const wrapper = mountProfile();
    await flushPromises();

    const editButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '编辑资料');
    await editButton!.trigger('click');
    await flushPromises();
    await nextTick();

    expect(document.body.querySelector('.el-dialog')).toBeTruthy();

    const dialogInputs = Array.from(
      document.body.querySelectorAll<HTMLInputElement>(
        '.el-dialog .el-input__inner',
      ),
    );
    expect(dialogInputs).toHaveLength(3);

    const nameInput = dialogInputs[0]!;
    nameInput.value = '新名字';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    const saveButton = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('.el-dialog button'),
    ).find((button) => button.textContent?.trim() === '保存');
    expect(saveButton).toBeTruthy();
    saveButton!.click();
    await flushPromises();
    await nextTick();

    expect(vi.mocked(updateProfile)).toHaveBeenCalledWith(
      expect.objectContaining({ displayName: '新名字' }),
    );

    const dialogWrapper = wrapper.findComponent({ name: 'ElDialog' });
    expect(dialogWrapper.props('modelValue')).toBe(false);
    expect(wrapper.text()).toContain('新名字');
  });

  it('编辑资料弹窗取消不调用接口', async () => {
    const wrapper = mountProfile();
    await flushPromises();

    const editButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '编辑资料');
    await editButton!.trigger('click');
    await flushPromises();
    await nextTick();

    const cancelButton = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('.el-dialog button'),
    ).find((button) => button.textContent?.trim() === '取消');
    expect(cancelButton).toBeTruthy();
    cancelButton!.click();
    await flushPromises();
    await nextTick();

    expect(vi.mocked(updateProfile)).not.toHaveBeenCalled();
    expect(wrapper.findComponent({ name: 'ElDialog' }).props('modelValue')).toBe(
      false,
    );
  });

  it('通知偏好保存成功', async () => {
    vi.mocked(updateNotificationPrefs).mockResolvedValue({
      ...PROFILE.notificationPrefs,
      quietHoursEnabled: true,
    });

    const wrapper = mountProfile();
    await flushPromises();

    const saveButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '保存偏好');
    await saveButton!.trigger('click');
    await flushPromises();

    expect(vi.mocked(updateNotificationPrefs)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(updateNotificationPrefs)).toHaveBeenCalledWith(
      expect.objectContaining({
        channels: { inApp: true, wecom: false },
      }),
    );
  });

  it('修改密码成功清空表单', async () => {
    vi.mocked(changePassword).mockResolvedValue(undefined);

    const wrapper = mountProfile();
    await flushPromises();

    const passwordInputs = wrapper.findAll('input[type="password"]');
    await passwordInputs[0]!.setValue('OldPass123');
    await passwordInputs[1]!.setValue('NewPass456');
    await passwordInputs[2]!.setValue('NewPass456');

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '修改密码');
    await submit!.trigger('click');
    await flushPromises();

    expect(vi.mocked(changePassword)).toHaveBeenCalledWith({
      oldPassword: 'OldPass123',
      newPassword: 'NewPass456',
    });

    for (const input of wrapper.findAll('input[type="password"]')) {
      expect((input.element as HTMLInputElement).value).toBe('');
    }
  });
});
