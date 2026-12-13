import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import TaskHeader from './TaskHeader.vue';

const baseProps = {
  title: '跨月任务',
  taskNo: 'T-1',
  status: 'active',
  priority: 'P1',
  ownerName: '张三',
  startDate: '2026-12-15',
  dueDate: '2027-01-10',
  planDays: 5,
  progress: 60,
};

describe('task cross month', () => {
  it('跨月任务展示已预分/本月预计/验收后三段', () => {
    const wrapper = mount(TaskHeader, {
      props: {
        ...baseProps,
        crossMonth: {
          prepaid: 9.6,
          currentMonthPlanDays: 3,
          currentMonthPrepaid: 9.6,
          remaining: 10.4,
        },
      },
    });
    const text = wrapper.text();
    expect(text).toContain('已预分');
    expect(text).toContain('9.6 分');
    expect(text).toContain('本月预计');
    expect(text).toContain('3 人天');
    expect(text).toContain('验收后');
    expect(text).toContain('10.4 分');
  });

  it('非跨月任务不显示三段', () => {
    const wrapper = mount(TaskHeader, { props: baseProps });
    expect(wrapper.text()).not.toContain('已预分');
    expect(wrapper.text()).toContain('计划 5 人天');
  });
});
