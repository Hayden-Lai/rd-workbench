import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { ProfileController } from './profile.controller';
import { ProfileRepository } from './profile.repository';
import { ProfileService } from './profile.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [ProfileController],
  providers: [
    ProfileService,
    ProfileRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [ProfileService],
})
export class ProfileModule {}
