import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { CalendarModule } from '../calendar/calendar.module';
import { ParamsModule } from '../params/params.module';
import { PeriodController } from './period.controller';
import { PeriodRepository } from './period.repository';
import { PeriodService } from './period.service';

@Module({
  imports: [DbModule, AuditModule, ParamsModule, CalendarModule],
  controllers: [PeriodController],
  providers: [
    PeriodService,
    PeriodRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [PeriodService],
})
export class PeriodModule {}
