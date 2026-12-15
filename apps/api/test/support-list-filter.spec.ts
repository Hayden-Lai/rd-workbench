import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow { id: number }
interface Item { id: number; ticketNo: string; customer: string; priority: string; tier: string; status: string; submitterId: number; submitterName?: string }
interface ListBody { items: Item[]; total: number }

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;
const ids: Record<string, number> = {};
const tickets: Record<string, { id: number; ticketNo: string }> = {};

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return 'rdw_session=' + token;
}
async function inject(method: 'GET' | 'POST', url: string, who: string, payload?: unknown) {
  return fastify.inject({ method, url, headers: { cookie: cookie(ids[who]!, who), ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}), ...(payload !== undefined ? { 'content-type': 'application/json' } : {}) }, ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}) });
}
async function seedRole(code: string, scope: string): Promise<number> {
  const r = await db.pool.query<IdRow>("INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active) VALUES ($1, $1, '', $2, true, false, true) RETURNING id", [code, scope]);
  return r.rows[0]!.id;
}
async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query('INSERT INTO role_permission (role_id, permission_id) SELECT $1, id FROM permission WHERE code = $2 ON CONFLICT DO NOTHING', [roleId, code]);
}
async function insertUser(username: string, roleId: number, orgUnitId: number): Promise<number> {
  const r = await db.pool.query<IdRow>("INSERT INTO app_user (username, display_name, password_hash, status, primary_role_id, org_unit_id, token_version) VALUES ($1, $2, 'hash', 'active', $3, $4, 0) RETURNING id", [username, username + '_name', roleId, orgUnitId]);
  const id = r.rows[0]!.id;
  await db.pool.query('INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)', [id, roleId]);
  return id;
}
async function createTicket(who: string, t: { customer: string; model?: string; issue?: string; priority?: string; tier?: string }) {
  const res = await inject('POST', '/api/support/tickets', who, { customer: t.customer, model: t.model ?? 'M1', fw_version: '1.0.0', issue: t.issue ?? '设备无法启动', repro: '上电后无反应', expected_at: '2026-12-20T10:00:00+08:00', contact: '张三', priority: t.priority ?? 'P1', tier: t.tier ?? 'S2' });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number; ticketNo: string }>();
}
async function list(who: string, query = ''): Promise<ListBody> {
  const res = await inject('GET', '/api/support/tickets?pageSize=100' + (query ? '&' + query : ''), who);
  expect(res.statusCode).toBe(200);
  return res.json<ListBody>();
}
const idset = (b: ListBody) => b.items.map((i) => Number(i.id)).sort((x, y) => x - y);
const T = (k: string) => tickets[k]!.id;

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
  for (const code of ['support.create', 'support.view', 'support.claim']) {
    await db.pool.query('INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING', [code]);
  }
  const salesRole = await seedRole('sales_ops', 'related');
  const bossRole = await seedRole('boss', 'all');
  const engineerRole = await seedRole('engineer', 'self');
  for (const r of [salesRole, bossRole, engineerRole]) await grant(r, 'support.view');
  await grant(salesRole, 'support.create');
  await grant(bossRole, 'support.create');
  await grant(engineerRole, 'support.claim');
  const team = await db.pool.query<IdRow>("INSERT INTO org_unit (type, name) VALUES ('team', '筛选团队') RETURNING id");
  const teamId = team.rows[0]!.id;
  for (const [u, r] of [['flt_sales_a', salesRole], ['flt_sales_b', salesRole], ['flt_boss', bossRole], ['flt_eng', engineerRole]] as const) ids[u] = await insertUser(u, r, teamId);
  tickets.a1 = await createTicket('flt_sales_a', { customer: '客户甲', model: 'K1', issue: '偶发重启', priority: 'P1', tier: 'S1' });
  tickets.a2 = await createTicket('flt_sales_a', { customer: '客户乙', model: 'K2', issue: '无法开机', priority: 'P2', tier: 'S2' });
  tickets.b1 = await createTicket('flt_sales_b', { customer: '客户甲', model: 'K1', issue: '偶发重启', priority: 'P1', tier: 'S1' });
  tickets.b2 = await createTicket('flt_sales_b', { customer: '折扣50%客户', model: 'X_1', issue: '黑屏', priority: 'P3', tier: 'S2L' });
}, 120000);
afterAll(async () => { await app?.close(); await db?.drop(); }, 120000);

