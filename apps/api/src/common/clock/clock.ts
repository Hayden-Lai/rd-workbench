/**
 * Clock 服务：统一业务时间来源。
 *
 * 业务代码不得直接 new Date() 或 Date.now()，
 * 一律通过 Clock 获取时间，便于测试注入固定时间。
 */

export class Clock {
  private readonly nowFn: () => Date;

  constructor(now?: () => Date) {
    this.nowFn = now ?? (() => new Date());
  }

  /** 返回当前时间（或注入的固定时间）。 */
  now(): Date {
    return this.nowFn();
  }
}

/** 默认 Clock 单例。 */
export const clock = new Clock();
