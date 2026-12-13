import { Inject, Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from '../auth/password';
import type {
  ChangePasswordDto,
  NotificationPrefsDto,
  UpdateProfileDto,
} from './profile.dto';
import {
  ProfileRepository,
  type NotificationPrefs,
  type ProfileRow,
} from './profile.repository';

export interface ProfileView {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  primaryRoleId: number | null;
  kpiRoleId: number | null;
  orgUnitId: number | null;
  wecomUserid: string | null;
  status: string;
  mustChangePassword: boolean;
  notificationPrefs: NotificationPrefs;
}

const DEFAULT_PREFS: NotificationPrefs = {
  quietHoursEnabled: false,
  quietStart: null,
  quietEnd: null,
  channels: { inApp: true, wecom: false },
};

@Injectable()
export class ProfileService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProfileRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async getProfile(userId: number): Promise<ProfileView> {
    const row = await this.requireProfile(userId);
    return this.toView(row);
  }

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<ProfileView> {
    const before = await this.requireProfile(userId);
    if (dto.email) {
      const owner = await this.repository.findEmailOwner(
        this.db,
        dto.email,
        userId,
      );
      if (owner) {
        throw new AppError('CONFLICT_DUPLICATE', '邮箱已被其他用户使用');
      }
    }

    const now = this.clock.now();
    return this.db.tx(async (q) => {
      const row = await this.repository.updateProfile(q, userId, dto, now);
      await this.auditService.write(
        {
          actorId: userId,
          action: 'profile.update',
          targetType: 'app_user',
          targetId: String(userId),
          before: {
            displayName: before.display_name,
            email: before.email,
            phone: before.phone,
          },
          after: {
            displayName: row.display_name,
            email: row.email,
            phone: row.phone,
          },
        },
        q,
      );
      return this.toView(row);
    });
  }

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<void> {
    const account = await this.repository.findPassword(this.db, userId);
    if (!account) {
      throw new AppError('NOT_FOUND', '用户不存在');
    }
    if (!(await verifyPassword(account.password_hash, dto.oldPassword))) {
      throw new AppError('AUTH_INVALID_CREDENTIALS', '旧密码错误', undefined, 422);
    }
    if (!validatePasswordStrength(dto.newPassword)) {
      throw new AppError('AUTH_PASSWORD_WEAK', undefined, undefined, 422);
    }

    const passwordHash = await hashPassword(dto.newPassword);
    const now = this.clock.now();

    await this.db.tx(async (q) => {
      await this.repository.updatePassword(
        q,
        userId,
        passwordHash,
        account.token_version + 1,
        now,
      );
      await this.auditService.write(
        {
          actorId: userId,
          action: 'profile.password_change',
          targetType: 'app_user',
          targetId: String(userId),
          before: { tokenVersion: account.token_version },
          after: { tokenVersion: account.token_version + 1 },
          reason: '用户自助修改密码',
        },
        q,
      );
    });
  }

  async updateNotificationPrefs(
    userId: number,
    dto: NotificationPrefsDto,
  ): Promise<NotificationPrefs> {
    const before = await this.requireProfile(userId);
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const saved = await this.repository.updateNotificationPrefs(
        q,
        userId,
        dto,
        now,
      );
      await this.auditService.write(
        {
          actorId: userId,
          action: 'profile.notification_prefs_update',
          targetType: 'app_user',
          targetId: String(userId),
          before: this.normalizePrefs(before.notification_prefs),
          after: saved,
        },
        q,
      );
      return saved;
    });
  }

  private async requireProfile(userId: number): Promise<ProfileRow> {
    const row = await this.repository.findById(this.db, userId);
    if (!row) {
      throw new AppError('NOT_FOUND', '用户不存在');
    }
    return row;
  }

  private toView(row: ProfileRow): ProfileView {
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      email: row.email,
      phone: row.phone,
      primaryRoleId: row.primary_role_id,
      kpiRoleId: row.kpi_role_id,
      orgUnitId: row.org_unit_id,
      wecomUserid: row.wecom_userid,
      status: row.status,
      mustChangePassword: row.must_change_password,
      notificationPrefs: this.normalizePrefs(row.notification_prefs),
    };
  }

  private normalizePrefs(raw: unknown): NotificationPrefs {
    if (typeof raw !== 'object' || raw === null) {
      return { ...DEFAULT_PREFS, channels: { ...DEFAULT_PREFS.channels } };
    }
    const value = raw as Record<string, unknown>;
    const channels =
      typeof value.channels === 'object' && value.channels !== null
        ? (value.channels as Record<string, unknown>)
        : {};
    return {
      quietHoursEnabled: value.quietHoursEnabled === true,
      quietStart:
        typeof value.quietStart === 'string' ? value.quietStart : null,
      quietEnd: typeof value.quietEnd === 'string' ? value.quietEnd : null,
      channels: {
        inApp: channels.inApp !== false,
        wecom: channels.wecom === true,
      },
    };
  }
}
