import { describe, expect, it } from 'vitest';

import { computeRealtimeLayers } from './realtime.js';
import type { TaskLayerShare } from './realtime.js';

function shareOf(
  layers: ReturnType<typeof computeRealtimeLayers>,
  id: string,
): TaskLayerShare {
  const share = layers.perTask.find((item) => item.id === id);
  if (!share) throw new Error(`missing task share: ${id}`);
  return share;
}

function assertAtMostOneNonZero(share: TaskLayerShare): void {
  const nonZeroCount = [
    share.confirmed,
    share.pending,
    share.estimatedMax,
  ].filter((value) => value !== 0).length;
  expect(nonZeroCount).toBeLessThanOrEqual(1);
}

describe('four layers', () => {
  it('四层互斥且 total 等于四层之和', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 8,
      tasks: [
        {
          id: 't1',
          category: 'A',
          status: 'accepted',
          planPoints: 10,
          isPlanned: true,
          acceptanceResult: 'pass',
        },
        {
          id: 't2',
          category: 'A',
          status: 'pending',
          planPoints: 5,
          isPlanned: true,
          acceptanceResult: null,
        },
        {
          id: 't3',
          category: 'A',
          status: 'active',
          planPoints: 6,
          isPlanned: true,
          acceptanceResult: null,
        },
      ],
    });

    expect(result.settled).toBe(8);
    expect(result.confirmed).toBe(10);
    expect(result.pending).toBe(5);
    expect(result.estimatedMax).toBe(6);
    expect(result.total).toBe(29);

    const t1 = shareOf(result, 't1');
    const t2 = shareOf(result, 't2');
    const t3 = shareOf(result, 't3');

    expect(t1.confirmed).toBe(10);
    expect(t1.pending).toBe(0);
    expect(t1.estimatedMax).toBe(0);

    expect(t2.pending).toBe(5);
    expect(t2.confirmed).toBe(0);
    expect(t2.estimatedMax).toBe(0);

    expect(t3.estimatedMax).toBe(6);
    expect(t3.confirmed).toBe(0);
    expect(t3.pending).toBe(0);

    assertAtMostOneNonZero(t1);
    assertAtMostOneNonZero(t2);
    assertAtMostOneNonZero(t3);
  });
});

describe('D and settled', () => {
  it('D 类任务：未通过抽查留 pending，通过进 confirmed', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      tasks: [
        {
          id: 'd-pending',
          category: 'D',
          status: 'pending',
          planPoints: 3,
          isPlanned: true,
          acceptanceResult: null,
        },
        {
          id: 'd-pass',
          category: 'D',
          status: 'accepted',
          planPoints: 3,
          isPlanned: true,
          acceptanceResult: 'pass',
        },
      ],
    });

    const pending = shareOf(result, 'd-pending');
    expect(pending.pending).toBe(3);
    expect(pending.confirmed).toBe(0);
    expect(pending.estimatedMax).toBe(0);

    const pass = shareOf(result, 'd-pass');
    expect(pass.confirmed).toBe(3);
    expect(pass.pending).toBe(0);
    expect(pass.estimatedMax).toBe(0);

    assertAtMostOneNonZero(pending);
    assertAtMostOneNonZero(pass);
  });

  it('上月已结算跨月预分不进本月任何层，settled 只等于 settledPrevious', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 8,
      tasks: [
        {
          id: 'xm-settled-prev',
          category: 'A',
          status: 'active',
          planPoints: 12,
          isPlanned: false,
          acceptanceResult: null,
          crossMonth: {
            prepaidBefore: 9.6,
            prepaidThisMonth: 0,
          },
        },
      ],
    });

    expect(result.settled).toBe(8);
    expect(result.confirmed).toBe(0);
    expect(result.pending).toBe(0);
    expect(result.estimatedMax).toBe(0);

    const share = shareOf(result, 'xm-settled-prev');
    expect(share.confirmed).toBe(0);
    expect(share.pending).toBe(0);
    expect(share.estimatedMax).toBe(0);
  });
});

describe('cap by plan', () => {
  it('estimatedMax 按 A/B/C/D 计划分封顶', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      planCap: { A: 100 },
      tasks: [
        {
          id: 'c-confirmed',
          category: 'A',
          status: 'accepted',
          planPoints: 60,
          isPlanned: true,
          acceptanceResult: 'pass',
        },
        {
          id: 'c-active-1',
          category: 'A',
          status: 'active',
          planPoints: 30,
          isPlanned: true,
          acceptanceResult: null,
        },
        {
          id: 'c-active-2',
          category: 'A',
          status: 'active',
          planPoints: 30,
          isPlanned: true,
          acceptanceResult: null,
        },
      ],
    });

    expect(result.confirmed).toBe(60);
    expect(result.estimatedMax).toBe(40);

    const confirmed = shareOf(result, 'c-confirmed');
    assertAtMostOneNonZero(confirmed);
    assertAtMostOneNonZero(shareOf(result, 'c-active-1'));
    assertAtMostOneNonZero(shareOf(result, 'c-active-2'));
  });

  it('未计划任务不计入 estimatedMax', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      tasks: [
        {
          id: 'u-unplanned',
          category: 'A',
          status: 'active',
          planPoints: 50,
          isPlanned: false,
          acceptanceResult: null,
        },
      ],
    });

    expect(result.estimatedMax).toBe(0);
    const share = shareOf(result, 'u-unplanned');
    expect(share.estimatedMax).toBe(0);
    assertAtMostOneNonZero(share);
  });
});

