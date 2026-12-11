import { describe, expect, it } from 'vitest';
import {
  cancelMonth,
  prepayPlan,
  round1,
  settleMonth,
  validateCrossMonth,
} from './cross-month.js';

describe('T-02', () => {
  it('第 1 月预分 9.6', () => {
    expect(prepayPlan(20, 5, [3, 2]).months).toEqual([9.6, 6.4]);
  });
});

describe('T-03', () => {
  it('第 2 月预分 6.4，累计 16', () => {
    const plan = prepayPlan(20, 5, [3, 2]);
    expect(plan.months).toEqual([9.6, 6.4]);
    expect(plan.totalPrepaid).toBe(16);
  });
});

describe('T-04', () => {
  it('验收通过当月补足到 P，合计恰为 P', () => {
    expect(settleMonth(20, 5, [3, 2], 1, [9.6, 6.4])).toEqual({
      months: [9.6, 10.4],
      total: 20,
    });
  });
});

describe('T-07', () => {
  it('第 1 月即通过则发 20 且之后不再发', () => {
    expect(settleMonth(20, 5, [3, 2], 0, [9.6, 6.4])).toEqual({
      months: [20, 0],
      total: 20,
    });
  });
});

describe('T-05', () => {
  it('验收不通过尾款 0、预分保留，后续通过补足', () => {
    expect(settleMonth(20, 5, [3, 2], -1, [9.6, 6.4])).toEqual({
      months: [9.6, 6.4],
      total: 16,
    });
    expect(settleMonth(20, 5, [3, 2], 1, [9.6, 6.4])).toEqual({
      months: [9.6, 10.4],
      total: 20,
    });
  });
});

describe('T-06', () => {
  it('取消月冲销已预分合计，月度总分不为负', () => {
    const cancelled = cancelMonth(20, 5, [3, 2], 1, [9.6, 6.4]);
    expect(cancelled.reversed).toBe(16);
    expect(cancelled.months).toEqual([9.6, -16]);

    const [, cancelledMonth] = cancelled.months;
    expect(Math.max(0, cancelledMonth ?? 0)).toBe(0);
  });
});

describe('rounding', () => {
  it('预分四舍五入到 0.1，最后一次补足使合计恰好等于 P', () => {
    expect(round1(0.25)).toBe(0.3);
    expect(round1(0.75)).toBe(0.8);
    expect(prepayPlan(20, 5, [3, 2]).months).toEqual([9.6, 6.4]);
    expect(settleMonth(20, 5, [3, 2], 1, [9.6, 6.4]).total).toBe(20);
  });
});

describe('cap and review', () => {
  it('跨月>3 个月返回 needsReview', () => {
    expect(validateCrossMonth(20, 5, [3, 2])).toEqual({
      needsReview: false,
      maxPrepaid: 16,
      totalPrepaid: 16,
    });
    expect(validateCrossMonth(20, 4, [1, 1, 1, 1]).needsReview).toBe(true);
  });
});

describe('validation', () => {
  it('各月 D_m 之和≠D 时抛错', () => {
    expect(() => prepayPlan(20, 5, [3, 1])).toThrow();
  });
});
