import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { PeriodModule } from '../period/period.module';
import { RbacModule } from '../rbac/rbac.module';
import { TasksCrudModule } from '../tasks/crud/tasks-crud.module';
import { EvidenceController } from './evidence.controller';
import { EvidenceRepository } from './evidence.repository';
import { EvidenceService } from './evidence.service';

@Module({
  imports: [DbModule, AuditModule, PeriodModule, RbacModule, TasksCrudModule],
  controllers: [EvidenceController],
  providers: [
    EvidenceService,
    EvidenceRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [EvidenceService],
})
export class EvidenceModule {}
