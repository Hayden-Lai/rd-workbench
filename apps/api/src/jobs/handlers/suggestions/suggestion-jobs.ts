import type { Suggestion } from '@rdw/shared';

export interface SuggestionJobDeps {
  listUserIds(): Promise<number[]>;
  generate(userId: number, month: string): Promise<Suggestion[]>;
  notify(
    userId: number,
    event: string,
    vars: Record<string, unknown>,
  ): Promise<void>;
  isQuietHours?(userId: number, now: Date): Promise<boolean>;
}

function shanghai(now: Date): Date {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000);
}

function monthOf(now: Date): string {
  return shanghai(now).toISOString().slice(0, 7);
}

function dateKey(now: Date): string {
  return shanghai(now).toISOString().slice(0, 10);
}

function isP0P1(suggestion: Suggestion): boolean {
  return suggestion.priority >= 85;
}

async function mayNotify(
  deps: SuggestionJobDeps,
  userId: number,
  now: Date,
  suggestions: Suggestion[],
): Promise<boolean> {
  if (suggestions.length === 0) return false;
  if (!deps.isQuietHours) return true;
  const quiet = await deps.isQuietHours(userId, now);
  if (!quiet) return true;
  return suggestions.some((item) => isP0P1(item));
}

const dailySent = new Set<string>();

export async function dailySuggestionsHandler(
  now: Date,
  deps: SuggestionJobDeps,
): Promise<{ notified: number }> {
  let notified = 0;
  const users = await deps.listUserIds();
  for (const userId of users) {
    try {
      const suggestions = await deps.generate(userId, monthOf(now));
      const key = `${dateKey(now)}:${userId}`;
      if (dailySent.has(key)) continue;
      if (!(await mayNotify(deps, userId, now, suggestions))) continue;
      await deps.notify(userId, 'suggestion.daily', {
        suggestions: suggestions.map((item) => item.title),
        count: suggestions.length,
      });
      dailySent.add(key);
      notified += 1;
    } catch {
      // 单个用户失败不影响其他用户。
    }
  }
  return { notified };
}

const weeklySent = new Set<string>();

export async function weeklyDigestHandler(
  now: Date,
  deps: SuggestionJobDeps,
): Promise<{ notified: number; skipped: boolean }> {
  const local = shanghai(now);
  if (local.getUTCDay() !== 1) {
    return { notified: 0, skipped: true };
  }
  const week = dateKey(now);
  let notified = 0;
  const users = await deps.listUserIds();
  for (const userId of users) {
    try {
      const key = `${week}:${userId}`;
      if (weeklySent.has(key)) continue;
      const suggestions = await deps.generate(userId, monthOf(now));
      if (!(await mayNotify(deps, userId, now, suggestions))) continue;
      await deps.notify(userId, 'digest.weekly', {
        digest: suggestions.map((item) => item.title).join('；'),
        count: suggestions.length,
      });
      weeklySent.add(key);
      notified += 1;
    } catch {
      // 单个用户失败不影响其他用户。
    }
  }
  return { notified, skipped: false };
}

const cdSent = new Set<string>();

export async function cdReminderHandler(
  now: Date,
  deps: SuggestionJobDeps,
): Promise<{ notified: number; skipped: boolean }> {
  const local = shanghai(now);
  if (local.getUTCDate() !== 15) {
    return { notified: 0, skipped: true };
  }
  const month = monthOf(now);
  let notified = 0;
  const users = await deps.listUserIds();
  for (const userId of users) {
    try {
      const key = `${month}:${userId}`;
      if (cdSent.has(key)) continue;
      const suggestions = await deps.generate(userId, month);
      const cd = suggestions.filter(
        (item) => item.ruleCode === 'R5' || item.ruleCode === 'R6',
      );
      if (!(await mayNotify(deps, userId, now, cd))) continue;
      await deps.notify(userId, 'cd.reminder', {
        taskTitle: 'C/D 类任务',
        count: cd.length,
      });
      cdSent.add(key);
      notified += 1;
    } catch {
      // 单个用户失败不影响其他用户。
    }
  }
  return { notified, skipped: false };
}
