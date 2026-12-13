import '@fastify/jwt';

import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { AppError } from '../../common/errors/app-error';
import { AuthService } from '../auth/auth.service';
import type { TokenPayload } from '../auth/auth.types';
import { PermissionService } from '../rbac/permission.service';
import { InitRepository } from './init.repository';

const STATUS_PATH = '/api/init/status';
const SEED_PATH = '/api/init/seed';
const CREATE_BOSS_PATH = '/api/init/create-boss';

function normalizePath(url: string): string {
  const path = url.split('?')[0] ?? '';
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

/**
 * 初始化接口专用守卫。
 * 这些路由同时标注 @Public 跳过全局 AuthGuard，由本守卫按初始化状态决定是否要求认证：
 * - status 始终公开。
 * - seed/create-boss 在系统未初始化时公开，用于引导初始化；
 *   已初始化后要求登录且当前用户具备 config.admin 权限。
 * - seed-demo 始终要求登录且具备 config.admin 权限；是否生产环境由 service 校验。
 */
@Injectable()
export class InitEndpointGuard implements CanActivate {
  constructor(
    @Inject(InitRepository) private readonly initRepository: InitRepository,
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(PermissionService) private readonly permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const path = normalizePath(request.url);

    if (path === STATUS_PATH) {
      return true;
    }

    const initialized = await this.initRepository.isInitialized();

    if (!initialized && (path === SEED_PATH || path === CREATE_BOSS_PATH)) {
      return true;
    }

    const user = await this.authenticate(request);
    const effective = await this.permissionService.getEffectivePermissions(user.id);

    if (
      !effective.permissions.includes('*') &&
      !effective.permissions.includes('config.admin')
    ) {
      throw new AppError('PERM_FORBIDDEN', '需要 config.admin 权限');
    }

    return true;
  }

  private async authenticate(request: FastifyRequest): Promise<{ id: number }> {
    try {
      const payload = await request.jwtVerify<TokenPayload>();
      const user = await this.authService.verifyPayload(payload);
      return { id: user.id };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('AUTH_UNAUTHENTICATED', '未登录或会话已失效');
    }
  }
}
