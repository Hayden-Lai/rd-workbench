import type { Queryable } from '../../db/types';

/** 以 Asia/Shanghai 的日期字符串（YYYY-MM-DD）表示。 */
export function shanghaiDate(value: Date): string {
  return new Date(value.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

/** 从 from 到 to 之间的工作日数（不含 from、含 to，仅跳周末）。 */
export function workdaysBetween(from: Date, to: Date): number {
  const start = new Date(`${shanghaiDate(from)}T00:00:00Z`);
  const end = new Date(`${shanghaiDate(to)}T00:00:00Z`);
  let count = 0;
  const cursor = new Date(start);
  while (cursor < end) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      count += 1;
    }
  }
  return count;
}

/** 向前推 N 个工作日（只跳周末）。 */
export function subtractWorkdays(date: string, days: number): string {
  const cursor = new Date(`${date}T00:00:00Z`);
  let remaining = days;
  while (remaining > 0) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      remaining -= 1;
    }
  }
  return cursor.toISOString().slice(0, 10);
}

/** 按 event + link 去重后写入站内通知。 */
export async function notifyOnce(
  q: Queryable,
  input: {
    userId: number;
    event: string;
    title: string;
    body: string;
    link: string;
    now: Date;
  },
): Promise<boolean> {
  const existing = await q.query(
    `SELECT 1 FROM notification
      WHERE user_id = $1 AND event = $2 AND link = $3
      LIMIT 1`,
    [input.userId, input.event, input.link],
  );
  if ((existing.rowCount ?? 0) > 0) {
    return false;
  }
  await q.query(
    `INSERT INTO notification (user_id, event, title, body, link, read_at, created_at)
     VALUES ($1, $2, $3, $4, $5, NULL, $6)`,
    [input.userId, input.event, input.title, input.body, input.link, input.now],
  );
  return true;
}
