import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import PointsBreakdown from './PointsBreakdown.vue';
import PointsRateCard from './PointsRateCard.vue';
import FeedbackBadge from './FeedbackBadge.vue';
import KpiCard from './KpiCard.vue';
import CrossMonthLines from './CrossMonthLines.vue';

describe('points breakdown', () => {
  it('展示 A/B/C/D 与总分', () => {
    const wrapper = mount(PointsBreakdown, {
      props: { a: 46, b: 7, c: 8, d: 3, total: 64 },
    });
    const text = wrapper.text();
    expect(text).toContain('A 类');
    expect(text).toContain('46');
    expect(text).toContain('7');
    expect(text).toContain('8');
    expect(text).toContain('3');
    expect(text).toContain('64');
  });
});

describe('points xm lines', () => {
  it('显示预分、尾款与结算状态', () => {
    const wrapper = mount(CrossMonthLines, {
      props: {
        items: [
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
        ],
      },
    });
    const text = wrapper.text();
    expect(text).toContain('预分');
    expect(text).toContain('尾款');
    expect(text).toContain('9.6');
    expect(text).toContain('10.4');
    expect(text).toContain('已结算');
    expect(text).toContain('待结算');
  });
});

describe('feedback badge', () => {
  it('两档文案为正常与关注，不含异常', () => {
    const normal = mount(FeedbackBadge, { props: { feedback: 'normal' } });
    expect(normal.text()).toBe('正常');
    expect(normal.text()).not.toContain('异常');

    const attention = mount(FeedbackBadge, { props: { feedback: 'attention' } });
    expect(attention.text()).toBe('关注');
    expect(attention.text()).not.toContain('异常');
  });
});

describe('kpi card', () => {
  it('显示 KPI 三数与等级', () => {
    const wrapper = mount(KpiCard, {
      props: { kpiRaw: 118, kpiCapped: 108, kpiScore: 105, grade: 'A+' },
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
    });
    expect(wrapper.text()).toContain('100.0%');
    expect(wrapper.text()).toContain('71.9%');
  });
});
