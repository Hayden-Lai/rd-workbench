import { Global, Module } from '@nestjs/common';
import pg from 'pg';
import { DbService } from './db.service';
import { DB_HEALTH_CHECK, DB_POOL } from './db.tokens';
import { registerTypeParsers } from './type-parsers';

/**
 * 数据库全局模块：提供 pg.Pool、DbService 与健康检查函数。
 * 连接串来自环境变量 DATABASE_URL。
 */
@Global()
@Module({
  providers: [
    {
      provide: DB_POOL,
      useFactory: (): pg.Pool => {
        registerTypeParsers();
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
          throw new Error('缺少环境变量 DATABASE_URL，无法创建数据库连接池');
        }
        return new pg.Pool({ connectionString });
      },
    },
    DbService,
    {
      provide: DB_HEALTH_CHECK,
      useFactory: (db: DbService) => (): Promise<boolean> => db.ping(),
      inject: [DbService],
    },
  ],
  exports: [DB_POOL, DbService, DB_HEALTH_CHECK],
})
export class DbModule {}
