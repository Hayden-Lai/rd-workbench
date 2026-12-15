import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';
import ElementPlus, { ElMessage } from 'element-plus';

class ResizeObserverMock {
  observe(): void {
    // jsdom 无 ResizeObserver，Element Plus 表单组件需要此 API。
  }

  unobserve(): void {
    // jsdom 无 ResizeObserver，Element Plus 表单组件需要此 API。
  }

  disconnect(): void {
    // jsdom 无 ResizeObserver，Element Plus 表单组件需要此 API。
  }
}

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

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

let successSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

interface SupportNewVm {
  form: {
    customer: string;
    model: string;
    fw_version: string;
    issue: string;
    repro: string;
    expected_at: string;
    contact: string;
    priority: string;
    tier: string;
  };
}

function mountView(permissions: string[] = ['support.create']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });
  return mount(SupportNewView, {
    global: {
      plugins: [pinia, ElementPlus],
      stubs: { Teleport: TeleportStub },
    },
  });
}

type ViewWrapper = ReturnType<typeof mountView>;

function controlByLabel(wrapper: ViewWrapper, label: string) {
  const item = wrapper
    .findAll('.el-form-item')
    .find((candidate) => candidate.text().startsWith(label));
  if (!item) throw new Error(`未找到字段：${label}`);
  const textarea = item.find('textarea');
  if (textarea.exists()) return textarea;
  return item.find('input');
}

function submitButton(wrapper: ViewWrapper) {
  const button = wrapper
    .findAll('button')
    .find((candidate) => candidate.text() === '提交');
  if (!button) throw new Error('未找到提交按钮');
  return button;
}

async function setExpectedAt(wrapper: ViewWrapper, value: string): Promise<void> {
  const vm = wrapper.vm as unknown as SupportNewVm;
  vm.form.expected_at = value;
  await nextTick();
}

async function fillForm(wrapper: ViewWrapper): Promise<void> {
  await controlByLabel(wrapper, '客户').setValue('客户甲');
  await controlByLabel(wrapper, '型号').setValue('M1');
  await controlByLabel(wrapper, '固件版本').setValue('1.0.0');
  await setExpectedAt(wrapper, '2027-01-20');
  await controlByLabel(wrapper, '联系人').setValue('张三 13800000000');
  await controlByLabel(wrapper, '问题描述').setValue('设备无法启动');
  await controlByLabel(wrapper, '复现步骤').setValue('上电后无反应');
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  successSpy = vi
    .spyOn(ElMessage, 'success')
    .mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.success>);
  errorSpy = vi
    .spyOn(ElMessage, 'error')
    .mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.error>);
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
  it('必填为空时按钮禁用，提交后才显示必填错误；日期早于今天报错', async () => {
    const wrapper = mountView();
    expect(wrapper.text()).not.toContain('该字段为必填项');
    expect(submitButton(wrapper).attributes('disabled')).toBeDefined();

    await wrapper.find('form.support-form').trigger('submit');
    expect(wrapper.text()).toContain('该字段为必填项');

    await setExpectedAt(wrapper, '2020-01-01');
    expect(wrapper.text()).toContain('期望时间不能早于今天');
  });

  it('填写完整后提交并跳转详情', async () => {
    const wrapper = mountView();
    await fillForm(wrapper);
    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined();

    await submitButton(wrapper).trigger('click');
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
    expect(successSpy).toHaveBeenCalledWith('提交成功');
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
    await submitButton(wrapper).trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('客户名称已存在');
    expect(errorSpy).toHaveBeenCalledWith('客户名称已存在');
  });

  it('无权限显示 403', async () => {
    const wrapper = mountView([]);
    expect(wrapper.text()).toContain('无权限提交支持单');
  });
});
