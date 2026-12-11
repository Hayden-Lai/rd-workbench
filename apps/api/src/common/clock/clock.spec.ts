import { describe, expect, it } from 'vitest';
import { Clock } from './clock.js';

describe('Clock', () => {
  it('now 返回注入的固定时间', () => {
    const fixed = new Date('2026-12-11T10:00:00+08:00');
    const clock = new Clock(() => fixed);

    expect(clock.now()).toEqual(fixed);
  });

  it('now 默认返回当前时间', () => {
    const clock = new Clock();
    const before = new Date();
    const now = clock.now();
    const after = new Date();

    expect(now.getTime() - before.getTime()).toBeGreaterThanOrEqual(0);
    expect(after.getTime() - now.getTime()).toBeLessThan(1000);
  });
});
