import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/support', () => ({
  createSupportTicket: vi.fn(),
  listSupportTickets: vi.fn(),
  getSupportTicket: vi.fn(),
}));

import SupportNewView from './SupportNewView.vue';
import { createSupportTicket } from '../../api/support';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';

const mockedCreate = vi.mocked(createSupportTicket);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function mountView(permissions: string[] = ['support.create']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });
  return mount(SupportNewView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function submitButton(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('button[type="submit"]');
}

async function fillForm(wrapper: ReturnType<typeof mount>): Promise<void> {
  const inputs = wrapper.findAll('input');
  await inputs[0]?.setValue('客户甲');
  await inputs[1]?.setValue('M1');
  await inputs[2]?.setValue('1.0.0');
  await inputs[3]?.setValue('2027-01-20');
  await inputs[4]?.setValue('张三 13800000000');
  const textareas = wrapper.findAll('textarea');
  await textareas[0]?.setValue('设备无法启动');
  await textareas[1]?.setValue('上电后无反应');
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedCreate.mockResolvedValue({
    id: '7',
    ticketNo: 'ST-20261214-0007',
    title: '设备无法启动',
    customer: '客户甲',
    model: 'M1',
    fwVersion: '1.0.0',
    issue: '设备无法启动',
    repro: '上电',
    expectedAt: '2027-01-20',
    contact: '张三',
    priority: 'P2',
    tier: 'S2',
    status: 'pending_evaluation',
    submitterName: '',
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
  });
});

describe('support new form', () => {
  it('必填为空时禁用并提示，日期早于今天报错', async () => {
    const wrapper = mountView();
    expect(wrapper.text()).toContain('该字段为必填项');
    expect(submitButton(wrapper).exists()).toBe(true);
    expect(submitButton(wrapper).attributes('disabled')).toBeDefined();

    const date = wrapper.findAll('input')[3];
    await date?.setValue('2020-01-01');
    expect(wrapper.text()).toContain('期望时间不能早于今天');
  });

  it('填写完整后提交并跳转详情', async () => {
    const wrapper = mountView();
    await fillForm(wrapper);
    const button = submitButton(wrapper);
    expect(button.attributes('disabled')).toBeUndefined();

    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(mockedCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: '客户甲',
        model: 'M1',
        fw_version: '1.0.0',
        issue: '设备无法启动',
        expected_at: '2027-01-20',
        priority: 'P2',
        tier: 'S2',
      }),
    );
    expect(pushMock).toHaveBeenCalledWith('/support/7');
  });

  it('提交失败显示后端错误文案', async () => {
    mockedCreate.mockRejectedValue(
      new ApiError({
        code: 'VALIDATION_FAILED',
        message: '客户名称已存在',
        status: 400,
      }),
    );
    const wrapper = mountView();
    await fillForm(wrapper);
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('客户名称已存在');
  });

  it('无权限显示 403', async () => {
    const wrapper = mountView([]);
    expect(wrapper.text()).toContain('无权限提交支持单');
  });
});
