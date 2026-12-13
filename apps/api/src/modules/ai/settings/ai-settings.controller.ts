import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { z } from 'zod';

import { RequirePerm } from '../../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { AiSettingsService } from './ai-settings.service';

const ToggleRouteSchema = z.object({ enabled: z.boolean() });

@Controller('ai')
@RequirePerm('settings.ai')
export class AiSettingsController {
  constructor(private readonly service: AiSettingsService) {}

  @Get('models')
  listModels() {
    return this.service.listModels();
  }

  @Get('routes')
  listRoutes() {
    return this.service.listRoutes();
  }

  @Patch('routes/:feature')
  updateRoute(
    @Param('feature') feature: string,
    @Body(new ZodValidationPipe(ToggleRouteSchema)) body: { enabled: boolean },
  ) {
    return this.service.updateRoute(feature, body.enabled);
  }
}
