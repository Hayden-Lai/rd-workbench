import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

vi.mock('../../api/calendar', () => ({
  getCalendarMonth: vi.fn(),
  updateCalendarDay: vi.fn(),
  importCalendarCsv: vi.fn(),
}));

import CalendarView from './CalendarView.vue';
import {
  getCalendarMonth,
  importCalendarCsv,
  updateCalendarDay,
} from '../../api/calendar';
import type { CalendarDay } from '../../api/calendar';

const mockedGet = vi.mocked(getCalendarMonth);
const mockedUpdate = vi.mocked(updateCalendarDay);
const mockedImport = vi.mocked(importCalendarCsv);

function decemberDays(): CalendarDay[] {
  return Array.from({ length: 31 }, (_, index) => {
    const dayNumber = index + 1;
    const day = `2026-12-${String(dayNumber).padStart(2, '0')}`;
    if (dayNumber === 6) return { day, kind: 'rest', note: null };
    if (dayNumber === 7) return { day, kind: 'adjust_work', note: '调休上班' };
    return { day, kind: 'work', note: null };
  });
}

function mountView() {
  return mount(CalendarView, {
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue({ month: '2026-12', days: decemberDays() });
  mockedUpdate.mockResolvedValue({
    day: '2026-12-01',
    kind: 'rest',
    note: null,
  });
  mockedImport.mockResolvedValue({
    imported: 2,
    errors: [{ line: 3, message: '日期格式错误' }],
  });
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('calendar page', () => {
  it('renders month view with days', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.findAll('[data-day]')).toHaveLength(31);
    const first = wrapper.find('[data-day="2026-12-01"]');
    expect(first.text()).toContain('工作日');
    expect(wrapper.find('[data-day="2026-12-06"]').text()).toContain('休息日');
    expect(wrapper.find('[data-day="2026-12-07"]').text()).toContain('调休');
  });

  it('click day opens edit dialog and saves', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.find('[data-day="2026-12-01"]').trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('2026-12-01');

    const restRadio = document.body.querySelector(
      'input[type="radio"][value="rest"]',
    ) as HTMLInputElement;
    restRadio.checked = true;
    restRadio.dispatchEvent(new Event('change'));
    await flushPromises();

    const saveButton = Array.from(
      document.body.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('保存'));
    await saveButton?.dispatchEvent(new Event('click'));
    await flushPromises();

    expect(mockedUpdate).toHaveBeenCalledWith(
      '2026-12-01',
      'rest',
      undefined,
    );
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });

  it('csv import shows errors', async () => {
    const wrapper = mountView();
    await flushPromises();

    const input = wrapper.find('input[type="file"]');
    const file = new File(['day,kind\n'], 'calendar.csv', { type: 'text/csv' });
    Object.defineProperty(input.element, 'files', {
      value: [file],
      configurable: true,
    });
    await input.trigger('change');
    await flushPromises();

    expect(mockedImport).toHaveBeenCalled();
    expect(document.body.textContent).toContain('导入 2 条');
    expect(document.body.textContent).toContain('第 3 行：日期格式错误');
  });

  it('shows loading and error states with retry', async () => {
    mockedGet.mockReturnValue(new Promise(() => undefined));
    const loading = mountView();
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedGet.mockRejectedValue(new Error('boom'));
    const failed = mountView();
    await flushPromises();
    expect(failed.text()).toContain('加载工作日历失败');

    mockedGet.mockResolvedValue({ month: '2026-12', days: decemberDays() });
    const retryButton = Array.from(
      document.body.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('重试'));
    await retryButton?.dispatchEvent(new Event('click'));
    await flushPromises();
    expect(mockedGet).toHaveBeenCalled();
  });
});

describe('calendar page el-date-picker', () => {
  it('切换月份后重新加载数据', async () => {
    const wrapper = mountView();
    await flushPromises();

    const picker = wrapper.findComponent({ name: 'ElDatePicker' });
    picker.vm.$emit('update:modelValue', '2026-11');
    picker.vm.$emit('change', '2026-11');
    await flushPromises();

    expect(mockedGet).toHaveBeenCalledWith('2026-11');
  });
});
