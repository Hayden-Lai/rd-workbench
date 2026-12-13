import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { OrgController } from './org.controller';
import { OrgService } from './org.service';
import { UsersController } from './users.controller';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [UsersController, OrgController],
  providers: [
    UsersService,
    OrgService,
    UsersRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [UsersService, OrgService],
})
export class UsersModule {}
