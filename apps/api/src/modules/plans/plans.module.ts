import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { CalendarModule } from '../calendar/calendar.module';
import { PeriodModule } from '../period/period.module';
import { RbacModule } from '../rbac/rbac.module';
import { TasksCrudModule } from '../tasks/crud/tasks-crud.module';
import { PlansController } from './plans.controller';
import { PlansRepository } from './plans.repository';
import { PlansService } from './plans.service';

@Module({
  imports: [
    DbModule,
    RbacModule,
    AuditModule,
    CalendarModule,
    PeriodModule,
    TasksCrudModule,
  ],
  controllers: [PlansController],
  providers: [
    PlansService,
    PlansRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [PlansService],
})
export class PlansModule {}
