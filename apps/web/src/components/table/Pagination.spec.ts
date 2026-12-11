import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import Pagination from './Pagination.vue';

describe('data table', () => {
  it('显示总条数', () => {
    const wrapper = mount(Pagination, {
      props: { page: 1, pageSize: 10, total: 35 },
    });

    expect(wrapper.find('.pagination-total').text()).toBe('共 35 条');
  });

  it('total 为 0 时显示共 0 条', () => {
    const wrapper = mount(Pagination, {
      props: { page: 1, pageSize: 10, total: 0 },
    });

    expect(wrapper.find('.pagination-total').text()).toBe('共 0 条');
  });

  it('page=1 时上一页禁用', () => {
    const wrapper = mount(Pagination, {
      props: { page: 1, pageSize: 10, total: 35 },
    });

    const buttons = wrapper.findAll('.pagination-btn');
    expect(buttons[0]?.attributes('disabled')).toBeDefined();
  });

  it('最后一页时下一页禁用', () => {
    const wrapper = mount(Pagination, {
      props: { page: 4, pageSize: 10, total: 35 },
    });

    const buttons = wrapper.findAll('.pagination-btn');
    const nextButton = buttons[buttons.length - 1];
    expect(nextButton?.attributes('disabled')).toBeDefined();
  });

  it('点击上一页/下一页发出 update:page', async () => {
    const wrapper = mount(Pagination, {
      props: { page: 2, pageSize: 10, total: 35 },
    });

    const buttons = wrapper.findAll('.pagination-btn');
    await buttons[0]?.trigger('click');
    expect(wrapper.emitted('update:page')?.[0]).toEqual([1]);

    await buttons[buttons.length - 1]?.trigger('click');
    expect(wrapper.emitted('update:page')?.[1]).toEqual([3]);
  });

  it('点击页码发出 update:page', async () => {
    const wrapper = mount(Pagination, {
      props: { page: 1, pageSize: 10, total: 35 },
    });

    const pageButtons = wrapper.findAll('.pagination-btn--page');
    await pageButtons[2]?.trigger('click');
    expect(wrapper.emitted('update:page')?.[0]).toEqual([3]);
  });

  it('当前页高亮', () => {
    const wrapper = mount(Pagination, {
      props: { page: 2, pageSize: 10, total: 35 },
    });

    const activeButton = wrapper.find('.pagination-btn--active');
    expect(activeButton.exists()).toBe(true);
    expect(activeButton.text()).toBe('2');
  });

  it('页码最多显示 5 个且首尾省略号', () => {
    const wrapper = mount(Pagination, {
      props: { page: 5, pageSize: 10, total: 200 },
    });

    const pageButtons = wrapper.findAll('.pagination-btn--page');
    expect(pageButtons.length).toBeLessThanOrEqual(5);
    expect(wrapper.find('.pagination-ellipsis').exists()).toBe(true);
  });

  it('切换每页条数发出 update:pageSize', async () => {
    const wrapper = mount(Pagination, {
      props: { page: 1, pageSize: 10, total: 35 },
    });

    const select = wrapper.find('.pagination-select');
    await select.setValue('20');
    expect(wrapper.emitted('update:pageSize')?.[0]).toEqual([20]);
  });
});
