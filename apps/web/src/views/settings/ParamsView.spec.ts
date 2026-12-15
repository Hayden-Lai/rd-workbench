import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/params', () => ({
  getParams: vi.fn(),
  updateParams: vi.fn(),
}));

import ParamsView from './ParamsView.vue';
import { getParams, updateParams } from '../../api/params';
import type { ParamsResponse } from '../../api/params';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getParams);
const mockedUpdate = vi.mocked(updateParams);

function buildParams(): ParamsResponse {
  return {
    effectiveMonth: '2026-12',
    nextEffectiveMonth: '2027-01',
    groups: [
      {
        key: 'target',
        label: '目标',
        params: [
          {
            key: 'a_target',
            label: 'A 类目标分',
            value: '{"engineer":45}',
            editable: false,
          },
        ],
      },
      {
        key: 'window',
        label: '窗口',
        params: [
          {
            key: 'evidence_deadline_days',
            label: '证据截止',
            value: 3,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'acceptance_window_days',
            label: '验收窗口',
            value: 5,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'settlement_publish_day',
            label: '结算日',
            value: 5,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'appeal_window_days',
            label: '申诉窗口',
            value: 3,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
        ],
      },
      {
        key: 'sample',
        label: '抽检',
        params: [
          {
            key: 'sample_rate',
            label: '抽检比例',
            value: 0.2,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'cross_month',
        label: '跨月',
        params: [
          {
            key: 'cross_month_cap',
            label: '跨月预分上限',
            value: 0.8,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'buffer',
        label: '缓冲',
        params: [
          {
            key: 'buffer_rate',
            label: '缓冲比例',
            value: 0.1,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'cycle_change',
        label: '周期变更',
        params: [
          {
            key: 'cycle_change_max_count',
            label: '周期变更最多次数',
            value: 3,
            min: 1,
            max: 10,
            step: 1,
            editable: true,
          },
        ],
      },
    ],
  };
}

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(ParamsView, {
    global: { plugins: [pinia, ElementPlus] },
  });
}

function saveButton(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes('保存修改'));
}

async function setParamValue(
  wrapper: ReturnType<typeof mount>,
  key: string,
  value: number,
) {
  const numberInput = wrapper
    .find(`[data-testid="param-${key}"]`)
    .findComponent({ name: 'ElInputNumber' });
  numberInput.vm.$emit('update:modelValue', value);
  await flushPromises();
}

async function checkCheckbox(wrapper: ReturnType<typeof mount>) {
  const checkboxInput = wrapper.find<HTMLInputElement>(
    '.el-checkbox input[type="checkbox"]',
  );
  if (checkboxInput.exists()) {
    await checkboxInput.setValue(true);
  } else {
    await wrapper.find('.el-checkbox').trigger('click');
  }
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(buildParams());
  mockedUpdate.mockResolvedValue({ versionNo: 2, effectiveMonth: '2027-01' });
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('params page', () => {
  it('渲染六个分组与下月生效提示，修改需原因和二次确认', async () => {
    const wrapper = mountView();
    await flushPromises();

    for (const label of ['目标', '窗口', '抽检', '跨月', '缓冲', '周期变更']) {
      expect(wrapper.text()).toContain(label);
    }
    expect(wrapper.text()).toContain('修改将于 2027-01 生效');
    expect(saveButton(wrapper)).toBeUndefined();

    await setParamValue(wrapper, 'sample_rate', 0.3);
    expect(wrapper.text()).toContain('修改原因');
    expect(wrapper.text()).toContain('我确认修改规则参数，将于下月生效');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeDefined();

    const reason = wrapper.find('textarea');
    await reason.setValue('调整抽检比例以覆盖更多样本');
    await checkCheckbox(wrapper);
    expect(saveButton(wrapper)?.attributes('disabled')).toBeUndefined();

    await saveButton(wrapper)?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith({
      changes: [{ key: 'sample_rate', value: 0.3 }],
      reason: '调整抽检比例以覆盖更多样本',
      confirm: true,
    });
  });

  it('窗口参数可编辑，超范围报错且保存禁用', async () => {
    const wrapper = mountView();
    await flushPromises();

    for (const label of ['证据截止', '验收窗口', '结算日', '申诉窗口']) {
      const input = wrapper.find(`[data-testid="param-${label === '证据截止' ? 'evidence_deadline_days' : label === '验收窗口' ? 'acceptance_window_days' : label === '结算日' ? 'settlement_publish_day' : 'appeal_window_days'}"] input`);
      expect(input.exists()).toBe(true);
      expect(wrapper.text()).toContain('范围：1-10 工作日');
    }

    await setParamValue(wrapper, 'evidence_deadline_days', 99);
    await setParamValue(wrapper, 'sample_rate', 0.3);
    const reason = wrapper.find('textarea');
    await reason.setValue('调整证据截止窗口为合法范围');
    await checkCheckbox(wrapper);
    expect(wrapper.text()).toContain('不能大于 10');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeDefined();

    await setParamValue(wrapper, 'evidence_deadline_days', 7);
    expect(wrapper.text()).not.toContain('不能大于 10');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeUndefined();
  });

  it('无 config.admin 权限显示 403', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限配置规则参数');
  });
});

describe('window params form', () => {
  it('窗口参数显示范围提示且全部可编辑', async () => {
    const wrapper = mountView();
    await flushPromises();
    const windowLabels = ['证据截止', '验收窗口', '结算日', '申诉窗口'];
    const keys = ['evidence_deadline_days', 'acceptance_window_days', 'settlement_publish_day', 'appeal_window_days'];
    for (let i = 0; i < windowLabels.length; i += 1) {
      const input = wrapper.find(`[data-testid="param-${keys[i]}"] input`);
      expect(input.exists()).toBe(true);
    }
    expect(wrapper.findAll('.param-range')).toHaveLength(windowLabels.length);
  });
});

describe('params page el-input-number', () => {
  it('el-input-number 修改值后触发变更检测', async () => {
    const wrapper = mountView();
    await flushPromises();
    await setParamValue(wrapper, 'sample_rate', 0.3);
    expect(wrapper.text()).toContain('修改原因');
  });

  it('el-input-number 超范围时显示校验错误', async () => {
    const wrapper = mountView();
    await flushPromises();
    await setParamValue(wrapper, 'evidence_deadline_days', 99);
    expect(wrapper.text()).toContain('不能大于 10');
  });
});
