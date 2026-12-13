import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';

export interface ProfileRow {
  id: number;
  username: string;
  display_name: string;
  email: string | null;
  phone: string | null;
  primary_role_id: number | null;
  kpi_role_id: number | null;
  org_unit_id: number | null;
  wecom_userid: string | null;
  status: string;
  must_change_password: boolean;
  notification_prefs: unknown;
}

export interface NotificationPrefs {
  quietHoursEnabled: boolean;
  quietStart: string | null;
  quietEnd: string | null;
  channels: { inApp: boolean; wecom: boolean };
}

const PROFILE_COLUMNS = `
  id, username, display_name, email, phone, primary_role_id, kpi_role_id,
  org_unit_id, wecom_userid, status, must_change_password, notification_prefs
`;

const FIND_BY_ID_SQL = `
  SELECT ${PROFILE_COLUMNS} FROM app_user WHERE id = $1
`;

const FIND_PASSWORD_SQL = `
  SELECT password_hash, token_version FROM app_user WHERE id = $1
`;

const UPDATE_PROFILE_SQL = `
  UPDATE app_user
     SET display_name = COALESCE($2, display_name),
         email = COALESCE($3, email),
         phone = COALESCE($4, phone),
         updated_at = $5
   WHERE id = $1
   RETURNING ${PROFILE_COLUMNS}
`;

const UPDATE_PASSWORD_SQL = `
  UPDATE app_user
     SET password_hash = $2,
         token_version = $3,
         updated_at = $4
   WHERE id = $1
`;

const UPDATE_PREFS_SQL = `
  UPDATE app_user
     SET notification_prefs = $2::jsonb,
         updated_at = $3
   WHERE id = $1
   RETURNING notification_prefs
`;

const FIND_EMAIL_OWNER_SQL = `
  SELECT id FROM app_user WHERE lower(email) = lower($1) AND id <> $2 LIMIT 1
`;

@Injectable()
export class ProfileRepository {
  async findById(q: Queryable, userId: number): Promise<ProfileRow | null> {
    const result = await q.query<ProfileRow>(FIND_BY_ID_SQL, [userId]);
    return result.rows[0] ?? null;
  }

  async findPassword(
    q: Queryable,
    userId: number,
  ): Promise<{ password_hash: string; token_version: number } | null> {
    const result = await q.query<{
      password_hash: string;
      token_version: number;
    }>(FIND_PASSWORD_SQL, [userId]);
    return result.rows[0] ?? null;
  }

  async updateProfile(
    q: Queryable,
    userId: number,
    data: { displayName?: string; email?: string; phone?: string },
    now: Date,
  ): Promise<ProfileRow> {
    const result = await q.query<ProfileRow>(UPDATE_PROFILE_SQL, [
      userId,
      data.displayName ?? null,
      data.email ?? null,
      data.phone ?? null,
      now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('更新个人资料失败');
    }
    return row;
  }

  async updatePassword(
    q: Queryable,
    userId: number,
    passwordHash: string,
    tokenVersion: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PASSWORD_SQL, [
      userId,
      passwordHash,
      tokenVersion,
      now,
    ]);
  }

  async updateNotificationPrefs(
    q: Queryable,
    userId: number,
    prefs: NotificationPrefs,
    now: Date,
  ): Promise<NotificationPrefs> {
    const result = await q.query<{ notification_prefs: NotificationPrefs }>(
      UPDATE_PREFS_SQL,
      [userId, JSON.stringify(prefs), now],
    );
    return result.rows[0]?.notification_prefs ?? prefs;
  }

  async findEmailOwner(
    q: Queryable,
    email: string,
    excludeUserId: number,
  ): Promise<{ id: number } | null> {
    const result = await q.query<{ id: number }>(FIND_EMAIL_OWNER_SQL, [
      email,
      excludeUserId,
    ]);
    return result.rows[0] ?? null;
  }
}
