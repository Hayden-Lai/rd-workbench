import '@fastify/cookie';
import '@fastify/jwt';

import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { AppError } from '../errors/app-error';
import { AuthService } from '../../modules/auth/auth.service';
import type { SafeUser, TokenPayload } from '../../modules/auth/auth.types';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: TokenPayload;
    user: SafeUser;
  }
}

const CODE_UNAUTHENTICATED = 'AUTH_UNAUTHENTICATED' as const;
const UNAUTHENTICATED_MESSAGE = '登录已失效，请重新登录';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<FastifyRequest>();

    let payload: TokenPayload;
    try {
      payload = await request.jwtVerify<TokenPayload>();
    } catch {
      throw new AppError(CODE_UNAUTHENTICATED, UNAUTHENTICATED_MESSAGE);
    }

    const user = await this.authService.verifyPayload(payload);
    request.user = user;
    return true;
  }
}
