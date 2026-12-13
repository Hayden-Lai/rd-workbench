import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { PeriodModule } from '../period/period.module';
import { PointsModule } from '../points/points.module';
import { RbacModule } from '../rbac/rbac.module';
import { SettlementController } from './settlement.controller';
import { SettlementRepository } from './settlement.repository';
import { SettlementService } from './settlement.service';

@Module({
  imports: [DbModule, AuditModule, PointsModule, PeriodModule, RbacModule],
  controllers: [SettlementController],
  providers: [
    SettlementService,
    SettlementRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [SettlementService],
})
export class SettlementModule {}
