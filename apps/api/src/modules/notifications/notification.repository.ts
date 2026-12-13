import { z } from 'zod';
import type { Queryable } from '../../db/types';

const INSERT_SQL = `
  INSERT INTO notification (user_id, event, title, body, link, created_at, updated_at)
  VALUES ($1, $2, $3, $4, $5, $6, $6)
  RETURNING id, user_id, event, title, body, link, read_at, created_at
`;

const LIST_SQL = `
  SELECT id, user_id, event, title, body, link, read_at, created_at
    FROM notification
   WHERE user_id = $1
   ORDER BY created_at DESC, id DESC
   LIMIT $2 OFFSET $3
`;

const COUNT_SQL = `
  SELECT count(*)::int AS total
    FROM notification
   WHERE user_id = $1
`;

const MARK_READ_SQL = `
  UPDATE notification
     SET read_at = $3,
         updated_at = $3
   WHERE id = $1
     AND user_id = $2
`;

const MARK_ALL_READ_SQL = `
  UPDATE notification
     SET read_at = $2,
         updated_at = $2
   WHERE user_id = $1
     AND read_at IS NULL
`;

const COUNT_UNREAD_SQL = `
  SELECT count(*)::int AS count
    FROM notification
   WHERE user_id = $1
     AND read_at IS NULL
`;

const FIND_RECENT_BY_EVENT_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM notification
     WHERE user_id = $1
       AND event = $2
       AND created_at >= $3::timestamptz - interval '24 hours'
  ) AS exists
`;

const FIND_TEMPLATE_SQL = `
  SELECT event, title_tpl, body_tpl, channel, enabled
    FROM notification_template
   WHERE event = $1
`;

const FIND_QUIET_HOURS_SQL = `
  SELECT notify_quiet_hours AS quiet_hours
    FROM app_user
   WHERE id = $1
`;

export interface NotificationRecord {
  id: number;
  userId: number;
  event: string;
  title: string;
  body: string;
  link: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface NotificationInsertInput {
  userId: number;
  event: string;
  title: string;
  body: string;
  link: string | null;
  now: Date;
}

export interface NotificationTemplateRecord {
  event: string;
  titleTpl: string;
  bodyTpl: string;
  channel: string;
  enabled: boolean;
}

export interface QuietHours {
  start: string;
  end: string;
}

interface NotificationRow {
  id: number;
  user_id: number;
  event: string;
  title: string;
  body: string;
  link: string | null;
  read_at: Date | null;
  created_at: Date;
}

interface NotificationTemplateRow {
  event: string;
  title_tpl: string;
  body_tpl: string;
  channel: string;
  enabled: boolean;
}

interface QuietHoursRow {
  quiet_hours: unknown;
}

const QuietHoursSchema = z.object({
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});

export class NotificationRepository {
  async insert(q: Queryable, input: NotificationInsertInput): Promise<NotificationRecord> {
    const result = await q.query<NotificationRow>(INSERT_SQL, [
      input.userId,
      input.event,
      input.title,
      input.body,
      input.link,
      input.now,
    ]);

    const row = result.rows[0];
    if (!row) {
      throw new Error('插入通知失败');
    }

    return this.mapNotification(row);
  }

  async listByUser(
    q: Queryable,
    userId: number,
    page: number,
    pageSize: number,
  ): Promise<{
    items: NotificationRecord[];
    page: number;
    pageSize: number;
    total: number;
  }> {
    const offset = (page - 1) * pageSize;
    const [listResult, countResult] = await Promise.all([
      q.query<NotificationRow>(LIST_SQL, [userId, pageSize, offset]),
      q.query<{ total: number }>(COUNT_SQL, [userId]),
    ]);

    return {
      items: listResult.rows.map((row) => this.mapNotification(row)),
      page,
      pageSize,
      total: countResult.rows[0]?.total ?? 0,
    };
  }

  async markRead(q: Queryable, userId: number, id: number, now: Date): Promise<number> {
    const result = await q.query(MARK_READ_SQL, [id, userId, now]);
    return result.rowCount ?? 0;
  }

  async markAllRead(q: Queryable, userId: number, now: Date): Promise<number> {
    const result = await q.query(MARK_ALL_READ_SQL, [userId, now]);
    return result.rowCount ?? 0;
  }

  async countUnread(q: Queryable, userId: number): Promise<number> {
    const result = await q.query<{ count: number }>(COUNT_UNREAD_SQL, [userId]);
    return result.rows[0]?.count ?? 0;
  }

  async findRecentByEvent(
    q: Queryable,
    userId: number,
    event: string,
    since: Date,
  ): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(FIND_RECENT_BY_EVENT_SQL, [
      userId,
      event,
      since,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async findTemplate(
    q: Queryable,
    event: string,
  ): Promise<NotificationTemplateRecord | null> {
    const result = await q.query<NotificationTemplateRow>(FIND_TEMPLATE_SQL, [event]);
    const row = result.rows[0];
    if (!row) {
      return null;
    }

    return {
      event: row.event,
      titleTpl: row.title_tpl,
      bodyTpl: row.body_tpl,
      channel: row.channel,
      enabled: row.enabled,
    };
  }

  async findQuietHours(q: Queryable, userId: number): Promise<QuietHours | null> {
    const result = await q.query<QuietHoursRow>(FIND_QUIET_HOURS_SQL, [userId]);
    const raw = result.rows[0]?.quiet_hours;
    if (typeof raw !== 'object' || raw === null) {
      return null;
    }

    const parsed = QuietHoursSchema.safeParse(raw);
    if (!parsed.success) {
      return null;
    }

    return parsed.data;
  }

  private mapNotification(row: NotificationRow): NotificationRecord {
    return {
      id: row.id,
      userId: row.user_id,
      event: row.event,
      title: row.title,
      body: row.body,
      link: row.link,
      readAt: row.read_at,
      createdAt: row.created_at,
    };
  }
}
