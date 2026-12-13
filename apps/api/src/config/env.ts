import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z
    .string()
    .regex(/^postgres(ql)?:\/\//, 'DATABASE_URL 必须是 PostgreSQL 连接串'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET 至少 16 个字符'),
  APP_SECRET: z.string().min(16, 'APP_SECRET 至少 16 个字符'),
  UPLOAD_DIR: z.string().default('/www/devman/uploads'),
  JOBS_ENABLED: z.enum(['true', 'false']).default('true'),
});

export type AppConfig = z.infer<typeof envSchema>;
export type EnvInput = Record<string, string | undefined>;

export function loadConfig(env: EnvInput): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const names = result.error.issues
      .map((issue) => issue.path.join('.'))
      .join(', ');
    throw new Error(`环境变量校验失败：${names}`);
  }
  return result.data;
}
