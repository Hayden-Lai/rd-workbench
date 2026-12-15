import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import PointsBreakdown from './PointsBreakdown.vue';
import PointsRateCard from './PointsRateCard.vue';
import FeedbackBadge from './FeedbackBadge.vue';
import KpiCard from './KpiCard.vue';
import CrossMonthLines from './CrossMonthLines.vue';
import MyPointsView from '../../views/MyPointsView.vue';
import {
  getMyPoints,
  getMySettlement,
  type MyPoints,
} from '../../api/points';

const { MockApiError } = vi.hoisted(() => {
  class MockApiError extends Error {
    readonly code: string;
    readonly status: number;
    readonly details?: Record<string, unknown>;
    readonly requestId?: string;

    constructor(params: {
      code: string;
      message: string;
      status: number;
      details?: Record<string, unknown>;
      requestId?: string;
    }) {
      super(params.message);
      this.name = 'ApiError';
      this.code = params.code;
      this.status = params.status;
      this.details = params.details;
      this.requestId = params.requestId;
    }
  }

  return { MockApiError };
});

vi.mock('../../api/client', () => ({
  ApiError: MockApiError,
}));

vi.mock('../../api/points', () => ({
  getMyPoints: vi.fn(),
  getMySettlement: vi.fn(),
}));

function makePoints(month: string): MyPoints {
  const isOctober = month === '2026-10';
  return {
    a: 40,
    b: 7,
    c: 8,
    d: 3,
    total: isOctober ? 88 : 58,
    aRate: 92.3,
    aShare: 71.9,
    feedback: 'normal',
    planCaps: { a: 100, b: 20, c: 20, d: 20 },
    realtime: {
      settled: 33,
      confirmed: 10,
      pending: 5,
      estimatedMax: 10,
      estimatedTotal: 58,
    },
    kpiRaw: 118,
    kpiCapped: 108,
    kpiScore: 105,
    grade: 'A+',
    crossMonthItems: [],
  };
}

function makeZeroPoints(): MyPoints {
  return {
    a: 0,
    b: 0,
    c: 0,
    d: 0,
    total: 0,
    aRate: 0,
    aShare: 0,
    feedback: 'normal',
    planCaps: { a: 100, b: 20, c: 20, d: 20 },
    realtime: {
      settled: 0,
      confirmed: 0,
      pending: 0,
      estimatedMax: 0,
      estimatedTotal: 0,
    },
    kpiRaw: 0,
    kpiCapped: 0,
    kpiScore: 0,
    grade: 'C',
    crossMonthItems: [],
  };
}

function makeOnlyEstimatedMaxPoints(): MyPoints {
  return {
    ...makeZeroPoints(),
    realtime: {
      settled: 0,
      confirmed: 0,
      pending: 0,
      estimatedMax: 10,
      estimatedTotal: 10,
    },
  };
}

function makeNotFoundError() {
  return new MockApiError({
    code: 'NOT_FOUND',
    message: 'not found',
    status: 404,
  });
}

describe('points breakdown', () => {
  it('展示 A/B/C/D 与总分', () => {
    const wrapper = mount(PointsBreakdown, {
      props: { a: 46, b: 7, c: 8, d: 3, total: 64 },
      global: { plugins: [ElementPlus] },
    });

    const table = wrapper.findComponent({ name: 'ElTable' });
    expect(table.exists()).toBe(true);
    expect(table.props('data')).toEqual([
      { key: 'A', label: 'A 类', value: 46 },
      { key: 'B', label: 'B 类', value: 7 },
      { key: 'C', label: 'C 类', value: 8 },
      { key: 'D', label: 'D 类', value: 3 },
      { key: 'total', label: '总分', value: 64 },
    ]);

    const labels = wrapper
      .findAllComponents({ name: 'ElTableColumn' })
      .map((column) => column.props('label'));
    expect(labels).toEqual(['类别', '分值']);
  });
});

describe('points xm lines', () => {
  it('显示预分、尾款与结算状态', () => {
    const items = [
      {
        taskNo: 'T-1',
        title: '跨月任务一',
        month: '2026-12',
        prepaidPoints: 9.6,
        tailPoints: 10.4,
        settled: true,
      },
      {
        taskNo: 'T-2',
        title: '跨月任务二',
        month: '2027-01',
        prepaidPoints: 5.25,
        tailPoints: 4.75,
        settled: false,
      },
    ];

    const wrapper = mount(CrossMonthLines, {
      props: { items },
      global: { plugins: [ElementPlus] },
    });

    const table = wrapper.findComponent({ name: 'ElTable' });
    expect(table.exists()).toBe(true);
    expect(table.props('data')).toEqual(items);

    const labels = wrapper
      .findAllComponents({ name: 'ElTableColumn' })
      .map((column) => column.props('label'));
    expect(labels).toEqual([
      '任务编号',
      '任务标题',
      '月份',
      '预分',
      '尾款',
      '状态',
    ]);
  });
});

