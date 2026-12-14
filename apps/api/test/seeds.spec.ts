import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ROLE_CODES } from '@rdw/shared';

import * as seedData from '../src/modules/init/seeds/seed-data';
import {
  seedRoles,
  seedWorkTypes,
  seedParams,
  seedKpiRoles,
  seedDodTemplates,
  seedNotificationTemplates,
  seedSuggestionRules,
} from '../seeds';
import * as kpiRoles from '../seeds/kpi-roles';
import * as suggestionRules from '../seeds/suggestion-rules';
import { createTestDatabase } from './helpers/test-db';

let db!: Awaited<ReturnType<typeof createTestDatabase>>;

const TRUNCATE_SEED_TABLES_SQL = `
  TRUNCATE TABLE
    role_permission,
    role,
    permission,
    work_type,
    rule_param,
    kpi_role,
    dod_template,
    notification_template,
    suggestion_rule
  RESTART IDENTITY CASCADE
`;

const COUNT_SQLS = {
  permission: `SELECT COUNT(*)::int AS count FROM permission`,
  role: `SELECT COUNT(*)::int AS count FROM role`,
  work_type: `SELECT COUNT(*)::int AS count FROM work_type`,
  rule_param: `SELECT COUNT(*)::int AS count FROM rule_param`,
  kpi_role: `SELECT COUNT(*)::int AS count FROM kpi_role`,
  dod_template: `SELECT COUNT(*)::int AS count FROM dod_template`,
  notification_template: `SELECT COUNT(*)::int AS count FROM notification_template`,
  suggestion_rule: `SELECT COUNT(*)::int AS count FROM suggestion_rule`,
} as const;

async function countTable(sql: string): Promise<number> {
  const result = await db.pool.query<{ count: number }>(sql);
  return result.rows[0]?.count ?? 0;
}

async function seedAll(): Promise<void> {
  await seedRoles(db.pool);
  await seedWorkTypes(db.pool);
  await seedParams(db.pool);
  await seedKpiRoles(db.pool);
  await seedDodTemplates(db.pool);
  await seedNotificationTemplates(db.pool);
  await seedSuggestionRules(db.pool);
}

async function captureCounts(): Promise<Record<keyof typeof COUNT_SQLS, number>> {
  return {
    permission: await countTable(COUNT_SQLS.permission),
    role: await countTable(COUNT_SQLS.role),
    work_type: await countTable(COUNT_SQLS.work_type),
    rule_param: await countTable(COUNT_SQLS.rule_param),
    kpi_role: await countTable(COUNT_SQLS.kpi_role),
    dod_template: await countTable(COUNT_SQLS.dod_template),
    notification_template: await countTable(COUNT_SQLS.notification_template),
    suggestion_rule: await countTable(COUNT_SQLS.suggestion_rule),
  };
}

beforeAll(async () => {
  db = await createTestDatabase();
}, 120000);

afterAll(async () => {
  await db?.drop();
}, 120000);

beforeEach(async () => {
  await db.pool.query(TRUNCATE_SEED_TABLES_SQL);
});

describe('seeds single source', () => {
  it('七个种子函数写入一致的种子行数', async () => {
    await seedAll();

    expect(await countTable(COUNT_SQLS.permission)).toBe(65);
    expect(await countTable(COUNT_SQLS.role)).toBe(5);
    expect(await countTable(COUNT_SQLS.work_type)).toBe(19);
    expect(await countTable(COUNT_SQLS.rule_param)).toBe(15);
    expect(await countTable(COUNT_SQLS.kpi_role)).toBe(3);
    expect(await countTable(COUNT_SQLS.dod_template)).toBe(17);
    expect(await countTable(COUNT_SQLS.notification_template)).toBe(28);
    expect(await countTable(COUNT_SQLS.suggestion_rule)).toBe(11);
  });

  it('代码一致性：code 唯一、dod 引用存在、角色对齐 shared', async () => {
    await seedAll();

    const workTypeRows = await db.pool.query<{ code: string }>(
      `SELECT code FROM work_type`,
    );
    const workTypeCodes = workTypeRows.rows.map((row) => row.code);
    expect(new Set(workTypeCodes).size).toBe(workTypeCodes.length);

    const dodRows = await db.pool.query<{ work_type_code: string }>(
      `SELECT work_type_code FROM dod_template`,
    );
    const dodWorkTypeCodes = dodRows.rows.map((row) => row.work_type_code);
    expect(dodWorkTypeCodes.every((code) => workTypeCodes.includes(code))).toBe(true);

    const roleRows = await db.pool.query<{ code: string }>(
      `SELECT code FROM role`,
    );
    const roleCodes = roleRows.rows.map((row) => row.code).sort();
    expect(roleCodes).toEqual([...ROLE_CODES].sort());

    const permissionRows = await db.pool.query<{ code: string }>(
      `SELECT code FROM permission`,
    );
    const permissionCodes = permissionRows.rows.map((row) => row.code);
    expect(permissionCodes).toEqual(expect.arrayContaining(['task.evidence', 'task.progress']));

    const suggestionRows = await db.pool.query<{ code: string }>(
      `SELECT code FROM suggestion_rule`,
    );
    const suggestionCodes = suggestionRows.rows.map((row) => row.code);
    expect(new Set(suggestionCodes).size).toBe(suggestionCodes.length);
  });

  it('连续调用第二遍所有表行数不变（幂等）', async () => {
    await seedAll();
    const first = await captureCounts();

    await seedAll();
    const second = await captureCounts();

    expect(second).toEqual(first);
  });

  it('index/kpi-roles/suggestion-rules 的导出与 seed-data 同一引用', () => {
    expect(seedRoles).toBe(seedData.seedRoles);
    expect(seedWorkTypes).toBe(seedData.seedWorkTypes);
    expect(seedParams).toBe(seedData.seedParams);
    expect(seedKpiRoles).toBe(seedData.seedKpiRoles);
    expect(seedDodTemplates).toBe(seedData.seedDodTemplates);
    expect(seedNotificationTemplates).toBe(seedData.seedNotificationTemplates);
    expect(seedSuggestionRules).toBe(seedData.seedSuggestionRules);

    expect(kpiRoles.seedKpiRoles).toBe(seedData.seedKpiRoles);
    expect(suggestionRules.seedSuggestionRules).toBe(seedData.seedSuggestionRules);
  });
});
