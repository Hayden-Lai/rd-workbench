import { Inject, Injectable } from '@nestjs/common';
import type { ErrorCode } from '@rdw/shared';
import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { AuthRepository } from './auth.repository';
import { hashPassword, validatePasswordStrength, verifyPassword } from './password';
import type { AuthUserRow, SafeUser, TokenPayload } from './auth.types';

const LOCK_THRESHOLD = 5;
const LOCK_MINUTES = 15;
const REMEMBER_EXPIRES_IN_SECONDS = 7 * 24 * 60 * 60;
const SESSION_EXPIRES_IN_SECONDS = 8 * 60 * 60;
const INVALID_CREDENTIALS_MESSAGE = '账号或密码错误';
const DISABLED_MESSAGE = '账号已停用';
const UNAUTHENTICATED_MESSAGE = '登录已失效，请重新登录';
const PASSWORD_WEAK_MESSAGE = '密码至少 8 位且包含字母和数字';

/**
 * 将契约中的错误码字符串收敛为 AppError 的 ErrorCode 类型。
 * ErrorCode 由 OpenAPI 契约生成，在此通过窄化断言避免在业务代码中散落 any。
 */
function asErrorCode(code: string): ErrorCode {
  return code as ErrorCode;
}

const CODE_INVALID_CREDENTIALS = asErrorCode('AUTH_INVALID_CREDENTIALS');
const CODE_LOCKED = asErrorCode('AUTH_LOCKED');
const CODE_UNAUTHENTICATED = asErrorCode('AUTH_UNAUTHENTICATED');
const CODE_PASSWORD_WEAK = asErrorCode('AUTH_PASSWORD_WEAK');
// 契约当前没有 AUTH_DISABLED；账号停用属于 403，暂用 PERM_FORBIDDEN 承载，
// 待契约新增 AUTH_DISABLED 后应立即改为专用错误码。
const CODE_DISABLED = asErrorCode('PERM_FORBIDDEN');

let fakePasswordHashPromise: Promise<string> | null = null;

/**
 * 用户不存在时用于均衡耗时校验的假哈希。
 * 懒生成并缓存，保证第一次调用后始终是格式完整、可正常验证的 argon2id 哈希。
 */
function getFakePasswordHash(): Promise<string> {
  if (!fakePasswordHashPromise) {
    fakePasswordHashPromise = hashPassword('rdw-fake-password-for-timing');
  }
  return fakePasswordHashPromise;
}

function toSafeUser(row: AuthUserRow): SafeUser {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    mustChangePassword: row.must_change_password,
  };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(AuthRepository) private readonly authRepository: AuthRepository,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async login(
    username: string,
    password: string,
    remember: boolean,
  ): Promise<{ user: SafeUser; payload: TokenPayload; expiresInSeconds: number; roles: string[] }> {
    const user = await this.authRepository.findByUsername(username);

    if (!user) {
      // 用户不存在时也执行一次完整哈希校验，均衡耗时，避免用户名枚举。
      await verifyPassword(await getFakePasswordHash(), password);
      throw new AppError(CODE_INVALID_CREDENTIALS, INVALID_CREDENTIALS_MESSAGE);
    }

    const now = this.clock.now();

    if (user.locked_until && now < user.locked_until) {
      throw new AppError(CODE_LOCKED, this.lockedMessage(user.locked_until, now));
    }

    const passwordValid = await verifyPassword(user.password_hash, password);
    if (!passwordValid) {
      const failedCount = user.failed_login_count + 1;
      if (failedCount >= LOCK_THRESHOLD) {
        const lockedUntil = new Date(now.getTime() + LOCK_MINUTES * 60 * 1000);
        await this.authRepository.updateFailedLogin(user.id, 0, lockedUntil);
        throw new AppError(CODE_LOCKED, this.lockedMessage(lockedUntil, now));
      }

      await this.authRepository.updateFailedLogin(user.id, failedCount, null);
      throw new AppError(CODE_INVALID_CREDENTIALS, INVALID_CREDENTIALS_MESSAGE);
    }

    if (user.status !== 'active') {
      // 正确密码但账号已停用：先清空失败计数，避免启用后因历史计数被误锁。
      await this.authRepository.resetFailedLogin(user.id);
      throw new AppError(CODE_DISABLED, DISABLED_MESSAGE);
    }

    await this.authRepository.resetFailedLogin(user.id);
    const expiresInSeconds = remember
      ? REMEMBER_EXPIRES_IN_SECONDS
      : SESSION_EXPIRES_IN_SECONDS;
    const roles = await this.authRepository.findActiveRoleCodes(user.id);

    return {
      user: toSafeUser(user),
      payload: { sub: user.id, username: user.username, tv: user.token_version },
      expiresInSeconds,
      roles,
    };
  }

  async verifyPayload(payload: TokenPayload): Promise<SafeUser> {
    const user = await this.authRepository.findById(payload.sub);

    if (!user || user.status !== 'active' || user.token_version !== payload.tv) {
      throw new AppError(CODE_UNAUTHENTICATED, UNAUTHENTICATED_MESSAGE);
    }

    return toSafeUser(user);
  }

  async getActiveRoleCodes(userId: number): Promise<string[]> {
    return this.authRepository.findActiveRoleCodes(userId);
  }

  async changePassword(userId: number, oldPassword: string, newPassword: string): Promise<void> {
    if (!validatePasswordStrength(newPassword)) {
      throw new AppError(CODE_PASSWORD_WEAK, PASSWORD_WEAK_MESSAGE);
    }

    const user = await this.authRepository.findById(userId);
    if (!user) {
      throw new AppError(CODE_UNAUTHENTICATED, UNAUTHENTICATED_MESSAGE);
    }

    const oldPasswordValid = await verifyPassword(user.password_hash, oldPassword);
    if (!oldPasswordValid) {
      throw new AppError(CODE_INVALID_CREDENTIALS, INVALID_CREDENTIALS_MESSAGE);
    }

    const newHash = await hashPassword(newPassword);
    await this.authRepository.updatePassword(userId, newHash);
  }

  async bumpTokenVersion(userId: number): Promise<void> {
    await this.authRepository.bumpTokenVersion(userId);
  }

  private lockedMessage(lockedUntil: Date, now: Date): string {
    const diffMs = lockedUntil.getTime() - now.getTime();
    const minutes = Math.ceil(diffMs / 60000);
    return `账号已锁定，请 ${minutes} 分钟后重试`;
  }
}