describe('support list filter', () => {
  it('keyword 命中客户名', async () => {
    const b = await list('flt_boss', 'keyword=' + encodeURIComponent('客户乙'));
    expect(idset(b)).toEqual([T('a2')]);
  });
  it('keyword 命中型号', async () => {
    const b = await list('flt_boss', 'keyword=K2');
    expect(idset(b)).toEqual([T('a2')]);
  });
  it('keyword 命中问题描述', async () => {
    const b = await list('flt_boss', 'keyword=' + encodeURIComponent('无法开机'));
    expect(idset(b)).toEqual([T('a2')]);
  });
  it('keyword 命中单号', async () => {
    const b = await list('flt_boss', 'keyword=' + encodeURIComponent(tickets.b1!.ticketNo));
    expect(idset(b)).toEqual([T('b1')]);
  });
  it('keyword 中的 % 按字面匹配，不当通配符', async () => {
    const b = await list('flt_boss', 'keyword=' + encodeURIComponent('50%'));
    expect(idset(b)).toEqual([T('b2')]);
    const all = await list('flt_boss', 'keyword=%25');
    expect(idset(all)).toEqual([T('b2')]);
  });
  it('keyword 中的 _ 按字面匹配，不当通配符', async () => {
    const b = await list('flt_boss', 'keyword=' + encodeURIComponent('X_1'));
    expect(idset(b)).toEqual([T('b2')]);
    const none = await list('flt_boss', 'keyword=' + encodeURIComponent('X91'));
    expect(idset(none)).toEqual([]);
  });
  it('priority 筛选', async () => {
    const b = await list('flt_boss', 'priority=P1');
    expect(idset(b)).toEqual([T('a1'), T('b1')].sort((x, y) => x - y));
    expect(b.total).toBe(2);
  });
  it('tier 筛选（含 S2L 与小写 project 归一）', async () => {
    const b = await list('flt_boss', 'tier=S2L');
    expect(idset(b)).toEqual([T('b2')]);
    const s2 = await list('flt_boss', 'tier=S2');
    expect(idset(s2)).toEqual([T('a2')]);
  });
  it('status 筛选', async () => {
    const b = await list('flt_boss', 'status=pending_evaluation');
    expect(b.total).toBe(4);
    const c = await list('flt_boss', 'status=closed');
    expect(c.total).toBe(0);
  });
  it('组合筛选 keyword + priority + tier', async () => {
    const b = await list('flt_boss', 'keyword=' + encodeURIComponent('客户甲') + '&priority=P1&tier=S1');
    expect(idset(b)).toEqual([T('a1'), T('b1')].sort((x, y) => x - y));
    const none = await list('flt_boss', 'keyword=' + encodeURIComponent('客户甲') + '&priority=P3');
    expect(idset(none)).toEqual([]);
  });
  it('非法 priority / tier 返回 400', async () => {
    expect((await inject('GET', '/api/support/tickets?priority=P9', 'flt_boss')).statusCode).toBe(400);
    expect((await inject('GET', '/api/support/tickets?tier=S9', 'flt_boss')).statusCode).toBe(400);
  });
  it('列表返回提交人姓名 submitterName', async () => {
    const b = await list('flt_boss', 'keyword=' + encodeURIComponent('客户乙'));
    expect(b.items[0]?.submitterName).toBe('flt_sales_a_name');
  });
  it('scope=mine 只看自己提交的单，scope=all 按数据范围', async () => {
    const mine = await list('flt_boss', 'scope=mine');
    expect(mine.total).toBe(0);
    const aMine = await list('flt_sales_a', 'scope=mine');
    expect(idset(aMine)).toEqual([T('a1'), T('a2')].sort((x, y) => x - y));
  });

  describe('筛选与数据范围叠加', () => {
    it('销售 A 用 keyword/priority/tier 筛选时看不到销售 B 匹配条件的单', async () => {
      for (const q of ['keyword=' + encodeURIComponent('客户甲'), 'priority=P1', 'tier=S1', 'keyword=' + encodeURIComponent('客户甲') + '&priority=P1&tier=S1', 'scope=all&priority=P1']) {
        const b = await list('flt_sales_a', q);
        expect(idset(b), q).toEqual([T('a1')]);
        expect(b.total, q).toBe(1);
      }
      const b2 = await list('flt_sales_a', 'keyword=' + encodeURIComponent('50%'));
      expect(idset(b2)).toEqual([]);
    });
    it('BOSS 同样筛选能看到两位销售的单', async () => {
      const b = await list('flt_boss', 'priority=P1');
      expect(idset(b)).toEqual([T('a1'), T('b1')].sort((x, y) => x - y));
    });
    it('有 support.claim 的工程师能看到问题池里未领取的单，筛选照常生效', async () => {
      const b = await list('flt_eng', 'priority=P1');
      expect(idset(b)).toEqual([T('a1'), T('b1')].sort((x, y) => x - y));
    });
    it('工程师领取后能看到自己处理的单，且筛选生效', async () => {
      await db.pool.query("UPDATE support_ticket SET assignee_id = $1, status = 'CLAIMED' WHERE id = $2", [ids.flt_eng, T('b1')]);
      const b = await list('flt_eng', 'priority=P1');
      expect(idset(b)).toEqual([T('a1'), T('b1')].sort((x, y) => x - y));
      const other = await list('flt_eng', 'priority=P3');
      expect(idset(other)).toEqual([T('b2')]);
    });
    it('只有 support.view、没有 claim/evaluate/review 的用户看不到范围外的单，筛选也不能绕过', async () => {
      const viewerRole = await seedRole('flt_viewer_role', 'self');
      await grant(viewerRole, 'support.view');
      const team = await db.pool.query<IdRow>("SELECT id FROM org_unit WHERE name = '筛选团队'");
      ids.flt_viewer = await insertUser('flt_viewer', viewerRole, team.rows[0]!.id);
      for (const q of ['', 'priority=P1', 'keyword=' + encodeURIComponent('客户甲'), 'tier=S1', 'scope=all&priority=P1']) {
        const b = await list('flt_viewer', q);
        expect(idset(b), q).toEqual([]);
        expect(b.total, q).toBe(0);
      }
    });
    it('别人已领取的单，范围外且无关联的工程师看不到', async () => {
      await db.pool.query("UPDATE support_ticket SET assignee_id = $1, status = 'CLAIMED' WHERE id = $2", [ids.flt_boss, T('a1')]);
      const b = await list('flt_eng', 'priority=P1');
      expect(idset(b)).toEqual([T('b1')]);
    });
  });
});
