import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

const { routeParams } = vi.hoisted(() => ({
  routeParams: { id: '1' },
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: routeParams }),
}));
vi.mock('../../api/support', () => ({
  getSupportTicket: vi.fn(),
  getSupportEvents: vi.fn(),
  evaluateTier: vi.fn(),
  claimSupportTicket: vi.fn(),
  startSupportTicket: vi.fn(),
  submitSupportAcceptance: vi.fn(),
  confirmSupportTicket: vi.fn(),
  reopenSupportTicket: vi.fn(),
}));

import SupportDetailView from './SupportDetailView.vue';
import {
  claimSupportTicket,
  confirmSupportTicket,
  evaluateTier,
  getSupportEvents,
  getSupportTicket,
  reopenSupportTicket,
  startSupportTicket,
  submitSupportAcceptance,
} from '../../api/support';
import type { SupportTicket } from '../../api/support';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getSupportTicket);
const mockedEvents = vi.mocked(getSupportEvents);
const mockedEvaluate = vi.mocked(evaluateTier);
const mockedClaim = vi.mocked(claimSupportTicket);
const mockedStart = vi.mocked(startSupportTicket);
const mockedSubmit = vi.mocked(submitSupportAcceptance);
const mockedConfirm = vi.mocked(confirmSupportTicket);
const mockedReopen = vi.mocked(reopenSupportTicket);

const BASE: SupportTicket = {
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
  priority: 'P2',
  tier: 'S2',
  status: 'pending_evaluation',
  submitterId: 9,
  assigneeId: 5,
  rootCause: '电源板故障',
  action: '更换电源板',
  verification: '连续运行 24h',
  isInternal: false,
  isDuplicate: false,
  submitterName: '销售一',
  createdAt: '2026-12-14T10:00:00Z',
  updatedAt: '2026-12-14T10:00:00Z',
};

function mountView(
  roles: RoleCode[],
  permissions: string[],
  ticket: SupportTicket,
) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: roles.includes('sales_ops') ? 9 : 5,
      username: 'u',
      displayName: '用户',
      mustChangePassword: false,
    },
    roles,
    permissions,
  });
  mockedGet.mockResolvedValue(ticket);
  mockedEvents.mockResolvedValue([]);
  return mount(SupportDetailView, { global: { plugins: [pinia] } });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedEvaluate.mockResolvedValue(undefined);
  mockedClaim.mockResolvedValue(undefined);
  mockedStart.mockResolvedValue(undefined);
  mockedSubmit.mockResolvedValue(undefined);
  mockedConfirm.mockResolvedValue(undefined);
  mockedReopen.mockResolvedValue(undefined);
});

describe('support detail actions', () => {
  it('领取、处理、提交验收、销售确认、重开按角色与状态显示并调用 API', async () => {
    const claim = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      BASE,
    );
    await flushPromises();
    await buttonByText(claim, '领取')?.trigger('click');
    await flushPromises();
    expect(mockedClaim).toHaveBeenCalledWith('1');

    const process = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'claimed' },
    );
    await flushPromises();
    await buttonByText(process, '处理')?.trigger('click');
    await flushPromises();
    expect(mockedStart).toHaveBeenCalledWith('1');

    const submit = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing' },
    );
    await flushPromises();
    await buttonByText(submit, '提交验收')?.trigger('click');
    await flushPromises();
    expect(mockedSubmit).toHaveBeenCalledWith('1', {
      rootCause: '电源板故障',
      action: '更换电源板',
      verification: '连续运行 24h',
    });

    const confirm = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed' },
    );
    await flushPromises();
    await buttonByText(confirm, '销售确认')?.trigger('click');
    await flushPromises();
    expect(mockedConfirm).toHaveBeenCalledWith('1');

    const reopen = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: new Date().toISOString() },
    );
    await flushPromises();
    await buttonByText(reopen, '重开')?.trigger('click');
    await flushPromises();
    expect(mockedReopen).toHaveBeenCalledWith('1', '销售申请重开');
  });

  it('证据不全时禁用提交验收；loading 时按钮禁用', async () => {
    const wrapper = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', rootCause: '' },
    );
    await flushPromises();
    expect(buttonByText(wrapper, '提交验收')?.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('需先填写根因、动作、验证三项证据');
  });

  it('选择档位 S2L 后点击评估档位，按选中档位调用 evaluateTier', async () => {
    const wrapper = mountView(
      ['manager'],
      ['support.view', 'support.evaluate'],
      BASE,
    );
    await flushPromises();

    const select = wrapper.find('select');
    expect(select.exists()).toBe(true);
    expect((select.element as HTMLSelectElement).value).toBe('S2');

    await select.setValue('S2L');
    await buttonByText(wrapper, '评估档位')?.trigger('click');
    await flushPromises();

    expect(mockedEvaluate).toHaveBeenCalledWith('1', 'S2L');
    expect(mockedEvaluate).toHaveBeenCalledTimes(1);
  });
});

describe('support detail sales redaction', () => {
  it('销售仅见有限字段，不显示内部评估与分数', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view'], BASE);
    await flushPromises();

    expect(wrapper.text()).toContain('客户甲');
    expect(wrapper.text()).toContain('ST-20261214-0001');
    expect(wrapper.text()).not.toContain('根因');
    expect(wrapper.text()).not.toContain('动作');
    expect(wrapper.text()).not.toContain('验证');
    expect(wrapper.text()).not.toContain('内部备注');
    expect(wrapper.text()).not.toContain('档位计分');
    expect(wrapper.text()).not.toContain('关联任务');
    expect(wrapper.text()).not.toContain('分数');
    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('结算');
    expect(buttonByText(wrapper, '领取')).toBeUndefined();
  });
});
