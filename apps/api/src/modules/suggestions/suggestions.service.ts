import { Inject, Injectable } from '@nestjs/common';
import {
  PRESET_SUGGESTION_RULES,
  generateSuggestions,
  type Suggestion,
  type SuggestionInput,
} from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';

interface TaskRow {
  id: number;
  title: string;
  category: 'A' | 'B' | 'C' | 'D';
  status: string;
  due_date: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  owner_id: number;
  fixed_points: number;
  plan_days: number;
}

const TASKS_SQL = `
  SELECT t.id, t.title, t.category, t.status, t.due_date, t.priority,
         t.owner_id, t.fixed_points, t.plan_days
    FROM task t
    JOIN period p ON p.id = t.period_id
   WHERE t.owner_id = $1 AND p.month = $2
   ORDER BY t.id
`;

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const LATEST_RUN_SQL = `
  SELECT output
    FROM suggestion_run
   WHERE user_id = $1 AND source = 'rule' AND created_at >= $2
   ORDER BY id DESC
   LIMIT 1
`;

const INSERT_RUN_SQL = `
  INSERT INTO suggestion_run
    (user_id, rule_ids, source, prompt_version, input_hash, output,
     fallback_reason, created_at, updated_at)
  VALUES ($1, $2::jsonb, 'rule', 'v1', $3, $4::jsonb, NULL, $5, $5)
`;

const DISMISSED_SQL = `
  SELECT suggestion_id FROM suggestion_dismissal WHERE user_id = $1
`;

const UPSERT_DISMISSAL_SQL = `
  INSERT INTO suggestion_dismissal (user_id, suggestion_id, action, created_at, updated_at)
  VALUES ($1, $2, $3, $4, $4)
  ON CONFLICT (user_id, suggestion_id)
  DO UPDATE SET action = EXCLUDED.action, updated_at = EXCLUDED.updated_at
`;

@Injectable()
export class SuggestionsService {
  constructor(
    private readonly db: DbService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async getSuggestionsForUser(
    userId: number,
    month: string,
  ): Promise<Suggestion[]> {
    const now = this.clock.now();
    const latest = await this.db.query<{ output: Suggestion[] | null }>(
      LATEST_RUN_SQL,
      [userId, new Date(now.getTime() - CACHE_TTL_MS)],
    );
    const cached = latest.rows[0]?.output;
    if (Array.isArray(cached) && cached.length > 0) {
      return this.visible(userId, cached);
    }
    const rows = await this.db.query<TaskRow>(TASKS_SQL, [userId, month]);
    const today = now.toISOString().slice(0, 10);
    const tasks = rows.rows.map((row) => ({
      id: String(row.id),
      title: row.title,
      category: row.category,
      status: row.status,
      dueDate: row.due_date,
      priority: row.priority,
      ownerId: String(row.owner_id),
    }));
    const accepted = rows.rows.filter((row) => row.status === 'accepted');
    const sum = (category: string): number =>
      accepted
        .filter((row) => row.category === category)
        .reduce((total, row) => total + Number(row.fixed_points), 0);
    const a = sum('A');
    const b = sum('B');
    const c = sum('C');
    const d = sum('D');
    const total = a + b + c + d;
    const planDays = rows.rows.reduce(
      (accumulator, row) => accumulator + Number(row.plan_days),
      0,
    );
    const capacity = 19;
    const overdueCount = rows.rows.filter(
      (row) =>
        row.due_date < today &&
        row.status !== 'accepted' &&
        row.status !== 'cancelled',
    ).length;
    const blockedCount = rows.rows.filter(
      (row) => row.status === 'blocked',
    ).length;

    const input: SuggestionInput = {
      userId: String(userId),
      month,
      points: {
        a,
        b,
        c,
        d,
        total,
        aRate: Math.min(100, (a / 45) * 100),
        aShare: total > 0 ? (a / total) * 100 : 0,
        feedback: 'normal',
      },
      capacity: {
        workdays: 22,
        standardCapacity: capacity,
        buffer: capacity * 0.1,
        loadRate: (planDays / capacity) * 100,
        wip: rows.rows.filter((row) => row.status === 'active').length,
      },
      tasks,
      overdueCount,
      blockedCount,
      planTooLow: false,
    };

    const suggestions = generateSuggestions(
      input,
      PRESET_SUGGESTION_RULES,
      now,
    );
    await this.db.query(INSERT_RUN_SQL, [
      userId,
      JSON.stringify(suggestions.map((item) => item.ruleCode)),
      `suggestions:${month}`,
      JSON.stringify(suggestions),
      now,
    ]);
    return this.visible(userId, suggestions);
  }

  async dismiss(
    userId: number,
    suggestionId: string,
    action: 'later' | 'week' | 'ignore',
  ): Promise<{ ok: boolean }> {
    const month = suggestionId.split('-').slice(0, 2).join('-');
    const suggestions = await this.getSuggestionsForUser(userId, month);
    const target = suggestions.find((item) => item.id === suggestionId);
    if (!target) {
      throw new AppError('NOT_FOUND', '建议不存在');
    }
    if (action === 'ignore' && target.priority >= 90) {
      throw new AppError('RULE_SUGGESTION_CANNOT_IGNORE');
    }
    await this.db.query(UPSERT_DISMISSAL_SQL, [
      userId,
      suggestionId,
      action,
      this.clock.now(),
    ]);
    return { ok: true };
  }

  private async visible(
    userId: number,
    suggestions: Suggestion[],
  ): Promise<Suggestion[]> {
    const result = await this.db.query<{ suggestion_id: string }>(
      DISMISSED_SQL,
      [userId],
    );
    const dismissed = new Set(result.rows.map((row) => row.suggestion_id));
    return suggestions.filter((item) => !dismissed.has(item.id));
  }
}
