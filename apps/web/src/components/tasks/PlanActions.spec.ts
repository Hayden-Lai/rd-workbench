import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../../api/plans', () => ({
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));

import PlanActions from './PlanActions.vue';
import { confirmPlan, objectPlan } from '../../api/plans';
import type { Plan } from '../../api/plans';

const mockedConfirm = vi.mocked(confirmPlan);
const mockedObject = vi.mocked(objectPlan);

const plan: Plan = {
  id: 1,
  month: '2026-12',
  status: 'draft',
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const global = {
  plugins: [ElementPlus],
  stubs: { Teleport: TeleportStub },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(undefined);
  mockedObject.mockResolvedValue(undefined);
});

describe('mywork plan actions', () => {
  it('draft 显示确认与异议按钮，确认调用接口并 emit', async () => {
    const wrapper = mount(PlanActions, { props: { plan }, global });
    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.text()).toContain('提出异议');

    const confirmButton = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '确认计划');
    await confirmButton?.trigger('click');
    await flushPromises();

    expect(mockedConfirm).toHaveBeenCalledWith('2026-12');
    expect(wrapper.emitted('confirmed')).toHaveLength(1);
  });

  it('异议弹窗校验 10 字后提交', async () => {
    const wrapper = mount(PlanActions, { props: { plan }, global });
    const objectButton = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '提出异议');
    await objectButton?.trigger('click');

    const textarea = wrapper.find('.el-textarea__inner');
    expect(textarea.exists()).toBe(true);
    await textarea.setValue('太短');
    await flushPromises();

    const submit = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '提交异议');
    await submit?.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('至少 10 个字');
    expect(mockedObject).not.toHaveBeenCalled();

    await textarea.setValue('任务分配与目标不一致，需要重新评估');
    await flushPromises();

    await submit?.trigger('click');
    await flushPromises();

    expect(mockedObject).toHaveBeenCalledWith(
      '2026-12',
      '任务分配与目标不一致，需要重新评估',
    );
    expect(wrapper.emitted('objected')).toHaveLength(1);
  });

  it('confirmed 状态只显示标签不显示操作按钮', () => {
    const wrapper = mount(PlanActions, {
      props: { plan: { ...plan, status: 'confirmed' } },
      global,
    });
    expect(wrapper.text()).toContain('已确认');
    expect(wrapper.text()).not.toContain('确认计划');
  });
});
