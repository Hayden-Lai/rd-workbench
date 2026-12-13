import { Module, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import multipart from '@fastify/multipart';
import type { FastifyInstance } from 'fastify';

import { Clock, clock } from '../../common/clock/clock';
import { loadConfig } from '../../config/env';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { FilesController } from './files.controller';
import { FilesRepository } from './files.repository';
import { FilesService } from './files.service';

@Module({
  imports: [DbModule, RbacModule, AuditModule],
  controllers: [FilesController],
  providers: [
    FilesRepository,
    FilesService,
    { provide: Clock, useValue: clock },
    {
      provide: 'UPLOAD_DIR',
      useFactory: () => loadConfig(process.env).UPLOAD_DIR,
    },
  ],
  exports: [FilesService],
})
export class FilesModule implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  async onModuleInit(): Promise<void> {
    const instance = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
    if (!instance.hasPlugin('@fastify/multipart')) {
      await instance.register(multipart, {
        limits: { fileSize: 200 * 1024 * 1024 },
      });
    }
  }
}
