import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';

vi.mock('../../api/ai', () => ({
  listProviders: vi.fn(),
  createProvider: vi.fn(),
  updateProvider: vi.fn(),
  testProvider: vi.fn(),
  listModels: vi.fn(),
  listRoutes: vi.fn(),
  updateRoute: vi.fn(),
}));

import AiSettingsView from './AiSettingsView.vue';
import {
  createProvider,
  listModels,
  listProviders,
  listRoutes,
  testProvider,
  updateProvider,
  updateRoute,
  type AiModel,
  type AiProvider,
} from '../../api/ai';

const mocked = {
  listProviders: vi.mocked(listProviders),
  createProvider: vi.mocked(createProvider),
  updateProvider: vi.mocked(updateProvider),
  testProvider: vi.mocked(testProvider),
  listModels: vi.mocked(listModels),
  listRoutes: vi.mocked(listRoutes),
  updateRoute: vi.mocked(updateRoute),
};

enableAutoUnmount(afterEach);

function provider(overrides: Partial<AiProvider> = {}): AiProvider {
  return {
    id: '1',
    name: 'DeepSeek',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com',
    apiKey: '****abcd',
    timeoutMs: 30000,
    retries: 2,
    enabled: false,
    ...overrides,
  };
}

function presetModels(): AiModel[] {
  return [
    {
      id: 'm1',
      providerId: '1',
      modelId: 'deepseek-flash',
      capability: 'chat',
      contextWindow: 1000000,
      isDefault: true,
    },
    {
      id: 'm2',
      providerId: '1',
      modelId: 'deepseek-v4-pro',
      capability: 'chat',
      contextWindow: 1000000,
      isDefault: false,
    },
  ];
}

function mountView() {
  return mount(AiSettingsView, {
    attachTo: document.body,
    global: { plugins: [ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().trim() === text);
}

function findInput(placeholder: string): HTMLInputElement {
  const input = Array.from(
    document.body.querySelectorAll<HTMLInputElement>('input'),
  ).find((item) => item.placeholder === placeholder);
  if (!input) {
    throw new Error(`未找到 placeholder 为 ${placeholder} 的输入框`);
  }
  return input;
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function submitDialogForm(): Promise<void> {
  const form = document.body.querySelector('form');
  if (!form) {
    throw new Error('未找到对话框表单');
  }
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  ElMessage.closeAll();
  mocked.listProviders.mockResolvedValue([provider()]);
  mocked.listModels.mockResolvedValue([]);
  mocked.listRoutes.mockResolvedValue([
    { feature: 'suggestions', primaryModelId: null, fallbackModelId: null, enabled: false },
  ]);
  mocked.createProvider.mockResolvedValue(provider());
  mocked.updateProvider.mockResolvedValue(provider());
  mocked.updateRoute.mockResolvedValue({
    feature: 'suggestions',
    primaryModelId: null,
    fallbackModelId: null,
    enabled: true,
  });
});

describe('ai settings form', () => {
  it('创建服务商提交正确字段', async () => {
    mocked.listProviders.mockResolvedValue([]);
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '新增服务商')?.trigger('click');
    await flushPromises();

    setInputValue(findInput('请输入名称'), '新服务商');
    wrapper
      .findComponent({ name: 'ElSelect' })
      .vm.$emit('update:modelValue', 'anthropic');
    setInputValue(findInput('请输入 Base URL'), 'https://api.example.com');
    setInputValue(findInput('请输入 API Key'), 'sk-secret');
    setInputValue(findInput('超时（ms）'), '15000');
    setInputValue(findInput('重试次数'), '3');
    await flushPromises();
    await submitDialogForm();

    expect(mocked.createProvider).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '新服务商',
        protocol: 'anthropic',
        baseUrl: 'https://api.example.com',
        apiKey: 'sk-secret',
        timeoutMs: 15000,
        retries: 3,
      }),
    );
  });

  it('编辑时显示掩码，不修改 Key 提交不带 apiKey', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();

    const keyInput = findInput('****abcd');
    expect(keyInput.value).toBe('');

    await submitDialogForm();
    expect(mocked.updateProvider).toHaveBeenCalledWith(
      '1',
      expect.not.objectContaining({ apiKey: expect.anything() }),
    );
  });

  it('预置 DeepSeek 模型展示，未配置 Key 时启用按钮禁用', async () => {
    mocked.listProviders.mockResolvedValue([provider({ apiKey: '****' })]);
    mocked.listModels.mockResolvedValue(presetModels());
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('deepseek-flash');
    expect(wrapper.text()).toContain('deepseek-v4-pro');
    expect(wrapper.text()).toContain('1M');
    expect(wrapper.text()).toContain('未配置 Key，不可启用');
    const enable = buttonByText(wrapper, '启用');
    expect(enable?.attributes('disabled')).toBeDefined();
  });
});

describe('ai test button', () => {
  it('成功显示耗时', async () => {
    mocked.testProvider.mockResolvedValue({ success: true, latencyMs: 123 });
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '测试连接')?.trigger('click');
    await flushPromises();
    expect(mocked.testProvider).toHaveBeenCalledWith('1');
    expect(wrapper.text()).toContain('成功，耗时 123 ms');
  });

  it('失败显示后端 message', async () => {
    mocked.testProvider.mockResolvedValue({
      success: false,
      latencyMs: 20,
      message: '连接超时',
    });
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '测试连接')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('失败：连接超时');
  });

  it('总开关默认关闭，切换调用 updateRoute', async () => {
    const wrapper = mountView();
    await flushPromises();
    const switchInput = wrapper.find<HTMLInputElement>('.el-switch__input');
    expect(switchInput.element.checked).toBe(false);

    await wrapper.find('.el-switch').trigger('click');
    await flushPromises();
    expect(mocked.updateRoute).toHaveBeenCalledWith('suggestions', true);
    expect(switchInput.element.checked).toBe(true);
  });
});
