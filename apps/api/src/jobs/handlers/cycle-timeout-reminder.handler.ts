import { notifyOnce, shanghaiDate, subtractWorkdays } from './notify';
import type { JobDeps } from './types';

interface TimeoutRow {
  id: number;
  task_title: string;
  applicant_name: string;
  approver_id: number | null;
  created_at: Date;
}

/** 周期变更申请超过 2 个工作日未审批，提醒审批人与全部 BOSS；同一申请只提醒一次。 */
export async function cycleTimeoutReminderHandler(
  now: Date,
  deps: JobDeps,
): Promise<number> {
  const cutoffDate = subtractWorkdays(shanghaiDate(now), 2);
  const cutoff = new Date(`${cutoffDate}T23:59:59+08:00`);

  const requests = await deps.db.query<TimeoutRow>(
    `SELECT c.id, t.title AS task_title, u.display_name AS applicant_name,
            c.approver_id, c.created_at
       FROM cycle_change_request c
       JOIN task t ON t.id = c.task_id
       JOIN app_user u ON u.id = c.applicant_id
      WHERE c.status = 'pending'
        AND c.created_at < $1
      ORDER BY c.id`,
    [cutoff],
  );
  if (requests.rows.length === 0) {
    return 0;
  }

  const bosses = await deps.db.query<{ id: number }>(
    `SELECT DISTINCT u.id
       FROM app_user u
       JOIN user_role ur ON ur.user_id = u.id
       JOIN role r ON r.id = ur.role_id
      WHERE r.code = 'boss' AND u.status = 'active'`,
  );

  let sent = 0;
  for (const request of requests.rows) {
    const recipients = new Set<number>();
    if (request.approver_id !== null) {
      recipients.add(request.approver_id);
    }
    for (const boss of bosses.rows) {
      recipients.add(boss.id);
    }
    for (const userId of recipients) {
      const created = await notifyOnce(deps.db, {
        userId,
        event: 'cycle.timeout',
        title: `周期变更待审批超时：${request.task_title}`,
        body: `${request.applicant_name} 于 ${request.created_at.toISOString().slice(0, 10)} 提交的周期变更已超过 2 个工作日未审批。`,
        link: `/cycle-change/${request.id}`,
        now,
      });
      if (created) {
        sent += 1;
      }
    }
  }
  return sent;
}
