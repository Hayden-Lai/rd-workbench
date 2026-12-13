import { addWorkdays } from '@rdw/shared';

import { notifyOnce, shanghaiDate } from './notify';
import type { JobDeps } from './types';

interface OverdueBatchRow {
  id: number;
  period_id: number;
  month: string;
  deadline: string;
}

/** 结算草稿超过发布截止 5 个工作日，提醒全部经理与 BOSS；同一批次只提醒一次。 */
export async function settlementOverdueReminderHandler(
  now: Date,
  deps: JobDeps,
): Promise<number> {
  const batches = await deps.db.query<OverdueBatchRow>(
    `SELECT b.id, b.period_id, p.month,
            COALESCE(p.timeline->>'settlement_due', p.timeline->>'settlement_deadline') AS deadline
       FROM settlement_batch b
       JOIN period p ON p.id = b.period_id
      WHERE b.status = 'draft'
        AND COALESCE(p.timeline->>'settlement_due', p.timeline->>'settlement_deadline') IS NOT NULL
      ORDER BY b.id`,
  );
  if (batches.rows.length === 0) {
    return 0;
  }

  const managers = await deps.db.query<{ id: number }>(
    `SELECT DISTINCT u.id
       FROM app_user u
       JOIN user_role ur ON ur.user_id = u.id
       JOIN role r ON r.id = ur.role_id
      WHERE r.code IN ('manager', 'boss') AND u.status = 'active'`,
  );

  const today = shanghaiDate(now);
  let sent = 0;
  for (const batch of batches.rows) {
    const deadlineDate = batch.deadline.slice(0, 10);
    const overdueFrom = addWorkdays(deadlineDate, 5, [], []);
    if (today <= overdueFrom) {
      continue;
    }
    for (const user of managers.rows) {
      const created = await notifyOnce(deps.db, {
        userId: user.id,
        event: 'settlement.overdue',
        title: `结算发布超时：${batch.month}`,
        body: `${batch.month} 结算草稿已超过发布截止 5 个工作日，请尽快发布。`,
        link: `/settlement/${batch.period_id}`,
        now,
      });
      if (created) {
        sent += 1;
      }
    }
  }
  return sent;
}
