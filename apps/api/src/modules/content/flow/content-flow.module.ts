import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { RbacModule } from '../../rbac/rbac.module';
import { ContentFlowController } from './content-flow.controller';
import { ContentFlowRepository } from './content-flow.repository';
import { ContentFlowService } from './content-flow.service';

@Module({
  imports: [DbModule, AuditModule, RbacModule],
  controllers: [ContentFlowController],
  providers: [
    ContentFlowService,
    ContentFlowRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [ContentFlowService],
})
export class ContentFlowModule {}