describe('feedback badge', () => {
  it('两档文案为正常与关注，不含异常', () => {
    const normal = mount(FeedbackBadge, {
      props: { feedback: 'normal' },
      global: { plugins: [ElementPlus] },
    });
    expect(normal.text()).toBe('正常');
    expect(normal.text()).not.toContain('异常');

    const attention = mount(FeedbackBadge, {
      props: { feedback: 'attention' },
      global: { plugins: [ElementPlus] },
    });
    expect(attention.text()).toBe('关注');
    expect(attention.text()).not.toContain('异常');
  });
});

describe('kpi card', () => {
  it('显示 KPI 三数与等级', () => {
    const wrapper = mount(KpiCard, {
      props: { kpiRaw: 118, kpiCapped: 108, kpiScore: 105, grade: 'A+' },
      global: { plugins: [ElementPlus] },
    });
    const text = wrapper.text();
    expect(text).toContain('KPI 原始分');
    expect(text).toContain('118');
    expect(text).toContain('108');
    expect(text).toContain('105');
    expect(text).toContain('A+');
  });
});

describe('points rate card', () => {
  it('百分比保留 1 位小数', () => {
    const wrapper = mount(PointsRateCard, {
      props: { aRate: 100, aShare: 71.9 },
      global: { plugins: [ElementPlus] },
    });
    expect(wrapper.text()).toContain('100.0%');
    expect(wrapper.text()).toContain('71.9%');
  });
});

describe('my points view default month', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T08:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('默认显示最近一个有数据的月份', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async (month?: string) => {
      if (month === '2026-10') {
        return makePoints('2026-10');
      }
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
    ]);

    const breakdown = wrapper.findComponent(PointsBreakdown);
    expect(breakdown.exists()).toBe(true);
    expect(breakdown.props('total')).toBe(88);
  });

  it('当月返回成功但全 0 时继续回溯到最近有数据的月份', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async (month?: string) => {
      if (month === '2026-10') {
        return makePoints('2026-10');
      }
      if (month === '2026-12' || month === '2026-11') {
        return makeZeroPoints();
      }
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
    ]);

    const breakdown = wrapper.findComponent(PointsBreakdown);
    expect(breakdown.exists()).toBe(true);
    expect(breakdown.props('total')).toBe(88);
  });

  it('当月成功返回但仅 estimatedMax 不为 0 时继续回溯到上月有数据的月份', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async (month?: string) => {
      if (month === '2026-12') {
        return makeOnlyEstimatedMaxPoints();
      }
      if (month === '2026-11') {
        return makePoints('2026-11');
      }
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
    ]);

    const breakdown = wrapper.findComponent(PointsBreakdown);
    expect(breakdown.exists()).toBe(true);
    expect(breakdown.props('total')).toBe(58);
  });

  it('所有月份都成功但全 0 时默认显示当月', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async () => makeZeroPoints());
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
      '2026-09',
      '2026-08',
      '2026-07',
      '2026-06',
      '2026-05',
      '2026-04',
      '2026-03',
      '2026-02',
      '2026-01',
    ]);
    expect(wrapper.text()).toContain('该月份暂无积分数据');
  });

  it('全部无数据时显示当月空状态', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async () => {
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
      '2026-09',
      '2026-08',
      '2026-07',
      '2026-06',
      '2026-05',
      '2026-04',
      '2026-03',
      '2026-02',
      '2026-01',
    ]);
    expect(wrapper.text()).toContain('该月份暂无积分数据');
  });

  it('用户手动选月份后不再自动切换', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async (month?: string) => {
      if (month === '2026-10') {
        return makePoints('2026-10');
      }
      if (month === '2026-09') {
        return makePoints('2026-09');
      }
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
    ]);

    const datePicker = wrapper.findComponent({ name: 'ElDatePicker' });
    expect(datePicker.exists()).toBe(true);
    datePicker.vm.$emit('change', '2026-09');
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
      '2026-09',
    ]);

    const breakdown = wrapper.findComponent(PointsBreakdown);
    expect(breakdown.exists()).toBe(true);
    expect(breakdown.props('total')).toBe(58);
  });
});
