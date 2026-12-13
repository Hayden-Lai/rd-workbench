import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { ProvidersController } from './providers.controller';
import { ProvidersRepository } from './providers.repository';
import {
  AI_PROVIDER_VALIDATE_BASE_URL,
  ProvidersService,
} from './providers.service';
import { validateBaseUrl } from './providers.ssrf';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [ProvidersController],
  providers: [
    ProvidersService,
    ProvidersRepository,
    { provide: Clock, useValue: clock },
    { provide: AI_PROVIDER_VALIDATE_BASE_URL, useValue: validateBaseUrl },
  ],
  exports: [ProvidersService],
})
export class ProvidersModule {}
