import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import DataTable from './DataTable.vue';
import type { DataTableColumn } from './DataTable.vue';

const columns: DataTableColumn[] = [
  { key: 'name', title: '名称', sortable: true },
  { key: 'status', title: '状态' },
  { key: 'score', title: '分数', align: 'right', formatter: (row) => `${String(row.score)} 分` },
];

const items = [
  { id: 1, name: '任务一', status: '进行中', score: 10 },
  { id: 2, name: '任务二', status: '已完成', score: 20 },
];

describe('data table', () => {
  it('渲染列标题与行数据', () => {
    const wrapper = mount(DataTable, {
      props: { columns, items },
    });

    const headers = wrapper.findAll('th');
    expect(headers).toHaveLength(3);
    expect(headers[0]?.text()).toContain('名称');
    expect(headers[1]?.text()).toContain('状态');
    expect(headers[2]?.text()).toContain('分数');

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(rows[0]?.text()).toContain('任务一');
    expect(rows[0]?.text()).toContain('进行中');
    expect(rows[0]?.text()).toContain('10 分');
  });

  it('点击可排序列发出 update:sort 事件，同列切换 asc/desc', async () => {
    const wrapper = mount(DataTable, {
      props: { columns, items, sort: null },
    });

    const sortButton = wrapper.find('.data-table-sort-btn');
    await sortButton.trigger('click');
    expect(wrapper.emitted('update:sort')?.[0]).toEqual([{ key: 'name', order: 'asc' }]);

    await wrapper.setProps({ sort: { key: 'name', order: 'asc' } });
    await sortButton.trigger('click');
    expect(wrapper.emitted('update:sort')?.[1]).toEqual([{ key: 'name', order: 'desc' }]);
  });

  it('点击异列重置为 asc', async () => {
    const multiColumns: DataTableColumn[] = [
      { key: 'name', title: '名称', sortable: true },
      { key: 'status', title: '状态', sortable: true },
    ];
    const wrapper = mount(DataTable, {
      props: { columns: multiColumns, items, sort: { key: 'name', order: 'desc' } },
    });

    const sortButtons = wrapper.findAll('.data-table-sort-btn');
    await sortButtons[1]?.trigger('click');
    expect(wrapper.emitted('update:sort')?.[0]).toEqual([{ key: 'status', order: 'asc' }]);
  });

  it('空数据显示 emptyText', () => {
    const wrapper = mount(DataTable, {
      props: { columns, items: [], emptyText: '没有任务' },
    });

    expect(wrapper.find('.data-table-empty-text').text()).toBe('没有任务');
    expect(wrapper.find('table').exists()).toBe(false);
  });

  it('loading 时显示加载组件', () => {
    const wrapper = mount(DataTable, {
      props: { columns, items: [], loading: true },
    });

    expect(wrapper.find('.data-table-loading').exists()).toBe(true);
    expect(wrapper.find('table').exists()).toBe(false);
  });

  it('点击行发出 row-click 事件', async () => {
    const wrapper = mount(DataTable, {
      props: { columns, items },
    });

    const firstRow = wrapper.find('tbody tr');
    await firstRow.trigger('click');
    expect(wrapper.emitted('row-click')?.[0]).toEqual([items[0]]);
  });
});
