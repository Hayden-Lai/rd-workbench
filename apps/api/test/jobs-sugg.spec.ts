import { describe, expect, it, vi } from 'vitest';

import type { Suggestion } from '@rdw/shared';
import {
  cdReminderHandler,
  dailySuggestionsHandler,
  weeklyDigestHandler,
  type SuggestionJobDeps,
} from '../src/jobs/handlers/suggestions/suggestion-jobs';

function suggestion(
  id: string,
  ruleCode: string,
  priority: number,
): Suggestion {
  return {
    id,
    ruleCode,
    ruleName: ruleCode,
    priority,
    source: 'rule',
    title: `建议 ${id}`,
    description: '描述',
    targetType: 'points',
    expectedPoints: 1,
    gap: 1,
    action: 'open_task',
    createdAt: '2026-12-14T09:00:00+08:00',
  };
}

function makeDeps(
  generated: Record<number, Suggestion[]>,
  quiet = false,
): SuggestionJobDeps & {
  notify: ReturnType<typeof vi.fn>;
  isQuietHours: ReturnType<typeof vi.fn>;
} {
  const notify = vi.fn(async () => undefined);
  const isQuietHours = vi.fn(async () => quiet);
  return {
    listUserIds: async () => Object.keys(generated).map(Number),
    generate: async (userId) => generated[userId] ?? [],
    notify,
    isQuietHours,
  };
}

describe('job daily suggestions', () => {
  it('仅为有建议的用户发送，每人不超过 3 条，不发送空摘要', async () => {
    const deps = makeDeps({
      1: [suggestion('1', 'R1', 100)],
      2: [],
      3: [
        suggestion('3a', 'R4', 85),
        suggestion('3b', 'R5', 80),
        suggestion('3c', 'R6', 75),
      ],
    });
    const result = await dailySuggestionsHandler(
      new Date('2026-12-16T09:00:00+08:00'),
      deps,
    );
    expect(result.notified).toBe(2);
    expect(deps.notify).toHaveBeenCalledTimes(2);
    const calls = deps.notify.mock.calls as unknown as Array<
      [number, string, { count: number }]
    >;
    expect(calls.find((call) => call[0] === 2)).toBeUndefined();
    for (const call of calls) {
      expect(call[1]).toBe('suggestion.daily');
      expect(call[2].count).toBeLessThanOrEqual(3);
    }

    await dailySuggestionsHandler(
      new Date('2026-12-16T10:00:00+08:00'),
      deps,
    );
    expect(deps.notify).toHaveBeenCalledTimes(2);
  });
});

describe('job digest', () => {
  it('周一发送摘要，非周一不发送', async () => {
    const deps = makeDeps({ 1: [suggestion('1', 'R1', 100)] });
    const monday = await weeklyDigestHandler(
      new Date('2026-12-14T09:00:00+08:00'),
      deps,
    );
    expect(monday.notified).toBe(1);
    expect(deps.notify).toHaveBeenCalledWith(
      1,
      'digest.weekly',
      expect.any(Object),
    );

    const tuesday = await weeklyDigestHandler(
      new Date('2026-12-15T09:00:00+08:00'),
      deps,
    );
    expect(tuesday.skipped).toBe(true);
    expect(deps.notify).toHaveBeenCalledTimes(1);
  });

  it('15 日发送 C/D 提醒，非 15 日不发送', async () => {
    const deps = makeDeps({
      1: [suggestion('1', 'R5', 80), suggestion('2', 'R6', 75)],
    });
    const fifteenth = await cdReminderHandler(
      new Date('2026-12-15T09:00:00+08:00'),
      deps,
    );
    expect(fifteenth.notified).toBe(1);
    expect(deps.notify).toHaveBeenCalledWith(
      1,
      'cd.reminder',
      expect.any(Object),
    );

    const fourteenth = await cdReminderHandler(
      new Date('2026-12-14T09:00:00+08:00'),
      deps,
    );
    expect(fourteenth.skipped).toBe(true);
  });
});

describe('job quiet hours', () => {
  it('免打扰内普通建议不推送，P0/P1 仍推送', async () => {
    const deps = makeDeps(
      {
        1: [suggestion('1', 'R5', 80)],
        2: [suggestion('2', 'R1', 100)],
      },
      true,
    );
    const result = await dailySuggestionsHandler(
      new Date('2026-12-17T23:00:00+08:00'),
      deps,
    );
    expect(result.notified).toBe(1);
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(
      2,
      'suggestion.daily',
      expect.any(Object),
    );
  });
});
