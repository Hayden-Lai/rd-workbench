import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import DateRangePicker from './DateRangePicker.vue';

function currentMonthDates(): { start: string; end: string; before: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return {
    start: `${year}-${month}-08`,
    end: `${year}-${month}-18`,
    before: `${year}-${month}-03`,
  };
}

describe('date range picker', () => {
  it('打开面板后第一次点击发出 update:start', async () => {
    const { start } = currentMonthDates();
    const wrapper = mount(DateRangePicker, { props: { start: '', end: '' } });
    await wrapper.find('.date-range-trigger').trigger('click');
    await wrapper.find(`button[aria-label="${start}"]`).trigger('click');

    expect(wrapper.emitted('update:start')?.at(-1)).toEqual([start]);
    expect(wrapper.emitted('update:end')?.at(-1)).toEqual(['']);
  });

  it('第二次点击发出 update:end 并关闭面板', async () => {
    const { start, end } = currentMonthDates();
    const wrapper = mount(DateRangePicker, { props: { start: '', end: '' } });
    await wrapper.find('.date-range-trigger').trigger('click');
    await wrapper.find(`button[aria-label="${start}"]`).trigger('click');
    await wrapper.find(`button[aria-label="${end}"]`).trigger('click');

    expect(wrapper.emitted('update:end')?.at(-1)).toEqual([end]);
    expect(wrapper.find('.date-range-panel').exists()).toBe(false);
  });

  it('第二次点击早于开始日期时改为新的开始且结束为空', async () => {
    const { start, before } = currentMonthDates();
    const wrapper = mount(DateRangePicker, { props: { start: '', end: '' } });
    await wrapper.find('.date-range-trigger').trigger('click');
    await wrapper.find(`button[aria-label="${start}"]`).trigger('click');
    await wrapper.find(`button[aria-label="${before}"]`).trigger('click');

    expect(wrapper.emitted('update:start')?.at(-1)).toEqual([before]);
    expect(wrapper.emitted('update:end')?.at(-1)).toEqual(['']);
    expect(wrapper.find('.date-range-panel').exists()).toBe(true);
  });

  it('Delete/Backspace 清空两者', async () => {
    const { start, end } = currentMonthDates();
    const wrapper = mount(DateRangePicker, { props: { start, end } });
    await wrapper.find('.date-range-trigger').trigger('keydown', { key: 'Delete' });

    expect(wrapper.emitted('update:start')?.at(-1)).toEqual(['']);
    expect(wrapper.emitted('update:end')?.at(-1)).toEqual(['']);
  });

  it('清除按钮清空两者', async () => {
    const { start, end } = currentMonthDates();
    const wrapper = mount(DateRangePicker, { props: { start, end } });
    await wrapper.find('.date-range-trigger').trigger('click');
    await wrapper.find('.date-range-clear').trigger('click');

    expect(wrapper.emitted('update:start')?.at(-1)).toEqual(['']);
    expect(wrapper.emitted('update:end')?.at(-1)).toEqual(['']);
  });

  it('显示所选范围文本与占位', async () => {
    const { start, end } = currentMonthDates();
    const wrapper = mount(DateRangePicker, { props: { start, end } });
    expect(wrapper.find('.date-range-trigger').text()).toContain(`${start} 至 ${end}`);

    const empty = mount(DateRangePicker, { props: { start: '', end: '' } });
    expect(empty.find('.date-range-trigger').text()).toContain('请选择开始和结束日期');
  });
});
