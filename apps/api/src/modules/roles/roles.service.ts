import { Inject, Injectable } from '@nestjs/common';
import {
  DEFAULT_ROLE_PERMISSIONS,
  type RoleCode,
} from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import type { CreateRoleDto, UpdateRoleDto } from './roles.dto';
import type { RoleRow } from './roles.repository';
import { RolesRepository } from './roles.repository';

const BOSS_SAFEGUARD_PERMISSIONS = ['role.manage', 'config.admin'] as const;

@Injectable()
export class RolesService {
  constructor(
    private readonly db: DbService,
    private readonly rolesRepository: RolesRepository,
    private readonly auditService: AuditService,
    private readonly permissionService: PermissionService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async list(
    page: number,
    pageSize: number,
  ): Promise<{
    items: RoleRow[];
    page: number;
    pageSize: number;
    total: number;
  }> {
    const { items, total } = await this.rolesRepository.findAll(
      this.db,
      page,
      pageSize,
    );
    return { items, page, pageSize, total };
  }

  async get(id: number): Promise<RoleRow> {
    return this.getRoleDetail(this.db, id);
  }

  async create(dto: CreateRoleDto, actorId: number): Promise<RoleRow> {
    await this.assertCanManage(actorId);

    return this.db.tx(async (q) => {
      const existing = await this.rolesRepository.findByCode(q, dto.code);
      if (existing) {
        throw new AppError('CONFLICT_DUPLICATE');
      }

      await this.assertPermissionCodesExist(q, dto.permissions);

      const role = await this.rolesRepository.createRole(q, {
        code: dto.code,
        name: dto.name,
        description: dto.description,
        dataScope: dto.data_scope,
        isDefault: false,
        isImmutable: false,
        isActive: true,
        now: this.clock.now(),
      });

      await this.rolesRepository.setRolePermissions(q, role.id, dto.permissions);
      const after = await this.getRoleDetail(q, role.id);

      await this.auditService.write(
        {
          actorId,
          action: 'role.create',
          targetType: 'role',
          targetId: String(role.id),
          after,
        },
        q,
      );

      return after;
    });
  }

  async update(
    id: number,
    dto: UpdateRoleDto,
    actorId: number,
  ): Promise<RoleRow> {
    await this.assertCanManage(actorId);

    return this.db.tx(async (q) => {
      const before = await this.getRoleDetail(q, id);

      if (before.code === 'boss' || before.isImmutable) {
        throw new AppError('RULE_ROLE_IMMUTABLE');
      }

      await this.rolesRepository.updateRole(q, id, {
        name: dto.name ?? before.name,
        description: dto.description ?? before.description,
        dataScope: dto.data_scope ?? before.dataScope,
        now: this.clock.now(),
      });

      if (dto.permissions !== undefined) {
        await this.assertPermissionCodesExist(q, dto.permissions);
        await this.assertActiveBossSafeguard(q);
        await this.rolesRepository.setRolePermissions(q, id, dto.permissions);
      }

      const after = await this.getRoleDetail(q, id);

      await this.auditService.write(
        {
          actorId,
          action: 'role.update',
          targetType: 'role',
          targetId: String(id),
          before,
          after,
        },
        q,
      );

      return after;
    });
  }

  async restoreDefault(id: number, actorId: number): Promise<RoleRow> {
    await this.assertCanManage(actorId);

    return this.db.tx(async (q) => {
      const before = await this.getRoleDetail(q, id);

      if (before.code === 'boss' || before.isImmutable) {
        throw new AppError('RULE_ROLE_IMMUTABLE');
      }

      if (!before.isDefault) {
        throw new AppError('RULE_TASK_STATE_INVALID', '仅默认角色可恢复默认权限');
      }

      const defaultPermissions = this.defaultPermissionsForRole(before.code);
      if (!defaultPermissions) {
        throw new AppError('NOT_FOUND');
      }

      await this.rolesRepository.restoreDefaultPermissions(
        q,
        id,
        defaultPermissions,
      );

      const after = await this.getRoleDetail(q, id);

      await this.auditService.write(
        {
          actorId,
          action: 'role.restore_default',
          targetType: 'role',
          targetId: String(id),
          before,
          after,
        },
        q,
      );

      return after;
    });
  }

  async remove(id: number, actorId: number): Promise<RoleRow | null> {
    await this.assertCanManage(actorId);

    return this.db.tx(async (q) => {
      const before = await this.getRoleDetail(q, id);

      if (before.code === 'boss' || before.isImmutable || before.isDefault) {
        throw new AppError('RULE_ROLE_IMMUTABLE');
      }

      const { activeUserCount, anyUserRoleCount } =
        await this.rolesRepository.getUserCountByRole(q, id);

      if (activeUserCount > 0) {
        throw new AppError('CONFLICT_ROLE_IN_USE');
      }

      const historicalDataCount =
        await this.rolesRepository.getHistoricalDataCount(q, id);

      if (anyUserRoleCount > 0 || historicalDataCount > 0) {
        await this.rolesRepository.clearRoleUsers(q, id);

        const after = await this.rolesRepository.deactivateRole(
          q,
          id,
          this.clock.now(),
        );

        await this.auditService.write(
          {
            actorId,
            action: 'role.delete',
            targetType: 'role',
            targetId: String(id),
            before,
            after,
            reason: '角色存在历史数据或用户引用，执行停用',
          },
          q,
        );

        return after;
      }

      await this.rolesRepository.deleteRole(q, id);

      await this.auditService.write(
        {
          actorId,
          action: 'role.delete',
          targetType: 'role',
          targetId: String(id),
          before,
        },
        q,
      );

      return null;
    });
  }

  private async assertCanManage(actorId: number): Promise<void> {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    // 不可变 BOSS 的有效权限是通配符 '*'。
    if (
      !context.permissions.includes('*') &&
      !context.permissions.includes('role.manage')
    ) {
      throw new AppError('PERM_FORBIDDEN');
    }
  }

  private async getRoleDetail(q: Queryable, id: number): Promise<RoleRow> {
    const role = await this.rolesRepository.findById(q, id);
    if (!role) {
      throw new AppError('NOT_FOUND');
    }

    const permissions = await this.rolesRepository.getRolePermissions(q, id);
    return { ...role, permissions };
  }

  private async assertPermissionCodesExist(
    q: Queryable,
    permissionCodes: readonly string[],
  ): Promise<void> {
    if (permissionCodes.length === 0) {
      return;
    }

    const existing = await this.rolesRepository.getPermissionCodes(
      q,
      permissionCodes,
    );

    if (existing.length !== new Set(permissionCodes).size) {
      throw new AppError('VALIDATION_FAILED', '包含不存在的权限代码');
    }
  }

  private async assertActiveBossSafeguard(q: Queryable): Promise<void> {
    const permissions = await this.rolesRepository.getActiveBossPermissions(q);
    const missing = BOSS_SAFEGUARD_PERMISSIONS.filter(
      (permission) => !permissions.includes(permission),
    );

    if (missing.length > 0) {
      throw new AppError('RULE_LAST_BOSS');
    }
  }

  private defaultPermissionsForRole(
    code: string,
  ): readonly string[] | undefined {
    return DEFAULT_ROLE_PERMISSIONS[code as RoleCode];
  }
}
