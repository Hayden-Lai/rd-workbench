import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { PeriodModule } from '../period/period.module';
import { RbacModule } from '../rbac/rbac.module';
import { TasksCrudModule } from '../tasks/crud/tasks-crud.module';
import { AcceptanceController } from './acceptance.controller';
import { AcceptanceRepository } from './acceptance.repository';
import { AcceptanceService } from './acceptance.service';

@Module({
  imports: [DbModule, RbacModule, AuditModule, PeriodModule, TasksCrudModule],
  controllers: [AcceptanceController],
  providers: [
    AcceptanceService,
    AcceptanceRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [AcceptanceService],
})
export class AcceptanceModule {}
