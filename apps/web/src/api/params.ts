import { get, put } from './client';

export interface ParamItem {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  description?: string;
  isWindow?: boolean;
  editable?: boolean;
}

export interface ParamGroup {
  key: string;
  label: string;
  params: ParamItem[];
}

export interface ParamsResponse {
  effectiveMonth: string;
  nextEffectiveMonth: string;
  groups: ParamGroup[];
}

export interface UpdateParamsRequest {
  changes: Array<{ key: string; value: number | string }>;
  reason: string;
  confirm: boolean;
}

interface ParamSeed {
  key: string;
  label: string;
  group: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  description?: string;
  isWindow?: boolean;
}

const GROUP_LABELS: Record<string, string> = {
  target: '目标',
  window: '窗口',
  sample: '抽检',
  cross_month: '跨月',
  buffer: '缓冲',
  cycle_change: '周期变更',
};

const GROUP_ORDER = [
  'target',
  'window',
  'sample',
  'cross_month',
  'buffer',
  'cycle_change',
];

const CATALOG: ParamSeed[] = [
  { key: 'a_target', label: 'A 类目标分', group: 'target', description: '按角色配置' },
  { key: 'b_target', label: 'B 类目标分', group: 'target', description: '普通/低支持' },
  { key: 'c_target', label: 'C 类目标分', group: 'target', description: '普通/低支持' },
  { key: 'd_target', label: 'D 类目标分', group: 'target' },
  {
    key: 'evidence_deadline_days',
    label: '证据截止',
    group: 'window',
    unit: '工作日',
    min: 1,
    max: 10,
    step: 1,
    isWindow: true,
    description: '锁定日后第 N 个工作日',
  },
  {
    key: 'acceptance_window_days',
    label: '验收窗口',
    group: 'window',
    unit: '工作日',
    min: 1,
    max: 10,
    step: 1,
    isWindow: true,
    description: '证据截止后 N 个工作日',
  },
  {
    key: 'settlement_publish_day',
    label: '结算日',
    group: 'window',
    unit: '工作日',
    min: 1,
    max: 10,
    step: 1,
    isWindow: true,
    description: '次月第 N 个工作日发布',
  },
  {
    key: 'appeal_window_days',
    label: '申诉窗口',
    group: 'window',
    unit: '工作日',
    min: 1,
    max: 10,
    step: 1,
    isWindow: true,
    description: '发布后 N 个工作日内可申诉',
  },
  {
    key: 'sample_rate',
    label: '抽检比例',
    group: 'sample',
    min: 0,
    max: 1,
    step: 0.05,
    description: '0-1 之间，如 0.2 表示 20%',
  },
  {
    key: 'cross_month_cap',
    label: '跨月预分上限',
    group: 'cross_month',
    min: 0,
    max: 1,
    step: 0.05,
  },
  {
    key: 'buffer_rate',
    label: '缓冲比例',
    group: 'buffer',
    min: 0,
    max: 1,
    step: 0.05,
  },
  {
    key: 'cycle_change_max_count',
    label: '周期变更最多次数',
    group: 'cycle_change',
    min: 1,
    max: 10,
    step: 1,
  },
  {
    key: 'cycle_change_min_reason_chars',
    label: '原因最少字数',
    group: 'cycle_change',
    min: 1,
    max: 200,
    step: 1,
  },
  {
    key: 'cycle_change_max_extend_days',
    label: '最多顺延工作日',
    group: 'cycle_change',
    unit: '工作日',
    min: 1,
    max: 30,
    step: 1,
  },
];

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function nextMonth(month: string): string {
  const [year, monthPart] = month.split('-').map(Number);
  const next = new Date(Date.UTC(year ?? 2026, (monthPart ?? 1), 1));
  return next.toISOString().slice(0, 7);
}

function displayValue(value: unknown): number | string {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export async function getParams(month?: string): Promise<ParamsResponse> {
  const effectiveMonth = month ?? currentMonth();
  const raw = await get<Record<string, unknown>>('/params', {
    query: { month: effectiveMonth },
  });
  const groups: ParamGroup[] = GROUP_ORDER.map((groupKey) => ({
    key: groupKey,
    label: GROUP_LABELS[groupKey] ?? groupKey,
    params: CATALOG.filter((seed) => seed.group === groupKey).map((seed) => {
      const rawValue = raw[seed.key];
      const isObject = typeof rawValue === 'object' && rawValue !== null;
      return {
        key: seed.key,
        label: seed.label,
        value: isObject ? JSON.stringify(rawValue) : displayValue(rawValue),
        ...(seed.unit ? { unit: seed.unit } : {}),
        ...(seed.min !== undefined ? { min: seed.min } : {}),
        ...(seed.max !== undefined ? { max: seed.max } : {}),
        ...(seed.step !== undefined ? { step: seed.step } : {}),
        ...(seed.description ? { description: seed.description } : {}),
        ...(seed.isWindow ? { isWindow: true } : {}),
        ...(isObject ? { editable: false } : {}),
      };
    }),
  }));
  return {
    effectiveMonth,
    nextEffectiveMonth: nextMonth(effectiveMonth),
    groups,
  };
}

export function updateParams(
  payload: UpdateParamsRequest,
): Promise<{ versionNo: number; effectiveMonth: string }> {
  return put('/params', {
    body: {
      reason: payload.reason,
      confirm: payload.confirm,
      params: Object.fromEntries(
        payload.changes.map((change) => [change.key, change.value]),
      ),
    },
  });
}
