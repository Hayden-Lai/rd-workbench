import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ERROR_CODES, ERROR_HTTP_STATUS, ERROR_MESSAGES_ZH } from './errors.js';
import {
  DATA_SCOPES,
  PRIORITIES,
  ROLE_CODES,
  TASK_STATUSES,
  WORK_CATEGORIES,
} from './enums.js';

/** 从 openapi.yaml 中读取 ErrorCode 枚举。 */
function readOpenApiErrorCodes(): string[] {
  const openapiPath = fileURLToPath(new URL('../../../docs/api/openapi.yaml', import.meta.url));
  const raw = readFileSync(openapiPath, 'utf8');
  const doc: unknown = parse(raw);
  if (typeof doc !== 'object' || doc === null) {
    throw new Error('openapi.yaml 解析结果不是对象');
  }
  const components = (doc as Record<string, unknown>).components;
  if (typeof components !== 'object' || components === null) {
    throw new Error('openapi.yaml 缺少 components');
  }
  const schemas = (components as Record<string, unknown>).schemas;
  if (typeof schemas !== 'object' || schemas === null) {
    throw new Error('openapi.yaml 缺少 components.schemas');
  }
  const errorCode = (schemas as Record<string, unknown>).ErrorCode;
  if (typeof errorCode !== 'object' || errorCode === null) {
    throw new Error('openapi.yaml 缺少 components.schemas.ErrorCode');
  }
  const enumValues = (errorCode as Record<string, unknown>).enum;
  if (!Array.isArray(enumValues)) {
    throw new Error('openapi.yaml 的 ErrorCode.enum 不是数组');
  }
  return enumValues.map((value) => {
    if (typeof value !== 'string') {
      throw new Error('ErrorCode.enum 中存在非字符串值');
    }
    return value;
  });
}

describe('error codes', () => {
  it('ERROR_CODES 与 openapi.yaml 的 ErrorCode.enum 完全一致（含顺序）', () => {
    const openApiCodes = readOpenApiErrorCodes();
    expect([...ERROR_CODES]).toEqual(openApiCodes);
  });

  it('每个错误码都有中文文案', () => {
    for (const code of ERROR_CODES) {
      const message = ERROR_MESSAGES_ZH[code];
      expect(typeof message).toBe('string');
      expect(message.length).toBeGreaterThan(0);
    }
  });

  it('每个错误码都有 HTTP 状态码', () => {
    for (const code of ERROR_CODES) {
      const status = ERROR_HTTP_STATUS[code];
      expect(typeof status).toBe('number');
      expect(status).toBeGreaterThanOrEqual(400);
      expect(status).toBeLessThanOrEqual(599);
    }
  });
});

describe('enums', () => {
  it('角色代码与 requirements §3.1 一致', () => {
    expect([...ROLE_CODES]).toEqual(['boss', 'manager', 'group_leader', 'engineer', 'sales_ops']);
  });

  it('数据范围包含 self/group/team/related/all', () => {
    expect([...DATA_SCOPES]).toEqual(['self', 'group', 'team', 'related', 'all']);
  });

  it('任务状态包含九个状态', () => {
    expect([...TASK_STATUSES]).toEqual([
      'draft',
      'todo',
      'active',
      'blocked',
      'pending',
      'accepted',
      'rejected',
      'cancelled',
      'closed',
    ]);
  });

  it('工作类别为 A/B/C/D/W4', () => {
    expect([...WORK_CATEGORIES]).toEqual(['A', 'B', 'C', 'D', 'W4']);
  });

  it('优先级为 P0–P3', () => {
    expect([...PRIORITIES]).toEqual(['P0', 'P1', 'P2', 'P3']);
  });
});
