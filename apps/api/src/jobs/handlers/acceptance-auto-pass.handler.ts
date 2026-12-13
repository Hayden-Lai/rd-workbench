import type { JobDeps } from './types';

/** 验收截止后，对未抽中的待验收任务自动通过；已处理的任务不重复处理。 */
export async function acceptanceAutoPassHandler(
  now: Date,
  deps: JobDeps,
): Promise<number> {
  const candidates = await deps.db.query<{
    id: number;
    period_month: string;
  }>(
    `SELECT t.id, p.month AS period_month
       FROM task t
       JOIN period p ON p.id = t.period_id
      WHERE t.status = 'pending'
        AND t.is_sampled = false
        AND NOT EXISTS (SELECT 1 FROM acceptance a WHERE a.task_id = t.id)
        AND COALESCE(p.timeline->>'acceptance_deadline', p.timeline->>'acceptance_due') IS NOT NULL
        AND $1 >= (COALESCE(p.timeline->>'acceptance_deadline', p.timeline->>'acceptance_due'))::timestamptz
      ORDER BY t.id`,
    [now],
  );

  let processed = 0;
  for (const task of candidates.rows) {
    const done = await deps.db.tx(async (q) => {
      const inserted = await q.query(
        `INSERT INTO acceptance
           (task_id, reviewer_id, result, reason, mode, is_self_review_exception, decided_at)
         VALUES ($1, NULL, 'auto_pass', '验收截止自动通过', 'sample', false, $2)
         ON CONFLICT (task_id) DO NOTHING`,
        [task.id, now],
      );
      if ((inserted.rowCount ?? 0) === 0) {
        return false;
      }
      await q.query(
        `UPDATE task SET status = 'accepted', updated_at = $2 WHERE id = $1 AND status = 'pending'`,
        [task.id, now],
      );
      await deps.audit.write(
        {
          actorId: null,
          action: 'acceptance.auto_pass',
          targetType: 'task',
          targetId: String(task.id),
          before: { status: 'pending' },
          after: { status: 'accepted', result: 'auto_pass' },
          reason: '验收截止自动通过',
        },
        q,
      );
      return true;
    });
    if (done) {
      processed += 1;
    }
  }
  return processed;
}
