import { Body, Controller, Module, Post } from '@nestjs/common';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { ZodValidationPipe } from '../src/common/pipes/zod-validation.pipe';

const echoSchema = z.object({
  name: z.string().min(2),
});

@Controller('echo')
class EchoController {
  @Post()
  create(@Body(new ZodValidationPipe(echoSchema)) body: unknown): unknown {
    return body;
  }
}

@Module({ controllers: [EchoController] })
class ValidationTestModule {}

describe('validation', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ValidationTestModule],
    }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter({ genReqId: () => 'test-request-id' }),
    );
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('非法 body 返回 400 VALIDATION_FAILED，details 包含字段路径', async () => {
    const res = await app.getHttpAdapter().getInstance().inject({
      method: 'POST',
      url: '/api/echo',
      headers: { 'content-type': 'application/json' },
      payload: { name: 'x' },
    });

    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.body) as {
      code?: string;
      details?: Array<{ path?: string; message?: string }>;
    };
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.details?.some((detail) => detail.path === 'name')).toBe(true);
  });
});
