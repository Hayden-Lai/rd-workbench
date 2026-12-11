import { describe, expect, it } from 'vitest';
import {
  computeInsertBuffer,
  suggestP3Delay,
  type InsertBufferInput,
  type TaskForInsertBuffer,
} from './insert-buffer.js';

function makeTask(overrides: Partial<TaskForInsertBuffer> = {}): TaskForInsertBuffer {
  return {
    id: 'task-1',
    priority: 'P3',
    isFixedCommitment: false,
    ownerId: 'owner-1',
    ...overrides,
  };
}

describe('T-13', () => {
  it('overflowDays=2.3、maxBufferDays 默认 5 时返回 3', () => {
    const input: InsertBufferInput = {
      overflowDays: 2.3,
      tasks: [],
    };
    expect(computeInsertBuffer(input)).toBe(3);
  });

  it('overflowDays=0 时返回 0', () => {
    const input: InsertBufferInput = {
      overflowDays: 0,
      tasks: [],
    };
    expect(computeInsertBuffer(input)).toBe(0);
  });

  it('overflowDays=5.0 时返回 5', () => {
    const input: InsertBufferInput = {
      overflowDays: 5.0,
      tasks: [],
    };
    expect(computeInsertBuffer(input)).toBe(5);
  });

  it('overflowDays=5.1 时返回 5（封顶）', () => {
    const input: InsertBufferInput = {
      overflowDays: 5.1,
      tasks: [],
    };
    expect(computeInsertBuffer(input)).toBe(5);
  });

  it('overflowDays=0.1 时返回 1', () => {
    const input: InsertBufferInput = {
      overflowDays: 0.1,
      tasks: [],
    };
    expect(computeInsertBuffer(input)).toBe(1);
  });
});

describe('exclude', () => {
  it('仅考虑 P3 任务，P0/P1/P2 被排除', () => {
    const input: InsertBufferInput = {
      overflowDays: 2.3,
      tasks: [
        makeTask({ id: 'p0', priority: 'P0' }),
        makeTask({ id: 'p1', priority: 'P1' }),
        makeTask({ id: 'p2', priority: 'P2' }),
        makeTask({ id: 'p3', priority: 'P3' }),
      ],
    };
    const result = suggestP3Delay(input, 'operator');
    expect(result.map((item) => item.taskId)).toEqual(['p3']);
  });

  it('P3 任务中 isFixedCommitment=true 的被排除', () => {
    const input: InsertBufferInput = {
      overflowDays: 2.3,
      tasks: [
        makeTask({ id: 'fixed', isFixedCommitment: true }),
        makeTask({ id: 'normal', isFixedCommitment: false }),
      ],
    };
    const result = suggestP3Delay(input, 'operator');
    expect(result.map((item) => item.taskId)).toEqual(['normal']);
  });

  it('P3 任务中 ownerId 等于 operatorId 的被排除', () => {
    const input: InsertBufferInput = {
      overflowDays: 2.3,
      tasks: [
        makeTask({ id: 'own', ownerId: 'operator' }),
        makeTask({ id: 'other', ownerId: 'someone-else' }),
      ],
    };
    const result = suggestP3Delay(input, 'operator');
    expect(result.map((item) => item.taskId)).toEqual(['other']);
  });

  it('按 dueDate 升序取前 X 个，无 dueDate 的排最后', () => {
    const input: InsertBufferInput = {
      overflowDays: 2.3,
      tasks: [
        makeTask({ id: 'no-date', dueDate: undefined }),
        makeTask({ id: 'late', dueDate: '2026-12-20' }),
        makeTask({ id: 'early', dueDate: '2026-12-01' }),
        makeTask({ id: 'middle', dueDate: '2026-12-10' }),
      ],
    };
    const result = suggestP3Delay(input, 'operator');
    expect(result.map((item) => item.taskId)).toEqual([
      'early',
      'middle',
      'late',
    ]);
  });

  it('返回结果数量不超过 X', () => {
    const input: InsertBufferInput = {
      overflowDays: 2.3,
      tasks: [
        makeTask({ id: 'a', dueDate: '2026-12-01' }),
        makeTask({ id: 'b', dueDate: '2026-12-02' }),
        makeTask({ id: 'c', dueDate: '2026-12-03' }),
        makeTask({ id: 'd', dueDate: '2026-12-04' }),
        makeTask({ id: 'e', dueDate: '2026-12-05' }),
      ],
    };
    const result = suggestP3Delay(input, 'operator');
    expect(result.length).toBeLessThanOrEqual(3);
    expect(result.map((item) => item.taskId)).toEqual(['a', 'b', 'c']);
  });

  it('当没有符合条件的 P3 任务时返回空数组', () => {
    const input: InsertBufferInput = {
      overflowDays: 2.3,
      tasks: [
        makeTask({ id: 'p0', priority: 'P0' }),
        makeTask({ id: 'fixed', isFixedCommitment: true }),
        makeTask({ id: 'own', ownerId: 'operator' }),
      ],
    };
    const result = suggestP3Delay(input, 'operator');
    expect(result).toEqual([]);
  });
});
