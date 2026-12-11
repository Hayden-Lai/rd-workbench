import { Inject, Module, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { FastifyInstance } from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyJwt from '@fastify/jwt';

import { loadConfig } from '../../config/env';
import { Clock, clock } from '../../common/clock/clock';
import { AuthGuard } from '../../common/guards/auth.guard';
import { AuthController, AuthHttpExceptionFilter } from './auth.controller';
import { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthRepository,
    {
      provide: Clock,
      useValue: clock,
    },
    AuthGuard,
    AuthHttpExceptionFilter,
  ],
  exports: [AuthService, AuthGuard],
})
export class AuthModule implements OnModuleInit {
  constructor(@Inject(HttpAdapterHost) private readonly adapterHost: HttpAdapterHost) {}

  async onModuleInit(): Promise<void> {
    const fastify = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
    const config = loadConfig(process.env);

    await fastify.register(fastifyCookie);
    await fastify.register(fastifyJwt, {
      secret: config.JWT_SECRET,
      cookie: {
        cookieName: 'rdw_session',
        signed: false,
      },
    });
  }
}
