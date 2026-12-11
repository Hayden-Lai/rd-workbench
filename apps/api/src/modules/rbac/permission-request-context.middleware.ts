import { Injectable, NestMiddleware } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

/**
 * 预留中间件。
 * 当前权限缓存已改为 Nest 请求作用域实现，由请求作用域共享缓存，无需再手动包一层请求上下文。
 */
@Injectable()
export class PermissionRequestContextMiddleware implements NestMiddleware {
  use(_request: FastifyRequest, _reply: FastifyReply, next: () => void): void {
    next();
  }
}
