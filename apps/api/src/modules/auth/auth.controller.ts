import { Public, RequirePerm } from '../../common/decorators/require-perm.decorator';
import '@fastify/cookie';
import '@fastify/jwt';

import {
  ArgumentsHost,
  Body,
  Catch,
  Controller,
  ExceptionFilter,
  Get,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
  UseFilters,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import type { ErrorCode } from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';
import {
  ChangePasswordDtoSchema,
  type ChangePasswordDto,
  LoginDtoSchema,
  type LoginDto,
} from './auth.dto';
import type { SafeUser } from './auth.types';

function asErrorCode(code: string): ErrorCode {
  return code as ErrorCode;
}

const CODE_VALIDATION_FAILED = asErrorCode('VALIDATION_FAILED');
const CODE_DISABLED = asErrorCode('AUTH_DISABLED');
const WRITE_HEADER_MESSAGE = '缺少 X-Requested-With 请求头';

type AuthenticatedRequest = FastifyRequest & {
  user: SafeUser;
  permissions?: string[];
  scopes?: string[];
};

interface ErrorResponseBody {
  code: ErrorCode;
  message: string;
  details?: unknown;
  requestId: string;
}

/**
 * AuthService 业务层当前未使用 AUTH_DISABLED，账号停用仍抛出 PERM_FORBIDDEN。
 * 本文件属于 HTTP 层，因此在这里转换为契约要求的 AUTH_DISABLED；
 * 待 TK-14a/契约统一后应移除此转换。
 */
function normalizeAppError(
  error: AppError,
): { code: ErrorCode; message: string; details?: unknown } {
  if (error.code === 'PERM_FORBIDDEN') {
    return {
      code: CODE_DISABLED,
      message: error.message,
      details: error.details,
    };
  }

  return {
    code: error.code,
    message: error.message,
    details: error.details,
  };
}

@Catch(AppError, ZodError)
export class AuthHttpExceptionFilter implements ExceptionFilter {
  catch(error: AppError | ZodError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    const body = this.toErrorBody(error, request);
    response.code(this.mapErrorToStatus(body.code)).send(body);
  }

  private toErrorBody(error: AppError | ZodError, request: FastifyRequest): ErrorResponseBody {
    if (error instanceof AppError) {
      const normalized = normalizeAppError(error);
      return {
        code: normalized.code,
        message: normalized.message,
        details: normalized.details,
        requestId: request.id ?? '',
      };
    }

    return {
      code: CODE_VALIDATION_FAILED,
      message: '请求参数有误',
      details: {
        errors: error.issues.map((issue) => ({
          path: issue.path.join('.') || '根对象',
          message: issue.message,
        })),
      },
      requestId: request.id ?? '',
    };
  }

  private mapErrorToStatus(code: string): number {
    switch (code) {
      case CODE_VALIDATION_FAILED:
      case 'AUTH_PASSWORD_WEAK':
        return 400;
      case 'AUTH_UNAUTHENTICATED':
      case 'AUTH_INVALID_CREDENTIALS':
      case 'AUTH_LOCKED':
        return 401;
      case CODE_DISABLED:
      case 'PERM_FORBIDDEN':
        return 403;
      default:
        return 500;
    }
  }
}

@Controller('auth')
@UseFilters(AuthHttpExceptionFilter)
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Req() request: FastifyRequest,
    @Body(new ZodValidationPipe(LoginDtoSchema)) body: LoginDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<{ user: SafeUser; roles: string[] }> {
    this.assertWriteRequest(request);

    const result = await this.authService.login(body.username, body.password, body.remember);

    const token = await reply.jwtSign(result.payload, { expiresIn: result.expiresInSeconds });
    reply.setCookie('rdw_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: result.expiresInSeconds,
    });

    return { user: result.user, roles: result.roles };
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    this.assertWriteRequest(request);
    reply.clearCookie('rdw_session', { path: '/' });
  }

  @Get('me')
  @RequirePerm()
  async me(@Req() request: AuthenticatedRequest): Promise<{
    user: SafeUser;
    roles: string[];
    permissions: string[];
    scopes: string[];
  }> {
    const roles = await this.authService.getActiveRoleCodes(request.user.id);

    return {
      user: request.user,
      roles,
      permissions: request.permissions ?? [],
      scopes: request.scopes ?? [],
    };
  }

  @Post('change-password')
  @RequirePerm()
  @HttpCode(204)
  async changePassword(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(ChangePasswordDtoSchema)) body: ChangePasswordDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    this.assertWriteRequest(request);
    await this.authService.changePassword(request.user.id, body.oldPassword, body.newPassword);
    reply.clearCookie('rdw_session', { path: '/' });
  }

  private assertWriteRequest(request: FastifyRequest): void {
    const headerValue = request.headers['x-requested-with'];
    const requestedWith = Array.isArray(headerValue) ? headerValue[0] : headerValue;
    if (requestedWith !== 'rdw') {
      throw new AppError(CODE_VALIDATION_FAILED, WRITE_HEADER_MESSAGE);
    }
  }
}
