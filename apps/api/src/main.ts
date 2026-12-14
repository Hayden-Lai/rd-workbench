import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { loadConfig } from './config/env';
import { loadEnvFile } from './config/load-env-file';

export async function createApp(): Promise<NestFastifyApplication> {
  loadConfig(process.env);

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      genReqId: () => randomUUID(),
    }),
  );

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());

  const fastify = app.getHttpAdapter().getInstance();
  fastify.addHook('onRequest', async (request, reply) => {
    const requestId = request.id;
    if (requestId) {
      reply.header('X-Request-Id', requestId);
    }
  });

  await app.init();
  return app;
}

async function bootstrap(): Promise<void> {
  loadEnvFile();
  const app = await createApp();
  const config = loadConfig(process.env);
  await app.listen(config.PORT, '127.0.0.1');
}

if (require.main === module) {
  bootstrap().catch((error: unknown) => {
    console.error('应用启动失败', error);
    process.exit(1);
  });
}
