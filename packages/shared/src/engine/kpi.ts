/**
 * KPI 结算分与等级纯函数模块。
 *
 * 不依赖 Nest、不访问数据库，仅依赖 packages/shared 内已有类型。
 * 数值计算使用 number，保留两位小数。
 */

/** A/B/C/D 四类实得分。 */
export interface KpiInput {
  a: number;
  b: number;
  c: number;
  d: number;
}

/** KPI 等级区间。 */
export interface KpiBand {
  grade: string;
  min: number;
  max: number;
}

/** KPI 角色配置。 */
export interface KpiRoleConfig {
  code: string;
  floor: KpiInput;
  cap: KpiInput;
  redeemableTotal: number;
  bands: KpiBand[];
}

/** KPI 计算结果。 */
export interface KpiResult {
  raw: number;
  capped: number;
  kpi: number;
  grade: string;
  passed: boolean;
  reason?: string;
}

/** 四舍五入保留两位小数。 */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** 四类字段名，用于错误信息与遍历。 */
const CATEGORY_KEYS = ['a', 'b', 'c', 'd'] as const;

/** 校验配置，返回错误列表（空数组表示合法）。 */
export function validateKpiConfig(config: KpiRoleConfig): string[] {
  const errors: string[] = [];

  for (const key of CATEGORY_KEYS) {
    if (config.cap[key] < config.floor[key]) {
      errors.push(`${key.toUpperCase()} 类上限（cap）不能低于底线（floor）`);
    }
  }

  const capTotal = round2(
    config.cap.a + config.cap.b + config.cap.c + config.cap.d,
  );
  if (config.redeemableTotal > capTotal) {
    errors.push(
      `可兑换总分（redeemableTotal）不能大于四类上限之和（${capTotal}）`,
    );
  }

  return errors;
}

/**
 * 计算 KPI 结算分与等级。
 *
 * 规则：
 * 1. 配置非法时抛出 Error（错误信息中文，包含具体字段名）。
 * 2. raw = a + b + c + d。
 * 3. capped = min(a, a.cap) + min(b, b.cap) + min(c, c.cap) + min(d, d.cap)。
 * 4. kpi = min(capped, redeemableTotal)。
 * 5. 等级判定：遍历 bands，找到 min <= kpi <= max 的区间，取 grade；
 *    若 kpi 不在任何区间，grade 为 '未达标'。
 * 6. passed：四类中任一类实得分低于该类 floor 时，passed = false，
 *    reason 为 '未达标'；否则 passed = true。
 */
export function computeKpi(input: KpiInput, config: KpiRoleConfig): KpiResult {
  const errors = validateKpiConfig(config);
  if (errors.length > 0) {
    throw new Error(`KPI 配置非法：${errors.join('；')}`);
  }

  const raw = round2(input.a + input.b + input.c + input.d);

  const capped = round2(
    Math.min(input.a, config.cap.a) +
      Math.min(input.b, config.cap.b) +
      Math.min(input.c, config.cap.c) +
      Math.min(input.d, config.cap.d),
  );

  const kpi = round2(Math.min(capped, config.redeemableTotal));

  let grade = '未达标';
  for (const band of config.bands) {
    if (kpi >= band.min && kpi <= band.max) {
      grade = band.grade;
      break;
    }
  }

  const belowFloor = CATEGORY_KEYS.some((key) => input[key] < config.floor[key]);
  const passed = !belowFloor;

  return {
    raw,
    capped,
    kpi,
    grade,
    passed,
    ...(passed ? {} : { reason: '未达标' }),
  };
}
