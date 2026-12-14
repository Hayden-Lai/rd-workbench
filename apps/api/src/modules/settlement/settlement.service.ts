import { Inject, Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PointsService } from '../points/points.service';
import {
  SettlementRepository,
  type BatchRow,
  type SettlementRow,
} from './settlement.repository';

export interface Actor {
  id: number;
}

@Injectable()
export class SettlementService {
  constructor(
    private readonly db: DbService,
    private readonly repository: SettlementRepository,
    private readonly pointsService: PointsService,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async generateDraft(
    actor: Actor,
    periodId: number,
  ): Promise<{ batch: BatchRow; rows: SettlementRow[] }> {
    const now = this.clock.now();
    const period = await this.requirePeriod(periodId);
    const latest = await this.repository.findLatestBatch(this.db, periodId);
    if (latest?.status === 'published') {
      throw new AppError('RULE_SETTLEMENT_PUBLISHED');
    }

    const rows = await this.buildRows(actor, periodId, period.month);
    const version = latest ? latest.version + 1 : 1;

    return this.db.tx(async (q) => {
      const batch = await this.repository.createBatch(
        q,
        periodId,
        'draft',
        version,
        now,
      );
      await this.repository.createRows(q, batch.id, rows, now);
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'settlement.draft',
          targetType: 'settlement_batch',
          targetId: String(batch.id),
          after: { periodId, userCount: rows.length, version },
        },
        q,
      );
      return { batch, rows: await this.repository.findRows(q, batch.id) };
    });
  }

  async checkBlockers(
    periodId: number,
  ): Promise<{ blocked: boolean; reason?: string; unacceptedCount?: number }> {
    await this.requirePeriod(periodId);
    const unacceptedCount = await this.repository.countUnacceptedSampled(
      this.db,
      periodId,
    );
    if (unacceptedCount > 0) {
      return { blocked: true, reason: 'RULE_PERIOD_LOCKED', unacceptedCount };
    }
    return { blocked: false };
  }

  async publish(actor: Actor, periodId: number): Promise<BatchRow> {
    const now = this.clock.now();
    const period = await this.requirePeriod(periodId);
    const latest = await this.repository.findLatestBatch(this.db, periodId);
    if (!latest) {
      throw new AppError('NOT_FOUND', '结算草稿不存在');
    }
    if (latest.status === 'published') {
      throw new AppError('RULE_SETTLEMENT_PUBLISHED');
    }
    const blockers = await this.checkBlockers(periodId);
    if (blockers.blocked) {
      throw new AppError('RULE_PERIOD_LOCKED', '仍有抽检任务未验收', {
        unacceptedCount: blockers.unacceptedCount,
      });
    }

    return this.db.tx(async (q) => {
      await this.repository.updateBatchStatus(
        q,
        latest.id,
        'published',
        actor.id,
        now,
        now,
      );
      await this.repository.updatePeriodStatus(q, periodId, 'locked', now);
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'settlement.publish',
          targetType: 'settlement_batch',
          targetId: String(latest.id),
          before: { status: 'draft' },
          after: { status: 'published', period: period.month },
        },
        q,
      );
      return (await this.repository.findLatestBatch(q, periodId)) ?? latest;
    });
  }

  async unlock(actor: Actor, periodId: number): Promise<BatchRow> {
    const now = this.clock.now();
    const period = await this.requirePeriod(periodId);
    const published = await this.repository.findLatestPublished(
      this.db,
      periodId,
    );
    if (!published) {
      throw new AppError('NOT_FOUND', '没有可解锁的已发布结算');
    }

    return this.db.tx(async (q) => {
      await this.repository.updateBatchStatus(
        q,
        published.id,
        'draft',
        null,
        null,
        now,
      );
      await this.repository.updatePeriodStatus(q, periodId, 'active', now);
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'settlement.unlock',
          targetType: 'settlement_batch',
          targetId: String(published.id),
          before: { status: 'published', version: published.version },
          after: { status: 'draft' },
          reason: `解锁 ${period.month} 结算`,
        },
        q,
      );
      return (await this.repository.findLatestBatch(q, periodId)) ?? published;
    });
  }

  async createNewVersion(
    actor: Actor,
    periodId: number,
  ): Promise<{ batch: BatchRow; rows: SettlementRow[] }> {
    const now = this.clock.now();
    const period = await this.requirePeriod(periodId);
    const latest = await this.repository.findLatestBatch(this.db, periodId);
    if (!latest) {
      throw new AppError('NOT_FOUND', '结算批次不存在');
    }
    if (latest.status !== 'published') {
      throw new AppError('RULE_SETTLEMENT_PUBLISHED', '当前没有已发布结算');
    }

    const rows = await this.buildRows(actor, periodId, period.month);
    const version = latest.version + 1;

    return this.db.tx(async (q) => {
      const batch = await this.repository.createBatch(
        q,
        periodId,
        'draft',
        version,
        now,
      );
      await this.repository.createRows(q, batch.id, rows, now);
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'settlement.new_version',
          targetType: 'settlement_batch',
          targetId: String(batch.id),
          before: { version: latest.version },
          after: { version, period: period.month },
        },
        q,
      );
      return { batch, rows: await this.repository.findRows(q, batch.id) };
    });
  }

  async getSettlement(
    periodId: number,
  ): Promise<{ batch: BatchRow; rows: SettlementRow[] }> {
    await this.requirePeriod(periodId);
    const batch = await this.repository.findLatestBatch(this.db, periodId);
    if (!batch) {
      throw new AppError('NOT_FOUND', '结算不存在');
    }
    return { batch, rows: await this.repository.findRows(this.db, batch.id) };
  }

  async getMyPublishedRow(
    userId: number,
    month: string,
  ): Promise<SettlementRow | null> {
    const period = await this.repository.findPeriodByMonth(this.db, month);
    if (!period) {
      return null;
    }
    return this.repository.findPublishedRowByUser(
      this.db,
      period.id,
      userId,
    );
  }

  async getPublishedRow(
    periodId: number,
    userId: number,
  ): Promise<SettlementRow> {
    const row = await this.repository.findPublishedRowByUser(
      this.db,
      periodId,
      userId,
    );
    if (!row) {
      throw new AppError('NOT_FOUND', '结算行不存在');
    }
    return row;
  }

  private async buildRows(
    actor: Actor,
    periodId: number,
    month: string,
  ): Promise<Omit<SettlementRow, 'id' | 'batch_id'>[]> {
    const users = await this.repository.listUsers(this.db);
    const ruleVersionNo = await this.repository.findRuleVersionNo(this.db, month);
    const rows: Omit<SettlementRow, 'id' | 'batch_id'>[] = [];

    for (const user of users) {
      let summary;
      try {
        summary = await this.pointsService.summary(actor, month, user.id);
      } catch {
        // 数据范围外的用户不进入当前操作者的结算草稿。
        continue;
      }
      rows.push({
        user_id: user.id,
        a_points: summary.aPoints,
        b_points: summary.bPoints,
        c_points: summary.cPoints,
        d_points: summary.dPoints,
        total_points: summary.totalPoints,
        a_rate: summary.aCompletionRate,
        a_share: summary.aShare,
        feedback: summary.feedback,
        kpi_raw: summary.kpi?.raw ?? 0,
        kpi_capped: summary.kpi?.capped ?? 0,
        kpi_score: summary.kpi?.score ?? 0,
        rule_version_no: ruleVersionNo,
        detail: {
          periodId,
          realtime: summary.realtime,
          kpi: summary.kpi,
        },
      });
    }

    return rows;
  }

  private async requirePeriod(periodId: number) {
    const period = await this.repository.findPeriod(this.db, periodId);
    if (!period) {
      throw new AppError('NOT_FOUND', '期间不存在');
    }
    return period;
  }
}
