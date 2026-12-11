import type { QueryResult, QueryResultRow } from 'pg';

/**
 * 数据库查询接口：连接池与事务连接都实现该接口。
 * 只接受 (text, params[])，不提供任何字符串拼接 API。
 */
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
}
