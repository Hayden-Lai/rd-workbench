import { describe, expect, it } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import PlanTaskList from './PlanTaskList.vue';

describe('plan task list', () => {
  it('状态列渲染标签颜色，空数据显示空态', async () => {
    const wrapper = mount(PlanTaskList, {
      props: {
        items: [
          {
            id: 1,
            taskNo: 'T-1',
            title: '任务一',
            ownerName: '张三',
            status: 'active',
            planDays: 3,
            dueDate: '2026-12-20',
          },
          {
            id: 2,
            taskNo: 'T-2',
            title: '任务二',
            ownerName: '李四',
            status: 'pending',
            planDays: 2,
            dueDate: '2026-12-21',
          },
        ],
      },
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();
    const tags = wrapper.findAll('.el-tag');
    expect(tags[0]?.classes()).toContain('el-tag--success');
    expect(tags[1]?.classes()).toContain('el-tag--warning');

    const empty = mount(PlanTaskList, {
      props: { items: [] },
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();
    expect(empty.text()).toContain('暂无计划任务');
  });
});
