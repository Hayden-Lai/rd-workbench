import { describe, expect, it } from 'vitest';

import {
  PRESET_SUGGESTION_RULES,
  generateSuggestions,
  type SuggestionInput,
  type SuggestionRule,
} from './suggestions.js';

const NOW = new Date('2026-12-14T09:00:00+08:00');

function baseInput(overrides: Partial<SuggestionInput> = {}): SuggestionInput {
  return {
    userId: 'u1',
    month: '2026-12',
    points: {
      a: 40,
      b: 10,
      c: 5,
      d: 4,
      total: 80,
      aRate: 80,
      aShare: 80,
      feedback: 'normal',
    },
    capacity: {
      workdays: 22,
      standardCapacity: 19,
      buffer: 1.9,
      loadRate: 90,
      wip: 1,
    },
    tasks: [
      {
        id: 't1',
        title: '任务一',
        category: 'A',
        status: 'active',
        dueDate: '2026-12-20',
        priority: 'P2',
        ownerId: 'u1',
      },
    ],
    overdueCount: 0,
    blockedCount: 0,
    planTooLow: false,
    ...overrides,
  };
}

function rule(code: string): SuggestionRule {
  const found = PRESET_SUGGESTION_RULES.find((item) => item.code === code);
  if (!found) throw new Error(`规则不存在: ${code}`);
  return found;
}

const TRIGGERS: Array<{ code: string; input: Partial<SuggestionInput> }> = [
  { code: 'R1', input: { points: { ...baseInput().points, aRate: 40 } } },
  { code: 'R2', input: { capacity: { ...baseInput().capacity, loadRate: 120 } } },
  { code: 'R3', input: { capacity: { ...baseInput().capacity, wip: 3 } } },
  { code: 'R4', input: { points: { ...baseInput().points, b: 4 } } },
  { code: 'R5', input: { points: { ...baseInput().points, c: 3 } } },
  { code: 'R6', input: { points: { ...baseInput().points, d: 2 } } },
  { code: 'R7', input: { points: { ...baseInput().points, total: 50 } } },
  { code: 'R8', input: { points: { ...baseInput().points, aShare: 60 } } },
  { code: 'R9', input: { overdueCount: 1 } },
  { code: 'R10', input: { blockedCount: 1 } },
  { code: 'R11', input: { planTooLow: true } },
];

describe('suggestion rules', () => {
  it('预置 11 条规则', () => {
    expect(PRESET_SUGGESTION_RULES).toHaveLength(11);
  });

  for (const trigger of TRIGGERS) {
    it(`${trigger.code} 触发时生成建议`, () => {
      const suggestions = generateSuggestions(
        baseInput(trigger.input),
        [rule(trigger.code)],
        NOW,
      );
      expect(suggestions).toHaveLength(1);
      const suggestion = suggestions[0]!;
      expect(suggestion.ruleCode).toBe(trigger.code);
      expect(suggestion.source).toBe('rule');
      expect(suggestion.gap).toBeGreaterThanOrEqual(0);
      expect(suggestion.expectedPoints).toBeGreaterThanOrEqual(0);
      expect(suggestion.action.length).toBeGreaterThan(0);
      expect(['task', 'plan', 'capacity', 'points']).toContain(
        suggestion.targetType,
      );
      expect(suggestion.id).toContain(trigger.code);
    });

    it(`${trigger.code} 未触发时不生成建议`, () => {
      expect(
        generateSuggestions(baseInput(), [rule(trigger.code)], NOW),
      ).toHaveLength(0);
    });
  }
});

describe('suggestion limits', () => {
  it('每人最多 3 条并按优先级降序', () => {
    const input = baseInput({
      points: {
        a: 30,
        b: 4,
        c: 3,
        d: 2,
        total: 50,
        aRate: 40,
        aShare: 60,
        feedback: 'attention',
      },
      capacity: {
        workdays: 22,
        standardCapacity: 19,
        buffer: 1.9,
        loadRate: 120,
        wip: 3,
      },
      overdueCount: 1,
      blockedCount: 1,
      planTooLow: true,
    });
    const suggestions = generateSuggestions(
      input,
      PRESET_SUGGESTION_RULES,
      NOW,
    );
    expect(suggestions).toHaveLength(3);
    expect(suggestions.map((item) => item.priority)).toEqual([100, 95, 90]);
    expect(suggestions.some((item) => item.action === 'ignore')).toBe(false);
  });
});

describe('suggestion privacy', () => {
  it('同一规则同一用户同一天生成相同 id，且只使用本人任务', () => {
    const first = generateSuggestions(baseInput(), PRESET_SUGGESTION_RULES, NOW);
    const second = generateSuggestions(baseInput(), PRESET_SUGGESTION_RULES, NOW);
    expect(first.map((item) => item.id)).toEqual(second.map((item) => item.id));
    for (const suggestion of first) {
      if (suggestion.targetId) {
        expect(['t1']).toContain(suggestion.targetId);
      }
    }
  });
});
