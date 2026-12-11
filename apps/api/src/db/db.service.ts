import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Pool, PoolClient } from 'pg';
import { DB_POOL } from './db.tokens';
import type { Queryable } from './types';

/**
 * 数据库服务：封装连接池查询与事务。
 * - query(text, params)：只接受参数化查询。
 * - tx(fn)：开启事务，异常回滚后重抛；嵌套调用复用同一连接，不再 BEGIN。
 */
@Injectable()
export class DbService implements OnModuleDestroy {
  private readonly txStorage = new AsyncLocalStorage<PoolClient>();

  constructor(@Inject(DB_POOL) private readonly pool: Pool) {}

  /** 执行参数化查询。 */
  async query<T extends import('pg').QueryResultRow = import('pg').QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<import('pg').QueryResult<T>> {
    const client = this.txStorage.getStore();
    if (client) {
      return client.query<T>(text, params as unknown[] | undefined);
    }
    return this.pool.query<T>(text, params as unknown[] | undefined);
  }

  /**
   * 在事务中执行 fn。
   * 嵌套调用时复用外层事务连接，直接执行 fn，不再 BEGIN/COMMIT。
   */
  async tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T> {
    const existing = this.txStorage.getStore();
    if (existing) {
      return fn(existing);
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await this.txStorage.run(client, () => fn(client));
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // 回滚失败时保留原始错误，避免掩盖业务异常。
      }
      throw error;
    } finally {
      client.release();
    }
  }

  /** 健康检查：执行 SELECT 1，成功返回 true。 */
  async ping(): Promise<boolean> {
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }

  /** 模块销毁时关闭连接池。 */
  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
