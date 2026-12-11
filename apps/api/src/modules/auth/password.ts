import argon2 from 'argon2';

/** 使用 argon2id 对明文密码做哈希。 */
export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain);
}

/** 校验密码；任何解析或校验异常都视为验证失败。 */
export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

/** 密码强度：至少 8 位，且同时包含字母和数字。 */
export function validatePasswordStrength(plain: string): boolean {
  return plain.length >= 8 && /[A-Za-z]/.test(plain) && /\d/.test(plain);
}
