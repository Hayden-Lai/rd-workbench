/** 注入 token：pg.Pool 实例。 */
export const DB_POOL = Symbol('DB_POOL');

/** 注入 token：健康检查函数，返回数据库是否可用。 */
export const DB_HEALTH_CHECK = Symbol('DB_HEALTH_CHECK');
