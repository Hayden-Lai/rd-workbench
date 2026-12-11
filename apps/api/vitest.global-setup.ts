import type { TestProject } from 'vitest/node';
import { startTestPgServer, type TestPgServer } from './test/helpers/pg-server';

declare module 'vitest' {
  export interface ProvidedContext {
    TEST_DATABASE_URL: string;
  }
}

let server: TestPgServer | undefined;

/** 全局初始化：启动测试数据库并把连接串注入测试上下文。 */
export async function setup(project: TestProject): Promise<void> {
  try {
    server = await startTestPgServer();
    process.env.TEST_DATABASE_URL = server.url;
    project.provide('TEST_DATABASE_URL', server.url);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // 明确提示，依赖数据库的测试会通过 describe.skipIf 跳过。
    console.warn(message);
  }
}

/** 全局清理：停止测试数据库。 */
export async function teardown(): Promise<void> {
  if (server) {
    await server.stop();
    server = undefined;
  }
}
