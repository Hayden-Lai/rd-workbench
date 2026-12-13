import { Inject, Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { hashPassword, validatePasswordStrength } from '../auth/password';
import type {
  CreateUserDto,
  DisableUserDto,
  UpdateUserDto,
  UserListQuery,
} from './users.dto';
import {
  UsersRepository,
  type UserDetailRow,
  type UserRow,
} from './users.repository';

const TEMP_PASSWORD_UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const TEMP_PASSWORD_LOWER = 'abcdefghijkmnpqrstuvwxyz';
const TEMP_PASSWORD_DIGITS = '23456789';
const TEMP_PASSWORD_SYMBOLS = '!@#$%';

/** 生成至少 12 位、含大小写字母与数字的一次性密码。 */
function generateTemporaryPassword(length = 14): string {
  const all =
    TEMP_PASSWORD_UPPER + TEMP_PASSWORD_LOWER + TEMP_PASSWORD_DIGITS + TEMP_PASSWORD_SYMBOLS;
  const chars = [
    TEMP_PASSWORD_UPPER[randomInt(TEMP_PASSWORD_UPPER.length)]!,
    TEMP_PASSWORD_LOWER[randomInt(TEMP_PASSWORD_LOWER.length)]!,
    TEMP_PASSWORD_DIGITS[randomInt(TEMP_PASSWORD_DIGITS.length)]!,
    TEMP_PASSWORD_SYMBOLS[randomInt(TEMP_PASSWORD_SYMBOLS.length)]!,
  ];
  while (chars.length < length) {
    chars.push(all[randomInt(all.length)]!);
  }
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}

@Injectable()
export class UsersService {
  constructor(
    private readonly db: DbService,
    private readonly usersRepository: UsersRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async list(
    query: UserListQuery,
  ): Promise<{ items: UserRow[]; page: number; pageSize: number; total: number }> {
    const { items, total } = await this.usersRepository.list(this.db, query);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async get(id: number): Promise<UserDetailRow> {
    return this.getOrThrow(this.db, id);
  }

  async create(dto: CreateUserDto, actorId: number): Promise<UserDetailRow> {
    if (!validatePasswordStrength(dto.password)) {
      throw new AppError('VALIDATION_FAILED', '密码至少 8 位且包含字母和数字');
    }

    const now = this.clock.now();
    const passwordHash = await hashPassword(dto.password);

    return this.db.tx(async (q) => {
      const existing = await this.usersRepository.findByUsername(q, dto.username);
      if (existing) {
        throw new AppError('CONFLICT_DUPLICATE', '用户名已存在');
      }

      const primaryRole = await this.requireRole(q, dto.primary_role_id);
      if (dto.kpi_role_id) {
        await this.requireKpiRole(q, dto.kpi_role_id);
      }
      if (dto.org_unit_id) {
        await this.requireOrgUnit(q, dto.org_unit_id);
      }

      const additionalRoleIds = await this.requireRoles(
        q,
        dto.additional_role_ids ?? [],
      );

      const userId = await this.usersRepository.insertUser(q, {
        username: dto.username,
        displayName: dto.display_name,
        email: dto.email ?? null,
        phone: dto.phone ?? null,
        passwordHash,
        primaryRoleId: primaryRole.id,
        kpiRoleId: dto.kpi_role_id ?? null,
        orgUnitId: dto.org_unit_id ?? null,
        wecomUserid: dto.wecom_userid ?? null,
        now,
      });

      await this.usersRepository.replaceUserRoles(
        q,
        userId,
        [
          { roleId: primaryRole.id, isPrimary: true },
          ...additionalRoleIds
            .filter((roleId) => roleId !== primaryRole.id)
            .map((roleId) => ({ roleId, isPrimary: false })),
        ],
        now,
      );

      const after = await this.getOrThrow(q, userId);

      await this.auditService.write(
        {
          actorId,
          action: 'user.create',
          targetType: 'app_user',
          targetId: String(userId),
          after: this.safeSnapshot(after),
        },
        q,
      );

      return after;
    });
  }

  async update(
    id: number,
    dto: UpdateUserDto,
    actorId: number,
  ): Promise<UserDetailRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const before = await this.getOrThrow(q, id);

      if (dto.status === 'disabled' && before.status === 'active') {
        await this.assertCanDisable(q, id, actorId);
      }

      const primaryRole =
        dto.primary_role_id !== undefined
          ? await this.requireRole(q, dto.primary_role_id)
          : await this.requireRole(q, before.primaryRoleId ?? 0);

      if (dto.kpi_role_id !== undefined && dto.kpi_role_id !== null) {
        await this.requireKpiRole(q, dto.kpi_role_id);
      }
      if (dto.org_unit_id !== undefined && dto.org_unit_id !== null) {
        await this.requireOrgUnit(q, dto.org_unit_id);
      }

      await this.usersRepository.updateUser(q, id, {
        displayName: dto.display_name ?? before.displayName,
        email: dto.email !== undefined ? dto.email : before.email,
        phone: dto.phone !== undefined ? dto.phone : before.phone,
        primaryRoleId: primaryRole.id,
        kpiRoleId:
          dto.kpi_role_id !== undefined ? dto.kpi_role_id : before.kpiRoleId,
        orgUnitId:
          dto.org_unit_id !== undefined ? dto.org_unit_id : before.orgUnitId,
        wecomUserid:
          dto.wecom_userid !== undefined ? dto.wecom_userid : before.wecomUserid,
        status: dto.status ?? before.status,
        now,
      });

      // 通过 PATCH 停用时也要让现有会话失效（与 disable 接口一致）。
      if (dto.status === 'disabled' && before.status === 'active') {
        await this.usersRepository.disableUser(q, id, now);
      }

      const additionalRoleIds =
        dto.additional_role_ids !== undefined
          ? await this.requireRoles(q, dto.additional_role_ids)
          : before.roles
              .filter((role) => !role.isPrimary)
              .map((role) => role.id);

      await this.usersRepository.replaceUserRoles(
        q,
        id,
        [
          { roleId: primaryRole.id, isPrimary: true },
          ...additionalRoleIds
            .filter((roleId) => roleId !== primaryRole.id)
            .map((roleId) => ({ roleId, isPrimary: false })),
        ],
        now,
      );

      const after = await this.getOrThrow(q, id);

      await this.auditService.write(
        {
          actorId,
          action: 'user.update',
          targetType: 'app_user',
          targetId: String(id),
          before: this.safeSnapshot(before),
          after: this.safeSnapshot(after),
        },
        q,
      );

      return after;
    });
  }

  async disable(
    id: number,
    dto: DisableUserDto,
    actorId: number,
  ): Promise<UserDetailRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const before = await this.getOrThrow(q, id);
      if (before.status === 'disabled') {
        return before;
      }

      await this.assertCanDisable(q, id, actorId);
      await this.usersRepository.disableUser(q, id, now);

      const after = await this.getOrThrow(q, id);

      await this.auditService.write(
        {
          actorId,
          action: 'user.disable',
          targetType: 'app_user',
          targetId: String(id),
          before: this.safeSnapshot(before),
          after: this.safeSnapshot(after),
          reason: dto.reason,
        },
        q,
      );

      return after;
    });
  }

  async resetPassword(
    id: number,
    actorId: number,
  ): Promise<{ temporary_password: string }> {
    const now = this.clock.now();
    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await hashPassword(temporaryPassword);

    return this.db.tx(async (q) => {
      const before = await this.getOrThrow(q, id);

      await this.usersRepository.resetPassword(q, id, passwordHash, now);

      await this.auditService.write(
        {
          actorId,
          action: 'user.reset_password',
          targetType: 'app_user',
          targetId: String(id),
          before: this.safeSnapshot(before),
          after: { mustChangePassword: true, tokenVersionInvalidated: true },
        },
        q,
      );

      return { temporary_password: temporaryPassword };
    });
  }

  private async getOrThrow(q: Queryable, id: number): Promise<UserDetailRow> {
    const user = await this.usersRepository.findById(q, id);
    if (!user) {
      throw new AppError('NOT_FOUND', '用户不存在');
    }
    return user;
  }

  private async requireRole(
    q: Queryable,
    id: number,
  ): Promise<{ id: number; code: string; name: string }> {
    const role = await this.usersRepository.findRoleById(q, id);
    if (!role) {
      throw new AppError('VALIDATION_FAILED', '角色不存在或已停用');
    }
    return role;
  }

  private async requireKpiRole(q: Queryable, id: number): Promise<void> {
    const kpiRole = await this.usersRepository.findKpiRoleById(q, id);
    if (!kpiRole) {
      throw new AppError('VALIDATION_FAILED', 'KPI 角色不存在或已停用');
    }
  }

  private async requireOrgUnit(q: Queryable, id: number): Promise<void> {
    const orgUnit = await this.usersRepository.findOrgUnitById(q, id);
    if (!orgUnit) {
      throw new AppError('VALIDATION_FAILED', '组织单元不存在');
    }
  }

  private async requireRoles(
    q: Queryable,
    roleIds: number[],
  ): Promise<number[]> {
    const unique = [...new Set(roleIds)];
    for (const roleId of unique) {
      await this.requireRole(q, roleId);
    }
    return unique;
  }

  private async assertCanDisable(
    q: Queryable,
    targetId: number,
    actorId: number,
  ): Promise<void> {
    if (targetId === actorId) {
      throw new AppError('RULE_LAST_BOSS', '不能停用自己');
    }

    const target = await this.usersRepository.findById(q, targetId);
    if (!target) {
      throw new AppError('NOT_FOUND', '用户不存在');
    }

    const isBoss =
      target.primaryRoleCode === 'boss' ||
      target.roles.some((role) => role.code === 'boss');
    if (!isBoss) {
      return;
    }

    const activeBossCount = await this.usersRepository.countActiveBossUsers(q);
    if (activeBossCount <= 1) {
      throw new AppError('RULE_LAST_BOSS', '不能停用最后一个 BOSS');
    }
  }

  private safeSnapshot(user: UserDetailRow): Record<string, unknown> {
    return {
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      phone: user.phone,
      status: user.status,
      primaryRoleId: user.primaryRoleId,
      kpiRoleId: user.kpiRoleId,
      orgUnitId: user.orgUnitId,
      wecomUserid: user.wecomUserid,
      roles: user.roles.map((role) => role.code),
    };
  }
}
