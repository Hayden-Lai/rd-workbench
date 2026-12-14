import { Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import {
  WorkTypesRepository,
  type WorkTypeCreateInput,
  type WorkTypeListFilter,
  type WorkTypeRecord,
  type WorkTypeUpdateInput,
} from './work-types.repository';
import type {
  CreateWorkTypeDto,
  SetActiveDto,
  UpdateWorkTypeDto,
  WorkTypeListQuery,
} from './work-types.dto';

export interface Actor {
  id: number;
}

export interface WorkTypeListResult {
  items: WorkTypeRecord[];
  page: number;
  pageSize: number;
  total: number;
}

export interface WorkTypeOption {
  id: number;
  code: string;
  name: string;
  category: string;
  fixed_points: number;
  default_days: number;
  accept_mode: WorkTypeRecord['accept_mode'];
  dod_template: Array<{
    deliverable: string;
    criteria: string;
    evidence_req: string;
  }>;
}

export interface WorkTypeOptionsResult {
  items: WorkTypeOption[];
}

@Injectable()
export class WorkTypesService {
  constructor(
    private readonly workTypesRepository: WorkTypesRepository,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  async list(query: WorkTypeListQuery): Promise<WorkTypeListResult> {
    const filter: WorkTypeListFilter = {
      page: query.page,
      pageSize: query.pageSize,
    };
    if (query.category !== undefined) {
      filter.category = query.category;
    }
    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    const { items, total } = await this.workTypesRepository.list(this.db, filter);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async options(): Promise<WorkTypeOptionsResult> {
    const items = await this.workTypesRepository.listActiveOptions(this.db);
    return {
      items: items.map((item) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        category: item.category,
        fixed_points: item.fixed_points,
        default_days: item.default_days,
        accept_mode: item.accept_mode,
        dod_template: this.zipDodTemplate(
          item.deliverables,
          item.criteria,
          item.evidence_req,
        ),
      })),
    };
  }

  async getById(id: number): Promise<WorkTypeRecord> {
    const record = await this.workTypesRepository.findById(this.db, id);
    if (!record) {
      throw new AppError('NOT_FOUND', '工作类型不存在');
    }
    return record;
  }

  async create(dto: CreateWorkTypeDto, actor: Actor): Promise<WorkTypeRecord> {
    return this.db.tx(async (q) => {
      const existing = await this.workTypesRepository.findByCode(q, dto.code);
      if (existing) {
        throw new AppError('CONFLICT_DUPLICATE', '工作类型代码已存在');
      }

      const input: WorkTypeCreateInput = {
        code: dto.code,
        category: dto.category,
        name: dto.name,
        fixed_points: dto.fixed_points,
        default_days: dto.default_days,
        accept_mode: dto.accept_mode,
      };

      const created = await this.workTypesRepository.create(q, input);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'work_type.create',
          targetType: 'work_type',
          targetId: String(created.id),
          before: null,
          after: created,
          reason: dto.reason ?? null,
        },
        q,
      );

      return created;
    });
  }

  async update(id: number, dto: UpdateWorkTypeDto, actor: Actor): Promise<WorkTypeRecord> {
    return this.db.tx(async (q) => {
      const existing = await this.workTypesRepository.findById(q, id);
      if (!existing) {
        throw new AppError('NOT_FOUND', '工作类型不存在');
      }

      // R-CFG-01：系统/默认类型只能停用或启用，不允许编辑。
      if (existing.is_system) {
        throw new AppError('RULE_ROLE_IMMUTABLE', '系统类型不可修改，只能停用或启用');
      }

      if (dto.code !== undefined && dto.code !== existing.code) {
        const duplicate = await this.workTypesRepository.findByCode(q, dto.code);
        if (duplicate) {
          throw new AppError('CONFLICT_DUPLICATE', '工作类型代码已存在');
        }
      }

      const input: WorkTypeUpdateInput = {
        code: dto.code ?? existing.code,
        category: dto.category ?? existing.category,
        name: dto.name ?? existing.name,
        fixed_points: dto.fixed_points ?? existing.fixed_points,
        default_days: dto.default_days ?? existing.default_days,
        accept_mode: dto.accept_mode ?? existing.accept_mode,
      };

      const updated = await this.workTypesRepository.update(
        q,
        id,
        input,
        this.clock.now(),
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'work_type.update',
          targetType: 'work_type',
          targetId: String(updated.id),
          before: existing,
          after: updated,
          reason: dto.reason ?? null,
        },
        q,
      );

      return updated;
    });
  }

  async setActive(
    id: number,
    dto: SetActiveDto,
    actor: Actor,
  ): Promise<WorkTypeRecord> {
    return this.db.tx(async (q) => {
      const existing = await this.workTypesRepository.findById(q, id);
      if (!existing) {
        throw new AppError('NOT_FOUND', '工作类型不存在');
      }

      const updated = await this.workTypesRepository.setActive(
        q,
        id,
        dto.isActive,
        this.clock.now(),
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'work_type.set_active',
          targetType: 'work_type',
          targetId: String(updated.id),
          before: existing,
          after: updated,
          reason: null,
        },
        q,
      );

      return updated;
    });
  }

  async delete(id: number, actor: Actor): Promise<void> {
    await this.db.tx(async (q) => {
      const existing = await this.workTypesRepository.findById(q, id);
      if (!existing) {
        throw new AppError('NOT_FOUND', '工作类型不存在');
      }

      if (existing.is_system) {
        throw new AppError('RULE_ROLE_IMMUTABLE', '系统类型不可删除');
      }

      const refs = await this.workTypesRepository.countTaskRefs(q, id);
      if (refs > 0) {
        throw new AppError('RULE_TASK_STATE_INVALID', '该工作类型已被任务引用，不可删除');
      }

      await this.workTypesRepository.delete(q, id);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'work_type.delete',
          targetType: 'work_type',
          targetId: String(id),
          before: existing,
          after: null,
          reason: null,
        },
        q,
      );
    });
  }

  private zipDodTemplate(
    deliverables: string[],
    criteria: string[],
    evidenceReq: string[],
  ): Array<{
    deliverable: string;
    criteria: string;
    evidence_req: string;
  }> {
    const length = Math.min(deliverables.length, criteria.length, evidenceReq.length);
    const result: Array<{
      deliverable: string;
      criteria: string;
      evidence_req: string;
    }> = [];
    for (let index = 0; index < length; index += 1) {
      const deliverable = deliverables[index];
      const criterion = criteria[index];
      const evidence = evidenceReq[index];
      if (deliverable === undefined || criterion === undefined || evidence === undefined) {
        continue;
      }
      result.push({
        deliverable,
        criteria: criterion,
        evidence_req: evidence,
      });
    }
    return result;
  }
}
