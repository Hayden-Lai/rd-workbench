import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';

vi.mock('../../api/cycle-change', () => ({
  createCycleChangeRequest: vi.fn(),
}));

import CycleChangeDialog from './CycleChangeDialog.vue';
import { createCycleChangeRequest } from '../../api/cycle-change';
import type { CycleChangeRequest } from '../../api/cycle-change';

const mockedCreate = vi.mocked(createCycleChangeRequest);

const created: CycleChangeRequest = {
  id: '1',
  taskId: '9',
  reason: '证'.repeat(20),
  before: { startDate: '2026-12-01', dueDate: '2026-12-20', planDays: 5 },
  after: { startDate: '2026-12-02', dueDate: '2026-12-25', planDays: 5 },
  status: 'pending',
  countNo: 1,
  createdAt: '2026-12-13T10:00:00Z',
};

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const global = { stubs: { Teleport: TeleportStub } };

beforeEach(() => {
  vi.clearAllMocks();
  mockedCreate.mockResolvedValue(created);
});

describe('cycle dialog', () => {
  it('19 字禁用且显示剩余次数；20 字可用；次数 0 禁用', async () => {
    const wrapper = mount(CycleChangeDialog, {
      props: { taskId: '9', remainingCount: 3, visible: true },
      global,
    });
    expect(wrapper.text()).toContain('剩余次数：3');

    const textarea = wrapper.find('textarea');
    await textarea.setValue('原'.repeat(19));
    expect(wrapper.text()).toContain('19/20');
    const button = wrapper
      .findAll('button')
      .find((item) => item.text() === '提交申请');
    expect(button?.attributes('disabled')).toBeDefined();

    await textarea.setValue('原'.repeat(20));
    expect(wrapper.text()).toContain('20/20');
    expect(button?.attributes('disabled')).toBeUndefined();

    await button?.trigger('click');
    await flushPromises();
    expect(mockedCreate).toHaveBeenCalledWith('9', { reason: '原'.repeat(20) });
    expect(wrapper.emitted('submitted')).toHaveLength(1);

    const none = mount(CycleChangeDialog, {
      props: { taskId: '9', remainingCount: 0, visible: true },
      global,
    });
    await none.find('textarea').setValue('原'.repeat(20));
    const noneButton = none
      .findAll('button')
      .find((item) => item.text() === '提交申请');
    expect(noneButton?.attributes('disabled')).toBeDefined();
  });
});
