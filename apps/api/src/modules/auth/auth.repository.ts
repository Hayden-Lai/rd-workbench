import { Inject, Injectable } from '@nestjs/common';
import { DbService } from '../../db/db.service';
import type { AuthUserRow } from './auth.types';

const SELECT_USER_COLUMNS = `
  id,
  username,
  display_name,
  password_hash,
  status,
  token_version,
  failed_login_count,
  locked_until,
  must_change_password
`;

const FIND_BY_USERNAME_SQL = `
  SELECT ${SELECT_USER_COLUMNS}
    FROM app_user
   WHERE username = $1
   LIMIT 1
`;

const FIND_BY_ID_SQL = `
  SELECT ${SELECT_USER_COLUMNS}
    FROM app_user
   WHERE id = $1
   LIMIT 1
`;

const UPDATE_FAILED_LOGIN_SQL = `
  UPDATE app_user
     SET failed_login_count = $2,
         locked_until = $3
   WHERE id = $1
`;

const RESET_FAILED_LOGIN_SQL = `
  UPDATE app_user
     SET failed_login_count = 0,
         locked_until = NULL
   WHERE id = $1
`;

const UPDATE_PASSWORD_SQL = `
  UPDATE app_user
     SET password_hash = $2,
         token_version = token_version + 1,
         must_change_password = false,
         failed_login_count = 0,
         locked_until = NULL
   WHERE id = $1
`;

const BUMP_TOKEN_VERSION_SQL = `
  UPDATE app_user
     SET token_version = token_version + 1
   WHERE id = $1
`;

const FIND_ACTIVE_ROLE_CODES_SQL = `
  SELECT r.code
    FROM user_role ur
    JOIN role r ON r.id = ur.role_id
   WHERE ur.user_id = $1
     AND r.is_active = true
   ORDER BY r.code
`;

@Injectable()
export class AuthRepository {
  constructor(@Inject(DbService) private readonly db: DbService) {}

  async findByUsername(username: string): Promise<AuthUserRow | null> {
    const result = await this.db.query<AuthUserRow>(FIND_BY_USERNAME_SQL, [username]);
    return result.rows[0] ?? null;
  }

  async findById(id: number): Promise<AuthUserRow | null> {
    const result = await this.db.query<AuthUserRow>(FIND_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async updateFailedLogin(
    userId: number,
    count: number,
    lockedUntil: Date | null,
  ): Promise<void> {
    await this.db.query(UPDATE_FAILED_LOGIN_SQL, [userId, count, lockedUntil]);
  }

  async resetFailedLogin(userId: number): Promise<void> {
    await this.db.query(RESET_FAILED_LOGIN_SQL, [userId]);
  }

  async updatePassword(userId: number, hash: string): Promise<void> {
    await this.db.query(UPDATE_PASSWORD_SQL, [userId, hash]);
  }

  async bumpTokenVersion(userId: number): Promise<void> {
    await this.db.query(BUMP_TOKEN_VERSION_SQL, [userId]);
  }

  async findActiveRoleCodes(userId: number): Promise<string[]> {
    const result = await this.db.query<{ code: string }>(FIND_ACTIVE_ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }
}
