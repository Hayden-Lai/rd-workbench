export function unique(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

export function task(overrides = {}) {
  return {
    title: unique('E2E 任务'),
    category: 'A',
    workTypeCode: 'DEV',
    priority: 'P1',
    startDate: '2026-12-01',
    dueDate: '2026-12-20',
    planDays: 5,
    fixedPoints: 20,
    dod: [{ criterion: '完成实现并提交证据', required: true }],
    ...overrides,
  };
}
