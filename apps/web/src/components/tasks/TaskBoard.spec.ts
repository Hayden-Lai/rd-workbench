import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TaskBoard from './TaskBoard.vue';
import type { Task } from '../../api/tasks';

const task = (id: number, status: string): Task => ({
  id,
  taskNo: `T-${id}`,
  title: `任务 ${id}`,
  status,
  priority: 'P1',
  dueDate: '2026-12-20',
  progress: 0,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
});

const global = {
  plugins: [ElementPlus],
  stubs: { RouterLink: { template: '<a><slot /></a>' } },
};

describe('TaskBoard', () => {
  it('按状态分列，空列显示空态', () => {
    const wrapper = mount(TaskBoard, {
      props: { tasks: [task(1, 'active'), task(2, 'blocked')] },
      global,
    });
    const columns = wrapper.findAll('.board-column');
    expect(columns).toHaveLength(5);
    expect(columns[1]?.text()).toContain('任务 1');
    expect(columns[2]?.text()).toContain('任务 2');
    expect(columns[0]?.text()).toContain('暂无任务');
  });
});
