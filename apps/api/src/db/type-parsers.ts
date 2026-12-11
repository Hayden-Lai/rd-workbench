import pg from 'pg';

const { types } = pg;

/** 是否已注册过类型解析器，保证幂等。 */
let registered = false;

/**
 * 注册 pg 类型解析器：
 * - 1082 (date) → 原样字符串 'YYYY-MM-DD'
 * - 1700 (numeric) → number
 * - 20 (int8/bigint) → number（超过 Number.MAX_SAFE_INTEGER 抛错）
 * 幂等：重复调用不会重复注册。
 */
export function registerTypeParsers(): void {
  if (registered) {
    return;
  }

  // date：pg 默认会转成 Date 对象，这里保持字符串，避免时区漂移。
  types.setTypeParser(1082, (value: string) => value);

  // numeric：解析为 number。
  types.setTypeParser(1700, (value: string) => Number(value));

  // int8/bigint：解析为 number，超出安全整数范围直接抛错。
  types.setTypeParser(20, (value: string) => {
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed)) {
      throw new Error(`bigint 值超出安全整数范围：${value}`);
    }
    return parsed;
  });

  registered = true;
}
