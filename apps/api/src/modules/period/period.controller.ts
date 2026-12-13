import { Controller, Get, Param } from '@nestjs/common';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PeriodMonthParamSchema } from './period.dto';
import { PeriodService } from './period.service';
import type { PeriodCurrentResponse, PeriodTimeline } from './period.types';

@Controller('periods')
@RequirePerm('workbench.view')
export class PeriodController {
  constructor(private readonly periodService: PeriodService) {}

  @Get('current')
  getCurrent(): Promise<PeriodCurrentResponse> {
    return this.periodService.getCurrent();
  }

  @Get(':month/timeline')
  getTimeline(
    @Param('month', new ZodValidationPipe(PeriodMonthParamSchema)) month: string,
  ): Promise<PeriodTimeline> {
    return this.periodService.getTimeline(month);
  }
}
