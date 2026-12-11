import '@fastify/jwt';

import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';

import { AppError } from '../errors/app-error';
import {
  IS_PUBLIC_METADATA_KEY,
  REQUIRED_PERMISSIONS_METADATA_KEY,
} from '../decorators/require-perm.decorator';
import { AuthService } from '../../modules/auth/auth.service';
import type { SafeUser } from '../../modules/auth/auth.types';
import { PermissionService } from '../../modules/rbac/permission.service';

interface EffectivePermissions {
  permissions: string[];
  scopes: string[];
}

interface RequestWithAuth {
  user?: SafeUser;
  permissions?: string[];
  scopes?: string[];
  effectivePermissions?: EffectivePermissions;
}

type AuthRequest = FastifyRequest & RequestWithAuth;

const TokenPayloadSchema = z.object({
  sub: z.number().int().positive(),
  username: z.string(),
  tv: z.number().int().nonnegative(),
});

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(PermissionService)
    private readonly permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    return this.permissionService.runInRequestContext(() =>
      this.canActivateInContext(context),
    );
  }

  private async canActivateInContext(
    context: ExecutionContext,
  ): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const user = await this.authenticate(request);

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_PERMISSIONS_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiredPermissions !== undefined) {
      await this.attachPermissions(request, user);

      if (requiredPermissions.length === 0) {
        return true;
      }

      if (!request.effectivePermissions) {
        throw new AppError('PERM_FORBIDDEN');
      }

      const effective = request.effectivePermissions;
      const hasWildcard = effective.permissions.includes('*');
      const hasAll = requiredPermissions.every((permission) =>
        effective.permissions.includes(permission),
      );

      if (!hasWildcard && !hasAll) {
        throw new AppError('PERM_FORBIDDEN');
      }

      return true;
    }

    throw new AppError('PERM_FORBIDDEN');
  }

  private async authenticate(request: AuthRequest): Promise<SafeUser> {
    let rawPayload: unknown;
    try {
      rawPayload = await request.jwtVerify();
    } catch {
      throw new AppError('AUTH_UNAUTHENTICATED');
    }

    const parsed = TokenPayloadSchema.safeParse(rawPayload);
    if (!parsed.success) {
      throw new AppError('AUTH_UNAUTHENTICATED');
    }

    const user = await this.authService.verifyPayload(parsed.data);
    request.user = user;
    return user;
  }

  private async attachPermissions(
    request: AuthRequest,
    user: SafeUser,
  ): Promise<void> {
    const cached = request.effectivePermissions;
    if (cached) {
      request.permissions = cached.permissions;
      request.scopes = cached.scopes;
      return;
    }

    const effective = await this.permissionService.getEffectivePermissions(
      user.id,
    );
    request.effectivePermissions = effective;
    request.permissions = effective.permissions;
    request.scopes = effective.scopes;
  }
}
