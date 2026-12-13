import type { Queryable } from '../../../db/types';
import { subtractWorkdays, workdaysBetween } from './sales-workdays';

interface PendingConfirmRow {
  id: number;
  ticket_no: string;
  customer: string;
  submitter_id: number;
  updated_at: Date;
}

export interface SupportConfirmDeps {
  db: Queryable;
  now: Date;
  params: { supportConfirmWorkdays: number };
  notify: (
    userId: number,
    event: string,
    vars: Record<string, unknown>,
  ) => Promise<void>;
}

const PENDING_SQL = `
  SELECT id, ticket_no, customer, submitter_id, updated_at
    FROM support_ticket
   WHERE status = 'CLOSED'
     AND confirmed_at IS NULL
     AND updated_at < $1
   ORDER BY updated_at ASC, id ASC
`;

const NOTIFIED_SQL = `
  SELECT 1 FROM notification
   WHERE user_id = $1 AND event = $2 AND link = $3
   LIMIT 1
`;

export async function supportConfirmHandler(
  deps: SupportConfirmDeps,
): Promise<{ reminded: number }> {
  const cutoff = subtractWorkdays(deps.now, deps.params.supportConfirmWorkdays);
  const result = await deps.db.query<PendingConfirmRow>(PENDING_SQL, [cutoff]);

  let reminded = 0;
  for (const row of result.rows) {
    const overdueWorkdays = workdaysBetween(row.updated_at, deps.now);
    if (overdueWorkdays < deps.params.supportConfirmWorkdays) {
      continue;
    }
    const existing = await deps.db.query(NOTIFIED_SQL, [
      row.submitter_id,
      'support.confirm_overdue',
      row.ticket_no,
    ]);
    if (existing.rows.length > 0) {
      continue;
    }
    await deps.notify(row.submitter_id, 'support.confirm_overdue', {
      ticketNo: row.ticket_no,
      customer: row.customer,
      overdueWorkdays,
      link: row.ticket_no,
    });
    reminded += 1;
  }

  return { reminded };
}
