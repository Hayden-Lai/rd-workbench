import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { SuggestionsModule } from '../../suggestions/suggestions.module';
import { ProvidersModule } from '../providers/providers.module';
import {
  AI_RUNTIME_TIMEOUT_MS,
  AiRuntimeService,
} from './ai-runtime.service';

@Module({
  imports: [DbModule, AuditModule, ProvidersModule, SuggestionsModule],
  providers: [
    AiRuntimeService,
    { provide: Clock, useValue: clock },
    { provide: AI_RUNTIME_TIMEOUT_MS, useValue: 10000 },
  ],
  exports: [AiRuntimeService],
})
export class AiRuntimeModule {}
