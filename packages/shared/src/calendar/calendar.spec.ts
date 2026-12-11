import { describe, expect, it } from 'vitest';
import {
  addWorkdays,
  isWorkday,
  nthWorkday,
  workdaysInMonth,
} from './index.js';

describe('calendar', () => {
  it('workdaysInMonth 2026-12 无节假日返回 23', () => {
    expect(workdaysInMonth('2026-12', [], [])).toBe(23);
  });

  it('workdaysInMonth 2026-12 含元旦调休返回正确', () => {
    expect(workdaysInMonth('2026-12', ['2026-12-31'], ['2026-12-26'])).toBe(23);
  });

  it('nthWorkday 2026-12 第 2 个工作日为 12-02', () => {
    expect(nthWorkday('2026-12', 2, [], [])).toBe('2026-12-02');
  });

  it('nthWorkday 2026-12 第 1 个工作日为 12-01', () => {
    expect(nthWorkday('2026-12', 1, [], [])).toBe('2026-12-01');
  });

  it('addWorkdays 2026-12-01 加 5 个工作日为 2026-12-08', () => {
    expect(addWorkdays('2026-12-01', 5, [], [])).toBe('2026-12-08');
  });

  it('addWorkdays 跨周末正确', () => {
    expect(addWorkdays('2026-12-04', 1, [], [])).toBe('2026-12-07');
  });

  it('isWorkday 周六为 false', () => {
    expect(isWorkday('2026-12-05', [], [])).toBe(false);
  });

  it('isWorkday 调休上班为 true', () => {
    expect(isWorkday('2026-12-26', [], ['2026-12-26'])).toBe(true);
  });

  it('isWorkday 节假日为 false', () => {
    expect(isWorkday('2026-12-31', ['2026-12-31'], [])).toBe(false);
  });
});

describe('calendar example', () => {
  it('2026-12 无节假日工作日=23', () => {
    expect(workdaysInMonth('2026-12', [], [])).toBe(23);
  });

  it('2026-12 传入元旦调休集合后结果正确', () => {
    expect(workdaysInMonth('2026-12', ['2026-12-31'], ['2026-12-26'])).toBe(23);
  });
});
