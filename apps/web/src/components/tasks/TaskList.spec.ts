import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import TaskList from './TaskList.vue';
import type { Task } from '../../api/tasks';

const tasks: Task[] = [
  {
    id: 1,
    taskNo: 'T-1',
    title: '进行中的任务',
    status: 'active',
    priority: 'P1',
    dueDate: '2026-12-20',
    progress: 30,
    category: 'A',
    planDays: 2,
    ownerName: '张三',
    periodMonth: '2026-12',
  },
  {
    id: 2,
    taskNo: 'T-2',
    title: '阻塞的任务',
    status: 'blocked',
    priority: 'P0',
    dueDate: '2026-12-18',
    progress: 50,
    category: 'B',
    planDays: 1,
    ownerName: '张三',
    periodMonth: '2026-12',
  },
];

const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } };

describe('TaskList', () => {
  it('渲染任务行、状态标签颜色与操作按钮', () => {
    const wrapper = mount(TaskList, { props: { tasks }, global });
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
    expect(wrapper.text()).toContain('T-1');
    expect(wrapper.find('[data-task-id="1"] .tag').classes()).toContain('tag-success');
    expect(wrapper.find('[data-task-id="2"] .tag').classes()).toContain('tag-danger');
    expect(wrapper.text()).toContain('更新进度');
    expect(wrapper.text()).toContain('阻塞');
    expect(wrapper.text()).toContain('解除阻塞');
    expect(wrapper.text()).toContain('提交验收');
  });

  it('空态显示提示', () => {
    const wrapper = mount(TaskList, {
      props: { tasks: [], emptyText: '暂无任务' },
      global,
    });
    expect(wrapper.text()).toContain('暂无任务');
  });
});
