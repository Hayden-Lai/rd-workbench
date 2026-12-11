import { describe, expect, it } from 'vitest';
import {
  computeCapacity,
  computeLoadRate,
  getLoadWarning,
  getWipWarning,
  roundToHalf,
} from './capacity.js';

describe('T-01', () => {
  it('21 个工作日、缓冲比例 0.1 时标准容量 19.0、缓冲 2.0、总容量 21.0', () => {
    expect(computeCapacity(21, 0.1)).toEqual({
      standardCapacity: 19.0,
      buffer: 2.0,
      totalCapacity: 21.0,
    });
  });
});

describe('round0.5', () => {
  it('0.25 四舍五入到 0.5', () => {
    expect(roundToHalf(0.25)).toBe(0.5);
  });

  it('0.75 四舍五入到 1.0', () => {
    expect(roundToHalf(0.75)).toBe(1.0);
  });

  it('0.0 保持 0.0', () => {
    expect(roundToHalf(0.0)).toBe(0.0);
  });

  it('0.5 保持 0.5', () => {
    expect(roundToHalf(0.5)).toBe(0.5);
  });

  it('1.25 四舍五入到 1.5', () => {
    expect(roundToHalf(1.25)).toBe(1.5);
  });

  it('1.75 四舍五入到 2.0', () => {
    expect(roundToHalf(1.75)).toBe(2.0);
  });
});

describe('load warning', () => {
  it('负荷率 1.11 且连续超 110% 周数为 0 时返回 danger 且 mustReduce=false', () => {
    expect(getLoadWarning(1.11, 0)).toEqual({
      level: 'danger',
      mustReduce: false,
    });
  });

  it('负荷率 1.11 且连续超 110% 周数为 2 时返回 danger 且 mustReduce=true', () => {
    expect(getLoadWarning(1.11, 2)).toEqual({
      level: 'danger',
      mustReduce: true,
    });
  });

  it('负荷率 1.10 时返回 none 且 mustReduce=false', () => {
    expect(getLoadWarning(1.1, 0)).toEqual({
      level: 'none',
      mustReduce: false,
    });
  });

  it('负荷率 0.9 时返回 none', () => {
    expect(getLoadWarning(0.9, 0)).toEqual({
      level: 'none',
      mustReduce: false,
    });
  });
});

describe('wip warning', () => {
  it('wip=2 时返回 none', () => {
    expect(getWipWarning(2)).toEqual({
      level: 'none',
      message: '',
    });
  });

  it('wip=3 时返回 warning', () => {
    expect(getWipWarning(3)).toEqual({
      level: 'warning',
      message: 'WIP 超过 2，请注意并行任务数量',
    });
  });

  it('wip=4 时返回 confirm', () => {
    expect(getWipWarning(4)).toEqual({
      level: 'confirm',
      message: 'WIP 超过 3，需要确认是否继续接单',
    });
  });
});

describe('computeLoadRate', () => {
  it('plannedDays=19、standardCapacity=19 时负荷率为 1', () => {
    expect(computeLoadRate(19, 19)).toBe(1);
  });

  it('standardCapacity=0 时返回 0', () => {
    expect(computeLoadRate(10, 0)).toBe(0);
  });
});
