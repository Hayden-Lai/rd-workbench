import { existsSync } from 'node:fs';
import path from 'node:path';

export interface LoadEnvFileOptions {
  /** 显式指定的 .env 文件路径，优先级最高。 */
  path?: string;
  /** 环境变量来源，默认 process.env。 */
  env?: NodeJS.ProcessEnv;
}

/**
 * 加载 .env 文件到 process.env。
 *
 * 规则：
 * - 路径取 options.path ?? env.ENV_FILE ?? path.resolve(process.cwd(), '.env')
 * - 文件不存在返回 null，不报错
 * - 存在则用 Node 内置 process.loadEnvFile(path) 加载
 *   （已存在的环境变量不会被覆盖——Node 内置行为）
 * - 返回所加载的路径
 *
 * 绝不打印变量值（只允许打印路径）。
 */
export function loadEnvFile(options: LoadEnvFileOptions = {}): string | null {
  const env = options.env ?? process.env;
  const filePath =
    options.path ??
    env.ENV_FILE ??
    path.resolve(process.cwd(), '.env');

  if (!existsSync(filePath)) {
    return null;
  }

  process.loadEnvFile(filePath);
  return filePath;
}
