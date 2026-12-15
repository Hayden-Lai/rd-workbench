import { describe, expect, it } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TeamLoadList from './TeamLoadList.vue';

describe('team load list', () => {
  it('负荷率超过 110% 显示红色，空数据显示空态', async () => {
    const wrapper = mount(TeamLoadList, {
      props: {
        items: [
          {
            userId: 1,
            userName: '张三',
            orgUnit: '一组',
            capacity: 19,
            plannedDays: 25,
            loadRate: 131.6,
            wipCount: 3,
            overdueCount: 1,
          },
          {
            userId: 2,
            userName: '李四',
            orgUnit: '一组',
            capacity: 19,
            plannedDays: 10,
            loadRate: 52.6,
            wipCount: 1,
            overdueCount: 0,
          },
        ],
      },
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    const cells = wrapper.findAll('.el-table__row td');
    const dangerCell = cells.find((cell) => cell.text().includes('131.6%'));
    const normalCell = cells.find((cell) => cell.text().includes('52.6%'));
    expect(dangerCell).toBeDefined();
    expect(normalCell).toBeDefined();
    expect(dangerCell?.classes()).toContain('text-danger');
    expect(normalCell?.classes()).not.toContain('text-danger');

    const empty = mount(TeamLoadList, {
      props: { items: [] },
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();
    expect(empty.text()).toContain('暂无成员负荷数据');
  });
});
