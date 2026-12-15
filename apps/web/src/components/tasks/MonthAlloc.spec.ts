import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import MonthAlloc from './MonthAlloc.vue';

describe('month alloc', () => {
  it('根据起止日期生成月份并校验合计', () => {
    const wrapper = mount(MonthAlloc, {
      props: {
        modelValue: [
          { month: '2026-12', planDays: 3 },
          { month: '2027-01', planDays: 1 },
        ],
        totalDays: 5,
        startDate: '2026-12-15',
        dueDate: '2027-01-10',
      },
      global: { plugins: [ElementPlus] },
    });
    expect(wrapper.text()).toContain('2026-12');
    expect(wrapper.text()).toContain('2027-01');
    expect(wrapper.text()).toContain('合计：4 人天 / 总人天：5 人天');
    expect(wrapper.text()).toContain('各月分摊人天合计必须等于总人天');

    const matched = mount(MonthAlloc, {
      props: {
        modelValue: [
          { month: '2026-12', planDays: 3 },
          { month: '2027-01', planDays: 2 },
        ],
        totalDays: 5,
        startDate: '2026-12-15',
        dueDate: '2027-01-10',
      },
      global: { plugins: [ElementPlus] },
    });
    expect(matched.text()).not.toContain('各月分摊人天合计必须等于总人天');
  });
});
