import type { Queryable } from '../../../db/types';
import {
  subtractWorkdays,
  workdaysBetween,
} from './sales-workdays';

interface OverdueDemandRow {
  id: number;
  demand_no: string;
  title: string;
  reviewer_id: number;
  reviewer_name: string | null;
  updated_at: Date;
}

export interface ContentOverdueDeps {
  db: Queryable;
  now: Date;
  params: {
    contentEvalRemindWorkdays: number;
    contentEvalEscalateWorkdays: number;
  };
  notify: (
    userId: number,
    event: string,
    vars: Record<string, unknown>,
  ) => Promise<void>;
}

const OVERDUE_DEMANDS_SQL = `
  SELECT cd.id, cd.demand_no, cd.title, cd.reviewer_id,
         au.display_name AS reviewer_name, cd.updated_at
    FROM content_demand cd
    LEFT JOIN app_user au ON au.id = cd.reviewer_id
   WHERE cd.status IN ('POOLED', 'APPROVED')
     AND cd.reviewer_id IS NOT NULL
     AND cd.updated_at < $1
   ORDER BY cd.updated_at ASC, cd.id ASC
`;

const BOSS_SQL = `
  SELECT DISTINCT au.id
    FROM app_user au
    JOIN user_role ur ON ur.user_id = au.id
    JOIN role r ON r.id = ur.role_id
   WHERE r.code = 'boss' AND au.status = 'active'
   ORDER BY au.id
   LIMIT 1
`;

const NOTIFIED_SQL = `
  SELECT 1 FROM notification
   WHERE user_id = $1 AND event = $2 AND link = $3
   LIMIT 1
`;

async function alreadyNotified(
  db: Queryable,
  userId: number,
  event: string,
  link: string,
): Promise<boolean> {
  const result = await db.query(NOTIFIED_SQL, [userId, event, link]);
  return result.rows.length > 0;
}

async function findBossId(db: Queryable): Promise<number | null> {
  const result = await db.query<{ id: number }>(BOSS_SQL);
  return result.rows[0]?.id ?? null;
}

export async function contentOverdueHandler(
  deps: ContentOverdueDeps,
): Promise<{ reminded: number; escalated: number }> {
  const remindCutoff = subtractWorkdays(
    deps.now,
    deps.params.contentEvalRemindWorkdays,
  );
  const escalateCutoff = subtractWorkdays(
    deps.now,
    deps.params.contentEvalEscalateWorkdays,
  );
  const result = await deps.db.query<OverdueDemandRow>(OVERDUE_DEMANDS_SQL, [
    remindCutoff,
  ]);

  const bossId = await findBossId(deps.db);
  let reminded = 0;
  let escalated = 0;

  for (const row of result.rows) {
    const overdueWorkdays = workdaysBetween(row.updated_at, deps.now);
    if (overdueWorkdays < deps.params.contentEvalRemindWorkdays) {
      continue;
    }

    if (!(await alreadyNotified(deps.db, row.reviewer_id, 'content.eval_overdue', row.demand_no))) {
      await deps.notify(row.reviewer_id, 'content.eval_overdue', {
        demandNo: row.demand_no,
        title: row.title,
        overdueWorkdays,
        link: row.demand_no,
      });
      reminded += 1;
    }

    if (
      bossId !== null &&
      row.updated_at < escalateCutoff &&
      !(await alreadyNotified(deps.db, bossId, 'content.eval_escalated', row.demand_no))
    ) {
      await deps.notify(bossId, 'content.eval_escalated', {
        demandNo: row.demand_no,
        title: row.title,
        overdueWorkdays,
        reviewerName: row.reviewer_name ?? '',
        link: row.demand_no,
      });
      escalated += 1;
    }
  }

  return { reminded, escalated };
}
