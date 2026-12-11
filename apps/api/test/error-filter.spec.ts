import { Controller, Get, Module } from '@nestjs/common';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

@Controller('boom')
class BoomController {
  @Get()
  get(): never {
    throw new Error('不应泄露给客户端');
  }
}

@Module({ controllers: [BoomController] })
class TestModule {}

describe('error filter', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TestModule],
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

  it('未捕获异常返回 500、INTERNAL_ERROR、requestId，且不泄露堆栈与原始 message', async () => {
    const res = await app.getHttpAdapter().getInstance().inject({
      method: 'GET',
      url: '/api/boom',
    });

    expect(res.statusCode).toBe(500);
    const body = JSON.parse(res.body) as Record<string, unknown>;
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(typeof body.requestId).toBe('string');
    expect(body.requestId).toBe('test-request-id');
    expect(body.stack).toBeUndefined();
    expect(body.message).toBe('服务器内部错误');
    expect(res.body).not.toContain('不应泄露给客户端');
  });
});
