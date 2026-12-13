import { Module, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import multipart from '@fastify/multipart';
import type { FastifyInstance } from 'fastify';

import { AuditModule } from '../audit/audit.module';
import { DbModule } from '../../db/db.module';
import { Clock, clock } from '../../common/clock';
import { CalendarController } from './calendar.controller';
import { CalendarRepository } from './calendar.repository';
import { CalendarService } from './calendar.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [CalendarController],
  providers: [
    CalendarService,
    CalendarRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [CalendarService],
})
export class CalendarModule implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  async onModuleInit(): Promise<void> {
    const instance = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
    if (!instance.hasContentTypeParser('multipart/form-data')) {
      await instance.register(multipart, {
        limits: {
          fileSize: 5 * 1024 * 1024,
          files: 1,
        },
      });
    }
  }
}
