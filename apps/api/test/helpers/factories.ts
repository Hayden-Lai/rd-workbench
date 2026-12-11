/**
 * 通用测试数据工厂默认值：
 * 字段既可以是静态值，也可以是接收从 1 开始序号并返回值的函数。
 */
export type FactoryDefaults<T> = {
  [K in keyof T]: T[K] | ((seq: number) => T[K]);
};

/** 生成带覆盖字段的测试对象。 */
export type Factory<T> = (overrides?: Partial<T>) => T;

function isSeqFn(value: unknown): value is (seq: number) => unknown {
  return typeof value === 'function';
}

/**
 * 通用工厂定义器：每次调用序号递增，支持覆盖字段。
 * 不绑定任何业务表，仅提供默认值扩展能力。
 */
export function defineFactory<T extends object>(defaults: FactoryDefaults<T>): Factory<T> {
  let nextSeq = 0;

  return (overrides: Partial<T> = {}) => {
    nextSeq += 1;
    const base: Record<string, unknown> = {};

    for (const key of Object.keys(defaults) as Array<keyof T & string>) {
      const value = defaults[key];
      base[key] = isSeqFn(value) ? value(nextSeq) : value;
    }

    return { ...(base as T), ...overrides };
  };
}
