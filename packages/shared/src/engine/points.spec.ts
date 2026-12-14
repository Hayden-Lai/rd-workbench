import { describe, expect, it } from 'vitest';

import { aggregatePoints } from './points.js';
import type { PointsInput } from './points.js';

const ok = { A: 46, B: 7, C: 8, D: 3, APlan: 46, ATarget: 45 };

describe('T-08', () => {
  it('A46/B7/C8/D3、目标 45 → 总分 64、A 完成率 100%、A 占比 71.9%、正常', () => {
    const r = aggregatePoints(ok);
    expect(r.total).toBe(64);
    expect(r.aRate).toBe(100);
    expect(r.aShare).toBe(71.9);
    expect(r.feedback).toBe('normal');
    expect(r.reasons).toEqual([]);
  });
});

describe('T-10', () => {
  it('A 实得 20、A 计划 60、目标 45 → 20/max(60,45)=33.3% → 关注', () => {
    const r = aggregatePoints({ ...ok, A: 20, APlan: 60 });
    expect(r.aRate).toBe(33.3);
    expect(r.feedback).toBe('attention');
    expect(r.reasons).toContain('A_RATE_LOW');
  });
});

describe('T-11', () => {
  it('A 计划分 < 目标 80% → planTooLow', () => {
    expect(aggregatePoints({ ...ok, APlan: 35 }).planTooLow).toBe(true);
    expect(aggregatePoints({ ...ok, APlan: 36 }).planTooLow).toBe(false);
  });
});

describe('T-12', () => {
  it('总分 max(0, …)', () => {
    expect(aggregatePoints({ A: -30, B: 0, C: 0, D: 0, APlan: 0, ATarget: 45 }).total).toBe(0);
  });
  it('低支持月 B 按 5 计，不触发 B 关注', () => {
    const r = aggregatePoints({ ...ok, B: 0, lowSupportMonth: true });
    expect(r.effectiveB).toBe(5);
    expect(r.total).toBe(62);
    expect(r.reasons).not.toContain('B_BELOW_MIN');
  });
});

describe('feedback 两档', () => {
  const cases: [string, Partial<PointsInput>, string][] = [
    ['A 完成率 < 60%', { A: 26, APlan: 45 }, 'A_RATE_LOW'],
    ['A 占比 < 50%', { B: 40 }, 'A_SHARE_LOW'],
    ['B < 5', { B: 4 }, 'B_BELOW_MIN'],
    ['C 个人 < 4', { CPersonal: 3 }, 'C_PERSONAL_BELOW_MIN'],
    ['D = 0', { D: 0 }, 'D_ZERO'],
    ['同类问题 ≥ 2 次', { repeatIssueCount: 2 }, 'REPEAT_ISSUE'],
  ];
  for (const [name, patch, reason] of cases) {
    it(`关注：${name}`, () => {
      const r = aggregatePoints({ ...ok, ...patch });
      expect(r.feedback).toBe('attention');
      expect(r.reasons).toContain(reason);
    });
  }
  it('边界值不触发：A 完成率 60%、B=5、C 个人=4、同类问题 1 次', () => {
    const r = aggregatePoints({ ...ok, A: 27.6, APlan: 46, B: 5, C: 4, D: 3, repeatIssueCount: 1 });
    expect(r.aRate).toBe(60);
    expect(r.feedback).toBe('normal');
  });
  it('只有两档', () => {
    const r = aggregatePoints({ A: 0, B: 0, C: 0, D: 0, APlan: 0, ATarget: 0 });
    expect(['normal', 'attention']).toContain(r.feedback);
    expect(r.aRate).toBe(0);
    expect(r.aShare).toBe(0);
  });
});

describe('estimated rate', () => {
  it('APlan 远超 ATarget 时封顶 100%', () => {
    expect(aggregatePoints({ ...ok, APlan: 60 }).estimatedARate).toBe(100);
  });

  it('APlan < ATarget 时按比例计算，不封顶', () => {
    expect(aggregatePoints({ ...ok, APlan: 30, ATarget: 60 }).estimatedARate).toBe(50);
  });
});