describe('no double count', () => {
  it('跨月 pending：confirmed=prepay，pending=remaining−prepay，estimatedMax=0', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      tasks: [
        {
          id: 'xm-pending',
          category: 'A',
          status: 'pending',
          planPoints: 13,
          isPlanned: true,
          acceptanceResult: null,
          crossMonth: {
            prepaidBefore: 5.2,
            prepaidThisMonth: 5.2,
          },
        },
      ],
    });

    const share = shareOf(result, 'xm-pending');
    expect(share.confirmed).toBeCloseTo(5.2, 2);
    expect(share.pending).toBeCloseTo(2.6, 2);
    expect(share.estimatedMax).toBe(0);
    expect(share.confirmed + share.pending + share.estimatedMax).toBeCloseTo(7.8, 2);
  });

  it('同一跨月任务 active：confirmed=prepay，estimatedMax=remaining−prepay，pending=0', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      tasks: [
        {
          id: 'xm-active',
          category: 'A',
          status: 'active',
          planPoints: 13,
          isPlanned: true,
          acceptanceResult: null,
          crossMonth: {
            prepaidBefore: 5.2,
            prepaidThisMonth: 5.2,
          },
        },
      ],
    });

    const share = shareOf(result, 'xm-active');
    expect(share.confirmed).toBeCloseTo(5.2, 2);
    expect(share.pending).toBe(0);
    expect(share.estimatedMax).toBeCloseTo(2.6, 2);
  });

  it('同一跨月任务验收通过：confirmed=remaining，其余层为 0', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      tasks: [
        {
          id: 'xm-pass',
          category: 'A',
          status: 'accepted',
          planPoints: 13,
          isPlanned: true,
          acceptanceResult: 'pass',
          crossMonth: {
            prepaidBefore: 5.2,
            prepaidThisMonth: 5.2,
          },
        },
      ],
    });

    const share = shareOf(result, 'xm-pass');
    expect(share.confirmed).toBeCloseTo(7.8, 2);
    expect(share.pending).toBe(0);
    expect(share.estimatedMax).toBe(0);
  });

  it('跨月第 1 月即通过：confirmed=P，其余层为 0', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      tasks: [
        {
          id: 'xm-pass-first',
          category: 'A',
          status: 'accepted',
          planPoints: 13,
          isPlanned: true,
          acceptanceResult: 'pass',
          crossMonth: {
            prepaidBefore: 0,
            prepaidThisMonth: 0,
          },
        },
      ],
    });

    const share = shareOf(result, 'xm-pass-first');
    expect(share.confirmed).toBe(13);
    expect(share.pending).toBe(0);
    expect(share.estimatedMax).toBe(0);
  });

  it('累计预分不超过 80% 上限：P=10、prepaidBefore=7.5、prepaidThisMonth=2 -> prepay=0.5', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      tasks: [
        {
          id: 'xm-cap80',
          category: 'A',
          status: 'pending',
          planPoints: 10,
          isPlanned: true,
          acceptanceResult: null,
          crossMonth: {
            prepaidBefore: 7.5,
            prepaidThisMonth: 2,
          },
        },
      ],
    });

    const share = shareOf(result, 'xm-cap80');
    expect(share.confirmed).toBeCloseTo(0.5, 2);
    expect(share.pending).toBeCloseTo(2, 2);
    expect(share.estimatedMax).toBe(0);
  });

  it('每个非跨月任务仅计入一层', () => {
    const result = computeRealtimeLayers({
      currentMonth: '2026-12',
      settledPrevious: 0,
      tasks: [
        {
          id: 'n-pass',
          category: 'A',
          status: 'accepted',
          planPoints: 10,
          isPlanned: true,
          acceptanceResult: 'pass',
        },
        {
          id: 'n-pending',
          category: 'A',
          status: 'pending',
          planPoints: 5,
          isPlanned: true,
          acceptanceResult: null,
        },
        {
          id: 'n-active',
          category: 'A',
          status: 'active',
          planPoints: 4,
          isPlanned: true,
          acceptanceResult: null,
        },
        {
          id: 'n-rejected',
          category: 'B',
          status: 'rejected',
          planPoints: 7,
          isPlanned: true,
          acceptanceResult: null,
        },
      ],
    });

    for (const id of ['n-pass', 'n-pending', 'n-active', 'n-rejected']) {
      assertAtMostOneNonZero(shareOf(result, id));
    }
  });
});
