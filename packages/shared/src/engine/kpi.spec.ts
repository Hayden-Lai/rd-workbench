import { describe, expect, it } from 'vitest';
import { computeKpi, validateKpiConfig } from './kpi.js';
import type { KpiRoleConfig } from './kpi.js';

/** 高级 KPI 角色配置（T-09）。 */
const seniorConfig: KpiRoleConfig = {
  code: 'senior',
  floor: { a: 45, b: 10, c: 5, d: 3 },
  cap: { a: 90, b: 15, c: 10, d: 3 },
  redeemableTotal: 105,
  bands: [
    { grade: 'A+', min: 95, max: 105 },
    { grade: 'A', min: 85, max: 94 },
    { grade: 'B', min: 75, max: 84 },
    { grade: 'C', min: 65, max: 74 },
    { grade: 'D', min: 0, max: 64 },
  ],
};

describe('T-09', () => {
  it('高级 A90/B15/C10/D3 → raw 118、capped 118、kpi 105、grade A+、passed true', () => {
    const result = computeKpi({ a: 90, b: 15, c: 10, d: 3 }, seniorConfig);

    expect(result.raw).toBe(118);
    expect(result.capped).toBe(118);
    expect(result.kpi).toBe(105);
    expect(result.grade).toBe('A+');
    expect(result.passed).toBe(true);
    expect(result.reason).toBeUndefined();
  });
});

describe('kpi bands', () => {
  it('kpi=95 落在 A+ 区间', () => {
    // capped = min(80,90) + 15 + 10 + 3 = 108，kpi = min(108, 95) = 95
    const config: KpiRoleConfig = {
      ...seniorConfig,
      redeemableTotal: 95,
    };
    const result = computeKpi({ a: 80, b: 15, c: 10, d: 3 }, config);
    expect(result.kpi).toBe(95);
    expect(result.grade).toBe('A+');
  });

  it('kpi=85 落在 A 区间', () => {
    // capped = min(70,90) + 15 + 10 + 3 = 98，kpi = min(98, 85) = 85
    const config: KpiRoleConfig = {
      ...seniorConfig,
      redeemableTotal: 85,
    };
    const result = computeKpi({ a: 70, b: 15, c: 10, d: 3 }, config);
    expect(result.kpi).toBe(85);
    expect(result.grade).toBe('A');
  });

  it('kpi=75 落在 B 区间', () => {
    // capped = min(60,90) + 15 + 10 + 3 = 88，kpi = min(88, 75) = 75
    const config: KpiRoleConfig = {
      ...seniorConfig,
      redeemableTotal: 75,
    };
    const result = computeKpi({ a: 60, b: 15, c: 10, d: 3 }, config);
    expect(result.kpi).toBe(75);
    expect(result.grade).toBe('B');
  });

  it('kpi=65 落在 C 区间', () => {
    // capped = min(50,90) + 15 + 10 + 3 = 78，kpi = min(78, 65) = 65
    const config: KpiRoleConfig = {
      ...seniorConfig,
      redeemableTotal: 65,
    };
    const result = computeKpi({ a: 50, b: 15, c: 10, d: 3 }, config);
    expect(result.kpi).toBe(65);
    expect(result.grade).toBe('C');
  });

  it('kpi=64 落在 D 区间', () => {
    // capped = min(49,90) + 15 + 10 + 3 = 77，kpi = min(77, 64) = 64
    const config: KpiRoleConfig = {
      ...seniorConfig,
      redeemableTotal: 64,
    };
    const result = computeKpi({ a: 49, b: 15, c: 10, d: 3 }, config);
    expect(result.kpi).toBe(64);
    expect(result.grade).toBe('D');
  });

  it('任一类低于底线时 passed=false 且 reason=未达标', () => {
    const result = computeKpi({ a: 44, b: 15, c: 10, d: 3 }, seniorConfig);
    expect(result.passed).toBe(false);
    expect(result.reason).toBe('未达标');
  });
});

describe('kpi config validation', () => {
  it('cap < floor 时 validateKpiConfig 返回非空错误列表', () => {
    const config: KpiRoleConfig = {
      ...seniorConfig,
      cap: { ...seniorConfig.cap, a: 80 },
      floor: { ...seniorConfig.floor, a: 90 },
    };

    const errors = validateKpiConfig(config);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((message) => message.includes('A'))).toBe(true);
  });

  it('redeemableTotal > 四类 cap 之和时 validateKpiConfig 返回非空错误列表', () => {
    const config: KpiRoleConfig = {
      ...seniorConfig,
      redeemableTotal: 200,
    };

    const errors = validateKpiConfig(config);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((message) => message.includes('redeemableTotal'))).toBe(true);
  });

  it('cap < floor 时 computeKpi 抛出错误', () => {
    const config: KpiRoleConfig = {
      ...seniorConfig,
      cap: { ...seniorConfig.cap, a: 80 },
      floor: { ...seniorConfig.floor, a: 90 },
    };

    expect(() => computeKpi({ a: 90, b: 15, c: 10, d: 3 }, config)).toThrow(
      /KPI 配置非法/,
    );
  });

  it('redeemableTotal > 四类 cap 之和时 computeKpi 抛出错误', () => {
    const config: KpiRoleConfig = {
      ...seniorConfig,
      redeemableTotal: 200,
    };

    expect(() => computeKpi({ a: 90, b: 15, c: 10, d: 3 }, config)).toThrow(
      /KPI 配置非法/,
    );
  });
});
