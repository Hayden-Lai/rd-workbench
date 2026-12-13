import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { CalendarModule } from '../calendar/calendar.module';
import { ParamsModule } from '../params/params.module';
import { PeriodController } from './period.controller';
import { PeriodService } from './period.service';

@Module({
  imports: [ParamsModule, CalendarModule],
  controllers: [PeriodController],
  providers: [PeriodService, { provide: Clock, useValue: clock }],
  exports: [PeriodService],
})
export class PeriodModule {}
