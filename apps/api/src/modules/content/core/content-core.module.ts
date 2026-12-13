import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { NotificationsModule } from '../../notifications/notifications.module';
import { RbacModule } from '../../rbac/rbac.module';
import { ContentCoreController } from './content-core.controller';
import { ContentCoreRepository } from './content-core.repository';
import { ContentCoreService } from './content-core.service';

@Module({
  imports: [DbModule, AuditModule, RbacModule, NotificationsModule],
  controllers: [ContentCoreController],
  providers: [
    ContentCoreService,
    ContentCoreRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [ContentCoreService],
})
export class ContentCoreModule {}
