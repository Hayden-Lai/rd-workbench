import { Inject, Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import type {
  AssignUserDto,
  CreateOrgUnitDto,
  UpdateOrgUnitDto,
} from './users.dto';
import { UsersRepository, type OrgUnitRow } from './users.repository';

@Injectable()
export class OrgService {
  constructor(
    private readonly db: DbService,
    private readonly usersRepository: UsersRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async list(): Promise<{ items: OrgUnitRow[] }> {
    const items = await this.usersRepository.listOrgUnits(this.db);
    return { items };
  }

  async create(dto: CreateOrgUnitDto, actorId: number): Promise<OrgUnitRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      if (dto.type === 'group') {
        if (!dto.parent_id) {
          throw new AppError('VALIDATION_FAILED', '组必须归属于一个团队');
        }
        const parent = await this.usersRepository.findOrgUnitById(q, dto.parent_id);
        if (!parent || parent.type !== 'team') {
          throw new AppError('VALIDATION_FAILED', '组的上级必须是团队');
        }
      } else if (dto.parent_id !== undefined) {
        throw new AppError('VALIDATION_FAILED', '团队不能指定上级组织');
      }

      if (dto.leader_user_id !== undefined) {
        await this.requireUser(q, dto.leader_user_id);
      }

      const id = await this.usersRepository.insertOrgUnit(q, {
        type: dto.type,
        name: dto.name,
        parentId: dto.parent_id ?? null,
        leaderUserId: dto.leader_user_id ?? null,
        now,
      });

      const created = await this.getOrThrow(q, id);

      await this.auditService.write(
        {
          actorId,
          action: 'org_unit.create',
          targetType: 'org_unit',
          targetId: String(id),
          after: created,
        },
        q,
      );

      return created;
    });
  }

  async update(
    id: number,
    dto: UpdateOrgUnitDto,
    actorId: number,
  ): Promise<OrgUnitRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const before = await this.getOrThrow(q, id);

      if (dto.leader_user_id !== undefined && dto.leader_user_id !== null) {
        await this.requireUser(q, dto.leader_user_id);
      }

      await this.usersRepository.updateOrgUnit(q, id, {
        name: dto.name ?? before.name,
        leaderUserId:
          dto.leader_user_id !== undefined ? dto.leader_user_id : before.leaderUserId,
        now,
      });

      const after = await this.getOrThrow(q, id);

      await this.auditService.write(
        {
          actorId,
          action: 'org_unit.update',
          targetType: 'org_unit',
          targetId: String(id),
          before,
          after,
        },
        q,
      );

      return after;
    });
  }

  async assignUser(
    orgUnitId: number,
    dto: AssignUserDto,
    actorId: number,
  ): Promise<void> {
    const now = this.clock.now();

    await this.db.tx(async (q) => {
      await this.getOrThrow(q, orgUnitId);
      await this.requireUser(q, dto.user_id);

      await this.usersRepository.assignUserToOrgUnit(q, dto.user_id, orgUnitId, now);

      await this.auditService.write(
        {
          actorId,
          action: 'org_unit.assign_user',
          targetType: 'org_unit',
          targetId: String(orgUnitId),
          after: { userId: dto.user_id },
        },
        q,
      );
    });
  }

  private async getOrThrow(q: Queryable, id: number): Promise<OrgUnitRow> {
    const orgUnit = await this.usersRepository.findOrgUnitRow(q, id);
    if (!orgUnit) {
      throw new AppError('NOT_FOUND', '组织单元不存在');
    }
    return orgUnit;
  }

  private async requireUser(q: Queryable, userId: number): Promise<void> {
    const user = await this.usersRepository.findById(q, userId);
    if (!user) {
      throw new AppError('VALIDATION_FAILED', '用户不存在');
    }
  }
}
