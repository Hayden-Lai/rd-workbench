import { describe, expect, it } from 'vitest';
import {
  autoPassDue,
  batchAccept,
  decideSampling,
  determineAcceptanceMode,
  mapReviewer,
  validateEvidenceLength,
  type AcceptanceTask,
} from './acceptance.js';

function makeTask(overrides: Partial<AcceptanceTask> = {}): AcceptanceTask {
  return {
    id: 'task-1',
    ownerId: 'owner-1',
    reviewerId: 'reviewer-1',
    category: 'A',
    priority: 'P2',
    workTypeCode: 'A_NORMAL',
    evidenceText: '',
    isSampled: false,
    ...overrides,
  };
}

describe('T-14', () => {
  it('批量验收自动排除负责人=审核人并返回排除数量', () => {
    const tasks = [
      makeTask({ id: 'task-1', ownerId: 'owner-1', reviewerId: 'reviewer-1' }),
      makeTask({ id: 'task-2', ownerId: 'reviewer-1', reviewerId: 'reviewer-1' }),
      makeTask({ id: 'task-3', ownerId: 'owner-3', reviewerId: 'reviewer-1' }),
    ];

    const result = batchAccept(tasks, 'reviewer-1');

    expect(result.excludedCount).toBe(1);
    expect(result.excludedIds).toEqual(['task-2']);
    expect(result.acceptedIds).toEqual(['task-1', 'task-3']);
  });
});

describe('T-15', () => {
  it('证据 49 字被拒，50 字通过（按字符数，含中文）', () => {
    const text49 = '研'.repeat(49);
    const text50 = '研'.repeat(50);

    expect(validateEvidenceLength(text49)).toBe(false);
    expect(validateEvidenceLength(text50)).toBe(true);
  });
});

describe('T-18', () => {
  it('抽检决定对同一任务确定性（哈希种子）', () => {
    const taskId = 'task-abc';
    const seed = '2026-12';

    const first = decideSampling(taskId, seed);
    for (let i = 0; i < 10; i += 1) {
      expect(decideSampling(taskId, seed)).toBe(first);
    }
  });

  it('未抽中到验收截止 → auto_pass', () => {
    const task = makeTask({ isSampled: false });
    const now = new Date('2026-12-31T10:00:00.000Z');
    const dueDate = new Date('2026-12-30T10:00:00.000Z');

    expect(autoPassDue(task, now, dueDate)).toBe('auto_pass');
  });

  it('未到验收截止 → fail', () => {
    const task = makeTask({ isSampled: false });
    const now = new Date('2026-12-29T10:00:00.000Z');
    const dueDate = new Date('2026-12-30T10:00:00.000Z');

    expect(autoPassDue(task, now, dueDate)).toBe('fail');
  });
});

describe('reviewer mapping', () => {
  it('组长审工程师 → 经理', () => {
    const result = mapReviewer({
      reviewerRole: 'group_leader',
      taskOwnerRole: 'engineer',
    });

    expect(result.reviewerRole).toBe('manager');
  });

  it('经理审组长 → BOSS', () => {
    const result = mapReviewer({
      reviewerRole: 'manager',
      taskOwnerRole: 'group_leader',
    });

    expect(result.reviewerRole).toBe('boss');
  });

  it('BOSS 审经理 → 经理', () => {
    const result = mapReviewer({
      reviewerRole: 'boss',
      taskOwnerRole: 'manager',
    });

    expect(result.reviewerRole).toBe('manager');
  });

  it('BOSS 审经理 → 指定人', () => {
    const result = mapReviewer({
      reviewerRole: 'boss',
      taskOwnerRole: 'manager',
      designatedUserId: 'user-42',
    });

    expect(result.reviewerRole).toBe('designated');
    expect(result.designatedUserId).toBe('user-42');
  });

  it('组长审经理 → 抛出异常', () => {
    expect(() =>
      mapReviewer({
        reviewerRole: 'group_leader',
        taskOwnerRole: 'manager',
      }),
    ).toThrow('组长不能审核经理');
  });
});

describe('full vs sample', () => {
  const cases: Array<{
    name: string;
    task: AcceptanceTask;
    expected: 'full' | 'sample';
  }> = [
    {
      name: 'A_L 全验',
      task: makeTask({ workTypeCode: 'A_L', priority: 'P2' }),
      expected: 'full',
    },
    {
      name: 'B_S2L 全验',
      task: makeTask({ workTypeCode: 'B_S2L', priority: 'P2' }),
      expected: 'full',
    },
    {
      name: 'C 长文档全验',
      task: makeTask({ category: 'C', workTypeCode: 'C_LONG', priority: 'P2' }),
      expected: 'full',
    },
    {
      name: 'P0 全验',
      task: makeTask({ priority: 'P0', workTypeCode: 'A_NORMAL' }),
      expected: 'full',
    },
    {
      name: 'P1 全验',
      task: makeTask({ priority: 'P1', workTypeCode: 'A_NORMAL' }),
      expected: 'full',
    },
    {
      name: 'P2 普通抽检',
      task: makeTask({ priority: 'P2', workTypeCode: 'A_NORMAL' }),
      expected: 'sample',
    },
    {
      name: 'P3 普通抽检',
      task: makeTask({ priority: 'P3', workTypeCode: 'A_NORMAL' }),
      expected: 'sample',
    },
  ];

  it.each(cases)('$name → $expected', ({ task, expected }) => {
    expect(determineAcceptanceMode(task)).toBe(expected);
  });
});
