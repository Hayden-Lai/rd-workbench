import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/init', () => ({
  getInitStatus: vi.fn(),
  runInit: vi.fn(),
  resetBaseline: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import InitView from './InitView.vue';
import { getInitStatus, resetBaseline, runInit } from '../../api/init';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';
import { confirmDanger } from '../../utils/confirm';

const mockedStatus = vi.mocked(getInitStatus);
const mockedRun = vi.mocked(runInit);
const mockedReset = vi.mocked(resetBaseline);

enableAutoUnmount(afterEach);

function mountView(roles: RoleCode[] = ['boss']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({
    user: {
      id: 1,
      username: 'boss',
      displayName: 'BOSS',
      mustChangePassword: false,
    },
    roles,
    permissions: ['settings.view', 'config.admin'],
  });
  return mount(InitView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  ElMessage.closeAll();
  mockedStatus.mockResolvedValue({ initialized: false });
  mockedRun.mockResolvedValue({ initialized: true });
  mockedReset.mockResolvedValue({ initialized: true, baselineVersion: 'v2' });
  vi.mocked(confirmDanger).mockResolvedValue(true);
});

describe('init wizard', () => {
  it('未初始化时显示向导', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('开始初始化');
    expect(wrapper.text()).toContain('首次上线必须由 BOSS 执行初始化');
    expect(wrapper.text()).toContain('19 个工作类型');
  });

  it('已初始化时显示基线与恢复默认按钮', async () => {
    mockedStatus.mockResolvedValue({
      initialized: true,
      baselineVersion: 'v1',
      initializedAt: '2026-12-01T00:00:00Z',
      initializedBy: 'boss',
    });
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('v1');
    expect(wrapper.text()).toContain('2026-12-01T00:00:00Z');
    expect(wrapper.text()).toContain('恢复默认（生成新版本）');
  });

  it('非 BOSS 显示无权限提示', async () => {
    const wrapper = mountView(['engineer']);
    await flushPromises();
    expect(wrapper.text()).toContain('仅 BOSS 可执行初始化');
    expect(buttonByText(wrapper, '开始初始化')).toBeUndefined();
  });
});

describe('init idempotent ui', () => {
  it('重复点击初始化提示幂等结果', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '开始初始化')?.trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('初始化已完成');

    mockedRun.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '已初始化',
        status: 409,
      }),
    );
    await buttonByText(wrapper, '开始初始化')?.trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('初始化已执行，无需重复操作');
  });

  it('恢复默认幂等', async () => {
    mockedStatus.mockResolvedValue({
      initialized: true,
      baselineVersion: 'v1',
      initializedAt: '2026-12-01T00:00:00Z',
      initializedBy: 'boss',
    });
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '恢复默认（生成新版本）')?.trigger('click');
    await flushPromises();
    expect(mockedReset).toHaveBeenCalled();
    expect(document.body.textContent).toContain('已恢复默认');
  });
});
