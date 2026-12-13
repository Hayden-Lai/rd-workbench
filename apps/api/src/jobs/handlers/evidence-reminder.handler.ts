import { notifyOnce, workdaysBetween, shanghaiDate } from './notify';
import type { JobDeps } from './types';

interface ReminderTaskRow {
  id: number;
  title: string;
  owner_id: number;
  deadline: string;
  period_month: string;
}

/** 证据截止前 3 个工作日与 1 个工作日提醒负责人，同一任务同一档只提醒一次。 */
export async function evidenceReminderHandler(
  now: Date,
  deps: JobDeps,
): Promise<number> {
  const result = await deps.db.query<ReminderTaskRow>(
    `SELECT t.id, t.title, t.owner_id,
            COALESCE(p.timeline->>'evidence_due', p.timeline->>'evidence_deadline') AS deadline,
            p.month AS period_month
       FROM task t
       JOIN period p ON p.id = t.period_id
      WHERE t.status = 'active'
        AND COALESCE(p.timeline->>'evidence_due', p.timeline->>'evidence_deadline') IS NOT NULL`,
  );

  let sent = 0;
  for (const task of result.rows) {
    const deadline = new Date(task.deadline);
    if (Number.isNaN(deadline.getTime())) {
      continue;
    }
    const remaining = workdaysBetween(now, deadline);
    if (remaining !== 1 && remaining !== 3) {
      continue;
    }
    const created = await notifyOnce(deps.db, {
      userId: task.owner_id,
      event: 'evidence.reminder',
      title: `证据提交提醒：${task.title}`,
      body: `任务「${task.title}」证据截止 ${task.deadline.slice(0, 10)}（${shanghaiDate(deadline)}），剩余 ${remaining} 个工作日。`,
      link: `/tasks/${task.id}?reminder=${remaining}`,
      now,
    });
    if (created) {
      sent += 1;
    }
  }
  return sent;
}
