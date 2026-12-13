import type { JobDeps } from './types';

/**
 * 锁定日 18:00 未锁定的已确认计划自动锁定。
 * monthly_plan.locked_by 是 app_user 外键，系统锁定用 locked_by=NULL + auto_locked=true 表示。
 */
export async function planAutoLockHandler(
  now: Date,
  deps: JobDeps,
): Promise<number> {
  return deps.db.tx(async (q) => {
    const result = await q.query<{ id: number; user_id: number }>(
      `UPDATE monthly_plan mp
          SET status = 'locked',
              locked_at = $1,
              locked_by = NULL,
              auto_locked = true,
              updated_at = $1
         FROM period p
        WHERE mp.period_id = p.id
          AND mp.status = 'confirmed'
          AND mp.locked_at IS NULL
          AND COALESCE(p.timeline->>'lock_at', p.timeline->>'plan_lock') IS NOT NULL
          AND $1 >= (COALESCE(p.timeline->>'lock_at', p.timeline->>'plan_lock'))::timestamptz
        RETURNING mp.id, mp.user_id`,
      [now],
    );

    for (const row of result.rows) {
      await deps.audit.write(
        {
          actorId: null,
          action: 'plan.auto_lock',
          targetType: 'monthly_plan',
          targetId: String(row.id),
          before: { status: 'confirmed' },
          after: { status: 'locked', autoLocked: true },
          reason: '超时自动锁定',
        },
        q,
      );
    }

    return result.rowCount ?? 0;
  });
}
