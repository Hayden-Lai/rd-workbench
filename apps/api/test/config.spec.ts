import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/env';

function getConfigError(env: Record<string, string | undefined>): string {
  try {
    loadConfig(env);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error('预期 loadConfig 抛出错误');
}

describe('config', () => {
  it('缺少 DATABASE_URL/JWT_SECRET 时抛出并指出变量名', () => {
    const message = getConfigError({
      NODE_ENV: 'test',
      APP_SECRET: 'app-secret-16chars',
    });

    expect(message).toContain('DATABASE_URL');
    expect(message).toContain('JWT_SECRET');
  });

  it('错误信息不包含变量值', () => {
    const message = getConfigError({
      NODE_ENV: 'test',
      PORT: '3000',
      DATABASE_URL: 'postgres://user:pass@localhost/db',
      JWT_SECRET: 'short',
      APP_SECRET: 'app-secret-16chars',
    });

    expect(message).not.toContain('short');
    expect(message).not.toContain('app-secret-16chars');
  });
});
