# PRJ-08 第 0 轮 backend 原始回复（2026-12-15 18:31:44 北京时间）

```json
{"status":"DONE","files":["/workspace/projects/rd-diag/demo_projects.mjs","/workspace/projects/rd-diag/demo_seed.mjs"],"needs":[],"concerns":["第 3 步暂停接口路径按任务卡要求使用 POST /projects/:id/pause，但 docs/api/paths/projects.yaml 中未定义该接口，因此预期会返回 404/405，脚本只打印不报错。","project_status_log 的 from_status 字段在迁移 0021 中定义为 not null，任务卡说可空则空，但迁移明确 not null，因此插入时 from_status 使用 'active'（与 to_status 相同）以避免违反约束。"],"self_review":"对照 DoD：1) demo_projects.mjs 为 ESM，使用 createRequire 加载 pg，零新依赖；2) 幂等：按 name 判重，UPDATE 仅针对 project_id IS NULL、predecessor_task_id IS NULL、deliverables 全 false 的行；3) SQL 全部参数化；4) 登录失败退出码 1，数据库事务失败 rollback 并退出码 1，其他失败仅打印；5) demo_seed.mjs 仅在指定位置追加调用，其余代码未改动；6) 不删除或覆盖已有数据；7) 密码与 demo_seed.mjs 一致。"}
```
<<<FILE path="/workspace/projects/rd-diag/demo_projects.mjs">>>
// 演示数据脚本：把任务标题前缀对应的 4 个真实项目建出来，并把已有任务挂进项目。
// 用法：node demo_projects.mjs [apiBase]   默认 http://127.0.0.1:3000/api
// 可选环境变量 DEMO_DATABASE_URL：提供时执行数据库部分（挂任务、补成员、前置任务、交付物、状态日志）。
const API = process.argv[2] || 'http://127.0.0.1:3000/api';
const PW = 'Demo@123';
const jars = {};
const log = [];
function note(s) { console.log(s); log.push(s); }
async function call(who, method, path, body) {
  const h = { 'content-type': 'application/json' };
  if (jars[who]) h.cookie = jars[who];
  if (method !== 'GET') h['x-requested-with'] = 'rdw';
  const r = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) jars[who] = sc.split(';')[0];
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, ok: r.ok, data, text };
}
async function must(label, who, method, path, body, ok) {
  const r = await call(who, method, path, body);
  const good = ok ? ok.includes(r.status) : r.ok;
  note((good ? 'OK   ' : 'FAIL ') + label + ' [' + who + ' ' + method + ' ' + path + '] ' + r.status + (good ? '' : ' ' + r.text.slice(0, 200)));
  return r;
}
const items = (d) => Array.isArray(d) ? d : (d?.items ?? []);

const PROJECTS = [
  {
    name: 'RK3588 BSP 升级',
    pm: '吴晓东',
    members: ['郑雅琴', '孙浩然', '马丽华'],
    difficulty: 'L',
    priority: 'P1',
    description: 'RK3588 平台 Linux 6.1 内核与 U-Boot 升级，完成外设驱动适配、稳定性验证与量产交付文档。',
    deliverables: [
      'Linux 6.1 内核基线移植完成',
      'U-Boot 启动流程适配',
      '外设驱动（PCIe/USB3/HDMI）适配通过',
      '72 小时稳定性测试报告',
      '量产烧录与交付文档',
    ],
  },
  {
    name: '工控主板定制',
    pm: '陈志强',
    members: ['刘思雨', '黄俊杰'],
    difficulty: 'M',
    priority: 'P1',
    description: '为工业客户定制 IPC-A210 工控主板，完成硬件方案、BIOS 配置与串口/CAN 稳定性验证。',
    deliverables: [
      '客户需求与硬件方案确认',
      '底板原理图评审闭环',
      'BIOS 启动项配置工具',
      '串口与 CAN 72 小时老化通过',
    ],
  },
  {
    name: 'Wiki 文档重构',
    pm: '黄俊杰',
    members: ['孙浩然'],
    difficulty: 'S',
    priority: 'P2',
    description: '重构开发板 Wiki 的信息架构、导航与快速上手教程，提升客户自助解决率。',
    deliverables: [
      '文档盘点与目录规划',
      '信息架构与导航重构',
      '快速上手教程重写',
    ],
  },
  {
    name: '边缘网关驱动适配',
    pm: '孙浩然',
    members: ['马丽华', '刘思雨'],
    difficulty: 'M',
    priority: 'P0',
    description: 'GW-100 边缘网关 4G 模组、看门狗与工业总线驱动适配，保障现场长期稳定在线。',
    deliverables: [
      '看门狗驱动修复',
      '4G 模组掉线自动重连',
      'Modbus 与 CAN 驱动适配',
    ],
  },
];

const PREFIXES = {
  'RK3588 BSP 升级': '【RK3588 BSP 升级】',
  '工控主板定制': '【工控主板定制】',
  'Wiki 文档重构': '【Wiki 文档重构】',
  '边缘网关驱动适配': '【边缘网关驱动适配】',
};

async function main() {
  const login = await call('hw_manager', 'POST', '/auth/login', { username: 'hw_manager', password: PW });
  if (!login.ok) {
    note('FAIL 登录 hw_manager ' + login.status + ' ' + login.text.slice(0, 200));
    process.exit(1);
  }
  note('OK   登录 hw_manager');

  const options = items((await call('hw_manager', 'GET', '/projects/member-options')).data);
  const nameToId = {};
  for (const o of options) nameToId[o.display_name] = o.id;
  note('成员选项 ' + options.length + ' 人');

  const existing = items((await call('hw_manager', 'GET', '/projects')).data);
  const existingByName = {};
  for (const p of existing) existingByName[p.name] = p;

  const createdProjects = [];
  for (const spec of PROJECTS) {
    if (existingByName[spec.name]) {
      note('SKIP 项目已存在 ' + spec.name + ' id=' + existingByName[spec.name].id);
      createdProjects.push(existingByName[spec.name]);
      continue;
    }
    const pmId = nameToId[spec.pm];
    if (!pmId) {
      note('FAIL 找不到 PM ' + spec.pm + '，跳过项目 ' + spec.name);
      continue;
    }
    const memberIds = [];
    for (const m of spec.members) {
      const id = nameToId[m];
      if (!id) {
        note('FAIL 找不到成员 ' + m + '，跳过该成员（项目 ' + spec.name + '）');
        continue;
      }
      memberIds.push(id);
    }
    const body = {
      name: spec.name,
      pm_id: pmId,
      member_ids: memberIds,
      difficulty: spec.difficulty,
      priority: spec.priority,
      description: spec.description,
      deliverables: spec.deliverables,
    };
    const r = await must('创建项目 ' + spec.name, 'hw_manager', 'POST', '/projects', body, [201]);
    if (r.ok && r.data?.id) {
      createdProjects.push(r.data);
    } else {
      note('FAIL 创建项目 ' + spec.name + ' 未成功，后续数据库步骤将跳过该项目');
    }
  }

  const projectByName = {};
  for (const p of createdProjects) projectByName[p.name] = p;

  if (process.env.DEMO_DATABASE_URL) {
    const { createRequire } = await import('node:module');
    const Pg = createRequire(process.env.DEMO_PG_FROM || (process.cwd() + '/package.json'))('pg');
    const c = new Pg.Client({ connectionString: process.env.DEMO_DATABASE_URL });
    await c.connect();
    try {
      await c.query('begin');

      // a. 按 name 查项目 id
      const dbProjects = {};
      for (const spec of PROJECTS) {
        const rows = (await c.query('select id from project where name = $1 and deleted_at is null', [spec.name])).rows;
        if (rows[0]) dbProjects[spec.name] = Number(rows[0].id);
      }

      // b. 按前缀挂任务
      const taskCounts = {};
      for (const spec of PROJECTS) {
        const pid = dbProjects[spec.name];
        if (!pid) {
          note('SKIP 数据库未找到项目 ' + spec.name + '，跳过挂任务');
          continue;
        }
        const prefix = PREFIXES[spec.name];
        const upd = await c.query('update task set project_id = $1 where title like $2 || \'%\' and project_id is null', [pid, prefix]);
        taskCounts[spec.name] = upd.rowCount;
        note('挂任务 ' + spec.name + ' ' + upd.rowCount + ' 条');
      }

      // c. 把任务负责人补成项目成员
      for (const spec of PROJECTS) {
        const pid = dbProjects[spec.name];
        if (!pid) continue;
        const rows = (await c.query(
          'select distinct t.owner_id from task t where t.project_id = $1 and t.owner_id is not null and not exists (select 1 from project_member pm where pm.project_id = t.project_id and pm.user_id = t.owner_id) and t.owner_id <> (select p.pm_id from project p where p.id = $1)',
          [pid],
        )).rows;
        for (const row of rows) {
          await c.query(
            'insert into project_member (project_id, user_id, member_role) values ($1, $2, \'member\') on conflict (project_id, user_id) do nothing',
            [pid, Number(row.owner_id)],
          );
          note('补项目成员 project=' + spec.name + ' user_id=' + row.owner_id);
        }
      }

      // d. 前置任务（FS）
      const bspPid = dbProjects['RK3588 BSP 升级'];
      if (bspPid) {
        const kernelRows = (await c.query(
          'select id from task where project_id = $1 and title = $2 and deleted_at is null',
          [bspPid, '【RK3588 BSP 升级】RK3588 Linux 6.1 内核基线移植'],
        )).rows;
        const kernelId = kernelRows[0] ? Number(kernelRows[0].id) : null;
        if (!kernelId) {
          note('SKIP 未找到内核基线移植任务，跳过前置任务设置');
        } else {
          const ubootRows = (await c.query(
            'select id from task where project_id = $1 and title = $2 and predecessor_task_id is null and deleted_at is null',
            [bspPid, '【RK3588 BSP 升级】U-Boot 启动流程梳理与适配'],
          )).rows;
          if (ubootRows[0]) {
            await c.query('update task set predecessor_task_id = $1, predecessor_lag_days = 0 where id = $2 and predecessor_task_id is null', [kernelId, Number(ubootRows[0].id)]);
            note('前置任务 U-Boot 启动流程梳理与适配 → 内核基线移植 lag=0');
          } else {
            note('SKIP 未找到 U-Boot 启动流程梳理与适配任务或已有前置');
          }
          const driveRows = (await c.query(
            'select id, title from task where project_id = $1 and title like $2 and title <> $3 and predecessor_task_id is null and deleted_at is null',
            [bspPid, '【RK3588 BSP 升级】%驱动%', '【RK3588 BSP 升级】U-Boot 启动流程梳理与适配'],
          )).rows;
          for (const row of driveRows) {
            await c.query('update task set predecessor_task_id = $1, predecessor_lag_days = 1 where id = $2 and predecessor_task_id is null', [kernelId, Number(row.id)]);
            note('前置任务 ' + row.title + ' → 内核基线移植 lag=1');
          }
        }
      }

      // e. 交付物勾选
      const deliverablePlans = [
        { name: 'RK3588 BSP 升级', count: 2 },
        { name: '工控主板定制', count: 2 },
      ];
      for (const plan of deliverablePlans) {
        const pid = dbProjects[plan.name];
        if (!pid) continue;
        const rows = (await c.query('select id, deliverables from project where id = $1 and deleted_at is null', [pid])).rows;
        if (!rows[0]) continue;
        const deliverables = typeof rows[0].deliverables === 'string' ? JSON.parse(rows[0].deliverables || '[]') : (rows[0].deliverables || []);
        if (!Array.isArray(deliverables) || deliverables.length === 0) continue;
        const allFalse = deliverables.every((d) => !d || d.done !== true);
        if (!allFalse) {
          note('SKIP 交付物已有勾选，项目 ' + plan.name);
          continue;
        }
        const updated = deliverables.map((d, idx) => {
          if (idx < plan.count) {
            return { ...(typeof d === 'object' && d !== null ? d : { text: String(d) }), done: true };
          }
          return typeof d === 'object' && d !== null ? d : { text: String(d), done: false };
        });
        await c.query('update project set deliverables = $1::jsonb where id = $2', [JSON.stringify(updated), pid]);
        note('交付物勾选 ' + plan.name + ' 前 ' + plan.count + ' 条');
      }

      // f. 项目状态日志
      const statusLogTable = (await c.query("select to_regclass('project_status_log') as t")).rows[0]?.t;
      if (statusLogTable) {
        const managerRows = (await c.query('select id from app_user where username = $1', ['hw_manager'])).rows;
        const managerId = managerRows[0] ? Number(managerRows[0].id) : null;
        for (const spec of PROJECTS) {
          const pid = dbProjects[spec.name];
          if (!pid) continue;
          const logRows = (await c.query('select 1 from project_status_log where project_id = $1 limit 1', [pid])).rows;
          if (logRows.length > 0) continue;
          if (!managerId) {
            note('SKIP 状态日志：找不到 hw_manager 用户，项目 ' + spec.name);
            continue;
          }
          // 迁移 0021 中 from_status 为 not null，因此用 active 作为初始状态。
          await c.query(
            'insert into project_status_log (project_id, from_status, to_status, reason, actor_id) values ($1, $2, $3, $4, $5)',
            [pid, 'active', 'active', '演示数据初始化', managerId],
          );
          note('状态日志 ' + spec.name);
        }
      } else {
        note('SKIP project_status_log 表不存在，跳过状态日志');
      }

      await c.query('commit');
    } catch (e) {
      await c.query('rollback').catch(() => {});
      console.error('数据库事务失败', e.message);
      await c.end();
      process.exit(1);
    }
    await c.end();
  } else {
    note('未提供 DEMO_DATABASE_URL，跳过数据库部分（挂任务、补成员、前置任务、交付物、状态日志）');
  }

  // 第 3 步：尝试暂停 Wiki 文档重构（接口可能未上线，404/405/422 只打印）
  const wiki = projectByName['Wiki 文档重构'];
  if (wiki && wiki.id) {
    if (wiki.status === 'paused') {
      note('SKIP Wiki 文档重构已是 paused');
    } else {
      const pmName = PROJECTS.find((p) => p.name === 'Wiki 文档重构')?.pm;
      const pmUsername = { '黄俊杰': 'hw_eng3' }[pmName];
      if (pmUsername) {
        const pmLogin = await call(pmUsername, 'POST', '/auth/login', { username: pmUsername, password: PW });
        if (pmLogin.ok) {
          const r = await call(pmUsername, 'POST', '/projects/' + wiki.id + '/pause', { reason: '等待客户确认新版文档范围' });
          if ([404, 405, 422].includes(r.status)) {
            note('SKIP 暂停接口未上线或不可用 ' + r.status + ' ' + r.text.slice(0, 120));
          } else if (r.ok) {
            note('OK   暂停 Wiki 文档重构');
          } else {
            note('FAIL 暂停 Wiki 文档重构 ' + r.status + ' ' + r.text.slice(0, 200));
          }
        } else {
          note('FAIL 登录 PM ' + pmUsername + ' ' + pmLogin.status);
        }
      } else {
        note('SKIP 未找到 Wiki 文档重构 PM 账号，跳过暂停');
      }
    }
  }

  // 汇总
  note('===== 汇总 =====');
  for (const spec of PROJECTS) {
    const p = projectByName[spec.name];
    const pid = p?.id ?? '?';
    const code = p?.code ?? '?';
    const taskCount = taskCounts?.[spec.name] ?? '?';
    const memberCount = p?.member_count ?? '?';
    note(spec.name + ' id=' + pid + ' code=' + code + ' 任务数=' + taskCount + ' 成员数=' + memberCount);
  }
}

main().catch((e) => { console.error('脚本异常', e); process.exit(1); });
<<<END>>>
<<<FILE path="/workspace/projects/rd-diag/demo_seed.mjs">>>
// 演示数据脚本（造数据工具，非业务代码）。只新增，不清空不删除。
// 用法：node demo_seed.mjs [baseUrl]   默认 http://127.0.0.1:3000/api
const API = process.argv[2] || 'http://127.0.0.1:3000/api';
const PW = 'Demo@123';
const jars = {}; const log = [];
function note(s) { console.log(s); log.push(s); }
async function call(who, method, path, body) {
  const h = { 'content-type': 'application/json' };
  if (jars[who]) h.cookie = jars[who];
  if (method !== 'GET') h['x-requested-with'] = 'rdw';
  const r = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) jars[who] = sc.split(';')[0];
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, ok: r.ok, data, text };
}
async function must(label, who, method, path, body, ok) {
  const r = await call(who, method, path, body);
  const good = ok ? ok.includes(r.status) : r.ok;
  note((good ? 'OK   ' : 'FAIL ') + label + ' [' + who + ' ' + method + ' ' + path + '] ' + r.status + (good ? '' : ' ' + r.text.slice(0, 200)));
  return r;
}
const items = (d) => Array.isArray(d) ? d : (d?.items ?? []);
const DOD = [{ name: '完成实现与自测', criteria: '功能符合需求并通过自测', evidence: '提交代码链接、测试记录或文档链接' }];
const EV = '已按 DoD 完成开发与自测：代码已合入对应分支，附提交记录与测试报告链接，覆盖正常流程与异常场景，联调通过，文档已同步更新，申请验收。';

const GROUPS = [
  { name: '嵌入式软件组', leader: ['hw_leader1', '林建华'], members: [['hw_eng1', '陈志强'], ['hw_eng2', '刘思雨'], ['hw_eng3', '黄俊杰']] },
  { name: '硬件与BSP组', leader: ['hw_leader2', '周文博'], members: [['hw_eng4', '吴晓东'], ['hw_eng5', '郑雅琴'], ['hw_eng6', '孙浩然'], ['hw_eng7', '马丽华']] },
];
const SALES = ['hw_sales', '何晓琳'];
const MANAGER = ['hw_manager', '许国栋'];

async function main() {
  await must('BOSS 登录', 'boss', 'POST', '/auth/login', { username: 'demo_boss', password: PW });
  const users = items((await call('boss', 'GET', '/users?pageSize=100')).data);
  if (users.some(u => u.username === 'hw_eng1')) { note('已存在 hw_eng1，演示数据疑似已灌入，停止以避免重复。'); return; }
  const roles = items((await call('boss', 'GET', '/roles?pageSize=100')).data); const roleId = {};
  for (const r of roles) roleId[r.code] = r.id;
  const team = await must('创建团队 研发部', 'boss', 'POST', '/org-units', { type: 'team', name: '研发部' }, [200, 201]);
  const teamId = team.data?.id;
  const uid = {};
  async function mkUser(username, name, role, orgId) {
    const r = await must('创建用户 ' + username + ' ' + name, 'boss', 'POST', '/users', { username, display_name: name, password: PW, primary_role_id: roleId[role], ...(orgId ? { org_unit_id: orgId } : {}) }, [200, 201]);
    uid[username] = r.data?.id;
  }
  await mkUser(MANAGER[0], MANAGER[1], 'manager', teamId);
  await mkUser(SALES[0], SALES[1], 'sales_ops');
  for (const g of GROUPS) {
    const gr = await must('创建组 ' + g.name, 'boss', 'POST', '/org-units', { type: 'group', name: g.name, parent_id: teamId }, [200, 201]);
    g.id = gr.data?.id;
    await mkUser(g.leader[0], g.leader[1], 'group_leader', g.id);
    for (const m of g.members) await mkUser(m[0], m[1], 'engineer', g.id);
  }
  for (const u of [MANAGER[0], SALES[0], ...GROUPS.flatMap(g => [g.leader[0], ...g.members.map(m => m[0])])]) {
    const lg = await call(u, 'POST', '/auth/login', { username: u, password: PW });
    if (!lg.ok) { note('FAIL 登录 ' + u + ' ' + lg.status); continue; }
    if (lg.data?.user?.mustChangePassword) {
      const tmp = 'Tmp' + Math.random().toString(36).slice(2, 8) + '9';
      await must('首登改密(临时) ' + u, u, 'POST', '/auth/change-password', { oldPassword: PW, newPassword: tmp }, [200, 204]);
      await call(u, 'POST', '/auth/login', { username: u, password: tmp });
      await must('改回 Demo@123 ' + u, u, 'POST', '/auth/change-password', { oldPassword: tmp, newPassword: PW }, [200, 204]);
    }
    const again = await call(u, 'POST', '/auth/login', { username: u, password: PW });
    note((again.ok && !again.data?.user?.mustChangePassword ? 'OK   ' : 'FAIL ') + '账号可用 ' + u + ' ' + again.status + ' mustChange=' + again.data?.user?.mustChangePassword);
  }
  const mgr = MANAGER[0];
  await must('创建期间 2026-11', 'boss', 'POST', '/periods', { month: '2026-11' }, [200, 201]);
  const periods = {};
  for (const m of ['2026-11', '2026-12']) { const p = await call('boss', 'GET', '/periods/' + m); periods[m] = p.data?.id; }
  note('期间 ' + JSON.stringify(periods));

  const P = { bsp: '【RK3588 BSP 升级】', ipc: '【工控主板定制】', wiki: '【Wiki 文档重构】', gw: '【边缘网关驱动适配】' };
  const engs = ['hw_eng1', 'hw_eng2', 'hw_eng3', 'hw_eng4', 'hw_eng5', 'hw_eng6', 'hw_eng7', 'hw_leader1', 'hw_leader2'];
  const created = [];
  async function mkTask(t) {
    const body = { title: t.title, category: t.cat, work_type_code: t.wt, priority: t.pri || 'P2', owner_id: uid[t.owner], start_date: t.start, due_date: t.due, plan_days: t.days, dod: DOD, is_cross_month: !!t.allocs };
    if (t.allocs) body.month_allocs = t.allocs;
    const who = t.by || mgr;
    const r = await must('建任务 ' + t.title, who, 'POST', '/tasks', body, [201]);
    const task = { ...t, id: r.data?.id }; created.push(task); return task;
  }
  async function tr(task, who, to, reason) { return must('任务 ' + task.title + ' → ' + to, who, 'POST', '/tasks/' + task.id + '/transition', reason ? { to, reason } : { to }); }
  async function lockPlans(month, owners) {
    for (const o of owners) await must('确认计划 ' + o + ' ' + month, o, 'POST', '/plans/my/confirm', { month });
    const tp = await call(mgr, 'GET', '/plans/team?month=' + month);
    for (const p of items(tp.data)) {
      const u = p.user_id ?? p.userId;
      if (!owners.some(o => uid[o] === u)) continue;
      await must('锁定计划 ' + (p.display_name ?? p.userName ?? u) + ' ' + month, mgr, 'POST', '/plans/team/' + p.id + '/lock', {});
    }
  }
  async function run(task, target) {
    // target: todo | active | blocked | pending | accepted | rejected | rejected_redo
    if (target === 'draft') return;
    await tr(task, task.owner, 'todo');
    if (target === 'todo') return;
    await tr(task, task.owner, 'active');
    if (target === 'active') return;
    if (target === 'blocked') { await must('阻塞 ' + task.title, task.owner, 'POST', '/tasks/' + task.id + '/block', { reason: task.blockReason || '等待硬件样板或客户确认，暂无法继续', follow_up_date: task.follow || '2026-12-20' }); return; }
    await must('提交证据 ' + task.title, task.owner, 'POST', '/tasks/' + task.id + '/evidence', { text: EV }, [200, 201]);
    if (target === 'pending') return;
    if (target === 'accepted') { await must('验收通过 ' + task.title, mgr, 'POST', '/acceptance/' + task.id + '/accept', {}); return; }
    await must('验收退回 ' + task.title, mgr, 'POST', '/acceptance/' + task.id + '/reject', { reason: task.rejectReason || '测试覆盖不足，请补充异常场景测试记录后重新提交' });
    // 退回后任务已回到 active，无需再流转
  }

  // ===== 上个月 2026-11 =====
  const nov = [
    { title: P.bsp + 'RK3588 Linux 6.1 内核基线移植', cat: 'A', wt: 'A_L', owner: 'hw_eng4', start: '2026-11-02', due: '2026-11-20', days: 8, target: 'accepted' },
    { title: P.bsp + 'U-Boot 启动流程梳理与适配', cat: 'A', wt: 'A_M', owner: 'hw_eng5', start: '2026-11-03', due: '2026-11-18', days: 5, target: 'accepted' },
    { title: P.ipc + '客户需求评审与硬件方案确认', cat: 'A', wt: 'A_M', owner: 'hw_eng1', start: '2026-11-02', due: '2026-11-13', days: 4, target: 'accepted' },
    { title: P.ipc + '底板原理图评审问题闭环', cat: 'A', wt: 'A_S', owner: 'hw_eng2', start: '2026-11-05', due: '2026-11-19', days: 3, target: 'accepted' },
    { title: P.wiki + 'Wiki 现有文档盘点与目录规划', cat: 'C', wt: 'C_WIKI', owner: 'hw_eng3', start: '2026-11-09', due: '2026-11-25', days: 4, target: 'accepted' },
    { title: P.ipc + '定制主板 BIOS 启动项配置工具', cat: 'A', wt: 'A_S', owner: 'hw_eng3', start: '2026-11-10', due: '2026-11-24', days: 3, target: 'accepted' },
    { title: P.gw + '网关看门狗驱动修复', cat: 'A', wt: 'A_S', owner: 'hw_eng7', start: '2026-11-06', due: '2026-11-22', days: 3, target: 'accepted' },
    { title: P.ipc + '嵌入式软件组 11 月代码评审与规范整改', cat: 'A', wt: 'A_S', owner: 'hw_leader1', start: '2026-11-03', due: '2026-11-28', days: 3, target: 'accepted' },
    { title: P.gw + '4G 模组驱动移植', cat: 'A', wt: 'A_M', owner: 'hw_eng6', start: '2026-11-04', due: '2026-11-21', days: 6, target: 'accepted' },
    { title: P.gw + '网关出厂测试脚本', cat: 'C', wt: 'C_TOOL', owner: 'hw_eng7', start: '2026-11-10', due: '2026-11-27', days: 3, target: 'accepted' },
    { title: P.bsp + 'BSP 升级操作教程', cat: 'C', wt: 'C_TUTORIAL', owner: 'hw_leader2', start: '2026-11-11', due: '2026-11-28', days: 2, target: 'accepted' },
    { title: P.bsp + '硬件与BSP组 11 月版本基线整理', cat: 'A', wt: 'A_S', owner: 'hw_leader2', start: '2026-11-12', due: '2026-11-27', days: 2, target: 'accepted' },
    { title: P.ipc + '客户现场联调支持', cat: 'B', wt: 'B_S1', owner: 'hw_leader1', start: '2026-11-16', due: '2026-11-20', days: 1, target: 'accepted' },
    { title: P.wiki + '开发者社区答疑整理', cat: 'D', wt: 'D_COMMUNITY', owner: 'hw_eng3', start: '2026-11-17', due: '2026-11-30', days: 2, target: 'accepted' },
    { title: P.bsp + 'NPU 驱动版本升级验证', cat: 'A', wt: 'A_M', owner: 'hw_eng5', start: '2026-11-16', due: '2026-11-30', days: 4, target: 'rejected' },
  ];
  const novTasks = [];
  for (const t of nov) novTasks.push(await mkTask(t));
  await lockPlans('2026-11', engs);
  for (const t of novTasks) await run(t, t.target);
  // 上月任务是今天验收的，积分按验收月份计；把本次新建的 11 月任务验收时间回拨到 11 月底，并重新生成结算草稿
  if (process.env.DEMO_DATABASE_URL) {
    const { createRequire } = await import('node:module');
    const Pg = createRequire(process.env.DEMO_PG_FROM || (process.cwd() + '/package.json'))('pg');
    const c = new Pg.Client({ connectionString: process.env.DEMO_DATABASE_URL });
    await c.connect();
    const ids = novTasks.map(t => t.id).filter(Boolean);
    const u1 = await c.query("UPDATE acceptance SET decided_at = '2026-11-28 10:00:00+08' WHERE task_id = ANY($1::bigint[]) AND result IN ('pass','auto_pass')", [ids]);
    note('回拨 11 月验收时间 ' + u1.rowCount + ' 条');
    await c.end();
  } else {
    note('未提供 DEMO_DATABASE_URL，跳过 11 月验收时间回拨（上月积分会记到本月）');
  }
  await must('生成 11 月结算草稿', mgr, 'POST', '/settlement/draft', { periodId: periods['2026-11'] }, [200, 201]);
  const chk = await must('11 月结算发布前检查', mgr, 'GET', '/settlement/check?periodId=' + periods['2026-11']);
  note('检查结果 ' + JSON.stringify(chk.data).slice(0, 200));
  await must('发布 11 月结算', mgr, 'POST', '/settlement/publish', { periodId: periods['2026-11'] }, [200, 201]);

  // ===== 本月 2026-12 =====
  const dec = [
    { title: P.bsp + 'GPU/VPU 驱动升级与多媒体验证', cat: 'A', wt: 'A_L', owner: 'hw_eng4', start: '2026-12-01', due: '2026-12-22', days: 8, target: 'active', pri: 'P1' },
    { title: P.bsp + '设备树与电源管理修复', cat: 'A', wt: 'A_M', owner: 'hw_eng5', start: '2026-12-01', due: '2026-12-18', days: 5, target: 'accepted' },
    { title: P.bsp + 'eMMC/SD 启动兼容性测试', cat: 'C', wt: 'C_TEST', owner: 'hw_eng5', start: '2026-12-03', due: '2026-12-19', days: 3, target: 'pending' },
    { title: P.bsp + 'OTA 升级流程验证', cat: 'A', wt: 'A_M', owner: 'hw_eng6', start: '2026-12-07', due: '2026-12-24', days: 4, target: 'rejected' },
    { title: P.bsp + 'PCIe 3.0 NVMe 适配', cat: 'A', wt: 'A_M', owner: 'hw_eng7', start: '2026-12-20', due: '2027-01-15', days: 6, target: 'active', allocs: [{ month: '2026-12', plan_days: 3 }, { month: '2027-01', plan_days: 3 }] },
    { title: P.bsp + 'BSP 发布说明与升级指南', cat: 'C', wt: 'C_WIKI', owner: 'hw_leader2', start: '2026-12-14', due: '2026-12-30', days: 2, target: 'todo' },
    { title: P.ipc + '定制底板 Layout 评审', cat: 'A', wt: 'A_M', owner: 'hw_eng1', start: '2026-12-01', due: '2026-12-12', days: 4, target: 'accepted', pri: 'P1' },
    { title: P.ipc + '客户定制接口扩展板固件', cat: 'A', wt: 'A_L', owner: 'hw_eng1', start: '2026-12-08', due: '2026-12-29', days: 7, target: 'active' },
    { title: P.ipc + '宽温测试与报告', cat: 'C', wt: 'C_TEST', owner: 'hw_eng2', start: '2026-12-02', due: '2026-12-16', days: 3, target: 'accepted' },
    { title: P.ipc + 'RS485/CAN 通信协议适配', cat: 'A', wt: 'A_M', owner: 'hw_eng2', start: '2026-12-09', due: '2026-12-23', days: 5, target: 'blocked', blockReason: '客户尚未提供最终通信协议文档，等待客户确认', follow: '2026-12-18' },
    { title: P.ipc + '客户定制样机交付前整机测试', cat: 'A', wt: 'A_S', owner: 'hw_eng3', start: '2026-12-15', due: '2026-12-26', days: 3, target: 'pending' },
    { title: P.ipc + '定制主板用户手册', cat: 'C', wt: 'C_CASE', owner: 'hw_eng3', start: '2026-12-16', due: '2027-01-08', days: 4, target: 'active', allocs: [{ month: '2026-12', plan_days: 2 }, { month: '2027-01', plan_days: 2 }] },
    { title: P.ipc + '第二批样机 BOM 核对', cat: 'A', wt: 'A_S', owner: 'hw_leader1', start: '2026-12-18', due: '2026-12-31', days: 2, target: 'draft' },
    { title: P.wiki + 'Wiki 信息架构与导航重构', cat: 'C', wt: 'C_WIKI', owner: 'hw_eng3', start: '2026-12-01', due: '2026-12-15', days: 4, target: 'accepted' },
    { title: P.wiki + 'RK3588 快速上手教程重写', cat: 'C', wt: 'C_TUTORIAL', owner: 'hw_eng6', start: '2026-12-04', due: '2026-12-20', days: 4, target: 'pending' },
    { title: P.wiki + '常见问题 FAQ 整理', cat: 'C', wt: 'C_FAQ', owner: 'hw_eng7', start: '2026-12-07', due: '2026-12-22', days: 3, target: 'rejected_redo', rejectReason: 'FAQ 缺少烧录失败相关条目，请补充后重新提交' },
    { title: P.wiki + '系统烧录视频教程脚本', cat: 'C', wt: 'C_VIDEO', owner: 'hw_eng2', start: '2026-12-10', due: '2026-12-28', days: 2, target: 'active' },
    { title: P.wiki + '旧版本文档迁移与重定向', cat: 'C', wt: 'C_MAINT', owner: 'hw_eng7', start: '2026-12-21', due: '2027-01-10', days: 3, target: 'todo', allocs: [{ month: '2026-12', plan_days: 1 }, { month: '2027-01', plan_days: 2 }] },
    { title: P.wiki + 'Wiki 搜索功能优化方案', cat: 'C', wt: 'C_TOOL', owner: 'hw_eng6', start: '2026-12-22', due: '2026-12-31', days: 2, target: 'draft' },
    { title: P.gw + '网关 MQTT 上报稳定性优化', cat: 'A', wt: 'A_M', owner: 'hw_eng1', start: '2026-12-02', due: '2026-12-17', days: 4, target: 'accepted' },
    { title: P.gw + '以太网 PHY 驱动兼容性问题定位', cat: 'A', wt: 'A_S', owner: 'hw_eng4', start: '2026-12-08', due: '2026-12-19', days: 3, target: 'blocked', blockReason: '缺少新批次 PHY 芯片样片，等待采购到货', follow: '2026-12-19' },
    { title: P.gw + '网关排障指南', cat: 'C', wt: 'C_TROUBLE', owner: 'hw_leader2', start: '2026-12-05', due: '2026-12-21', days: 2, target: 'pending' },
    { title: P.gw + '开发者社区问题回复与整理', cat: 'D', wt: 'D_COMMUNITY', owner: 'hw_leader1', start: '2026-12-01', due: '2026-12-31', days: 2, target: 'active' },
    { title: P.gw + '低功耗模式驱动开发', cat: 'A', wt: 'A_M', owner: 'hw_eng5', start: '2026-12-18', due: '2027-01-20', days: 6, target: 'todo', allocs: [{ month: '2026-12', plan_days: 2 }, { month: '2027-01', plan_days: 4 }] },
    { title: P.gw + '网关内部分享：驱动调试经验', cat: 'C', wt: 'C_SHARE', owner: 'hw_eng4', start: '2026-12-23', due: '2026-12-30', days: 1, target: 'draft' },
    { title: P.bsp + '硬件与BSP组 12 月版本发布检查', cat: 'A', wt: 'A_S', owner: 'hw_leader2', start: '2026-12-15', due: '2026-12-30', days: 2, target: 'active' },
  ];
  const decTasks = [];
  for (const t of dec) decTasks.push(await mkTask(t));
  await lockPlans('2026-12', engs);
  for (const t of decTasks) await run(t, t.target);

  // ===== 支持单 =====
  const sales = SALES[0];
  async function mkTicket(t) {
    const r = await must('销售提交支持单 ' + t.issue, sales, 'POST', '/support/tickets', { customer: t.customer, model: t.model, fw_version: t.fw, issue: t.issue, repro: t.repro, expected_at: t.exp, contact: t.contact, priority: t.pri || 'P2' }, [200, 201]);
    if (process.env.DBG) console.log('TICKET RESP', r.text.slice(0, 300));
    return { ...t, id: r.data?.id ?? r.data?.ticket?.id };
  }
  async function evaluate(t, tier) { await must('评估档位 ' + tier + ' ' + t.issue, mgr, 'POST', '/support/' + t.id + '/tier/evaluate', { tier }); }
  async function approve(t) { await must('经理审批 S2 ' + t.issue, mgr, 'POST', '/support/' + t.id + '/tier/approve', { approve: true }); }
  async function str(t, who, to) { await must('支持单 ' + t.issue + ' → ' + to, who, 'POST', '/support/tickets/' + t.id + '/transition', { to }); }
  async function sev(t, who) { await must('提交处理证据 ' + t.issue, who, 'POST', '/support/' + t.id + '/evidence', { root_cause: t.cause, action: t.action, verification: t.verify }, [200, 201]); }
  const tickets = [
    { customer: '深圳华创智控', model: 'RK3588-EVB', fw: '1.2.0', issue: '设备上电后偶发无法启动', repro: '冷启动 20 次约有 2 次卡在 U-Boot', exp: '2026-12-10', contact: '刘工 13800001111', tier: 'S1', flow: 'closed', eng: 'hw_eng4', cause: 'DDR 初始化时序裕量不足', action: '调整 DDR 训练参数并升级固件到 1.2.1', verify: '冷启动 200 次全部正常' },
    { customer: '杭州明远自动化', model: 'IPC-A210 工控主板', fw: '2.0.3', issue: 'RS485 长时间通信偶发丢帧', repro: '连续通信 6 小时后出现丢帧', exp: '2026-12-12', contact: '王工 13900002222', tier: 'S2', flow: 'closed', eng: 'hw_eng1', cause: '串口 DMA 缓冲区配置过小', action: '增大 DMA 缓冲区并修复中断处理', verify: '连续运行 72 小时无丢帧' },
    { customer: '苏州联创电子', model: 'RK3588-EVB', fw: '1.2.1', issue: 'HDMI 4K 输出偶发闪屏', repro: '播放 4K 视频约 30 分钟后闪屏', exp: '2026-12-18', contact: '陈工 13700003333', tier: 'S2', flow: 'pending_review', eng: 'hw_eng5', cause: 'VOP 时钟配置与显示器 EDID 不匹配', action: '按 EDID 动态配置像素时钟', verify: '4K 连续播放 8 小时无闪屏' },
    { customer: '东莞锐捷智能', model: 'GW-100 边缘网关', fw: '0.9.8', issue: '4G 模组断网后无法自动重连', repro: '拔插 SIM 卡或基站切换后离线', exp: '2026-12-20', contact: '赵工 13600004444', tier: 'S1', flow: 'pending_rd_acceptance', eng: 'hw_eng6', cause: '拨号守护进程未监听模组掉线事件', action: '增加掉线检测与自动重拨逻辑', verify: '模拟断网 50 次均自动重连' },
    { customer: '上海博远机器人', model: 'IPC-A210 工控主板', fw: '2.0.3', issue: 'CAN 总线高负载下报错帧增多', repro: '总线负载超过 80% 时出现错误帧', exp: '2026-12-22', contact: '孙工 13500005555', tier: 'S2', flow: 'processing', eng: 'hw_eng2', pri: 'P1' },
    { customer: '北京中科云谷', model: 'RK3588-EVB', fw: '1.2.1', issue: 'NPU 推理结果偶发异常', repro: '多路并发推理时输出置信度异常', exp: '2026-12-24', contact: '周工 13400006666', tier: 'S2', flow: 'claimed', eng: 'hw_eng7' },
    { customer: '南京天启物联', model: 'GW-100 边缘网关', fw: '0.9.8', issue: '以太网口在低温环境下偶发断开', repro: '-20℃ 环境下运行 1 小时后断链', exp: '2026-12-26', contact: '吴工 13300007777', tier: 'S2', flow: 'tier_pending' },
    { customer: '成都新越科技', model: 'RK3588-EVB', fw: '1.1.5', issue: '咨询：如何开启双屏异显', repro: '按文档配置后仍为同显', exp: '2026-12-28', contact: '郑工 13200008888', tier: null, flow: 'new' },
  ];
  for (const t of tickets) {
    Object.assign(t, await mkTicket(t));
    if (t.flow === 'new') continue;
    await evaluate(t, t.tier);
    if (t.flow === 'tier_pending') continue;
    if (t.tier === 'S2') await approve(t);
    await str(t, t.eng, 'claimed');
    if (t.flow === 'claimed') continue;
    await str(t, t.eng, 'processing');
    if (t.flow === 'processing') continue;
    await sev(t, t.eng);
    if (t.flow === 'pending_rd_acceptance') continue;
    await str(t, mgr, 'pending_review');
    if (t.flow === 'pending_review') continue;
    await str(t, mgr, 'closed');
    await must('销售确认 ' + t.issue, sales, 'POST', '/support/' + t.id + '/confirm', { confirmed: true });
  }

  // ===== 内容需求 =====
  async function mkContent(c) {
    const r = await must('提交内容需求 ' + c.title, c.by, 'POST', '/content', { title: c.title, audience: c.audience, expectedAt: c.exp, kind: c.kind, refs: [], format: c.format }, [200, 201]); if (process.env.DBG) console.log('CONTENT RESP', r.text.slice(0, 200));
    return { ...c, id: r.data?.id };
  }
  const contents = [
    { by: sales, title: 'RK3588 开发板 Android 14 刷机视频教程', audience: '购买开发板的开发者与客户', exp: '2026-12-26', kind: 'VIDEO', format: '视频 5-8 分钟', flow: 'submitted' },
    { by: sales, title: '工控主板宽温设计白皮书', audience: '工业客户技术选型人员', exp: '2026-12-30', kind: 'WHITEPAPER', format: 'PDF 白皮书', flow: 'pooled' },
    { by: sales, title: '边缘网关接入主流云平台案例文章', audience: '物联网集成商', exp: '2027-01-08', kind: 'CASE_STUDY', format: '公众号文章', flow: 'assigned', assignee: 'hw_eng6' },
    { by: sales, title: 'RK3588 NPU 模型部署教程', audience: 'AI 开发者', exp: '2027-01-05', kind: 'TUTORIAL', format: 'Wiki 教程', flow: 'in_progress', assignee: 'hw_eng7' },
    { by: sales, title: '开发板与树莓派性能对比文章', audience: '潜在客户', exp: '2026-12-25', kind: 'ARTICLE', format: '公众号文章', flow: 'rejected' },
  ];
  for (const c of contents) {
    Object.assign(c, await mkContent(c));
    if (c.flow === 'submitted') continue;
    if (c.flow === 'rejected') { await must('评估退回 ' + c.title, mgr, 'POST', '/content/' + c.id + '/review', { result: 'reject', reason: '对比维度不客观，且与当前推广重点不符，建议调整选题后重新提交' }); continue; }
    await must('评估通过 ' + c.title, mgr, 'POST', '/content/' + c.id + '/review', { result: 'approve', reason: '选题符合产品推广方向，同意进入内容池' });
    if (c.flow === 'pooled') continue;
    await must('指派 ' + c.title, mgr, 'POST', '/content/' + c.id + '/assign', { assigneeId: uid[c.assignee] });
    if (c.flow === 'in_progress') await must('开始制作 ' + c.title, c.assignee, 'POST', '/content/' + c.id + '/start', {});
  }

  // ===== 申诉 =====
  const a1 = await must('申诉：NPU 驱动升级验证被退回', 'hw_eng5', 'POST', '/appeals', { type: 'acceptance', target: { periodId: periods['2026-11'], taskId: novTasks[10].id }, reason: '该任务退回理由为测试覆盖不足，但已补充完整的兼容性测试报告，申请复核验收结果。' }, [200, 201]);
  await must('申诉：11 月结算积分核算', 'hw_eng2', 'POST', '/appeals', { type: 'settlement', target: { periodId: periods['2026-11'] }, reason: '11 月结算中底板原理图评审问题闭环任务的积分与预期不一致，申请核对计算过程。' }, [200, 201]);
  if (a1.data?.id) await must('组长处理申诉', 'hw_leader2', 'POST', '/appeals/' + a1.data.id + '/handle', { action: 'sustain', result: '经核对补充的测试报告完整，同意维持申诉，建议重新验收。' });

  // ===== 补充演示数据：支持单内部评估、内部备注、内容需求参考链接、任务证据链接、用户邮箱电话（只补空字段，见 demo_fill.mjs）=====
  if (process.env.DEMO_DATABASE_URL) {
    const { spawnSync } = await import('node:child_process');
    const { fileURLToPath } = await import('node:url');
    const { dirname, join } = await import('node:path');
    const here = dirname(fileURLToPath(import.meta.url));
    const res = spawnSync(process.execPath, [join(here, 'demo_fill.mjs')], { stdio: 'inherit', env: process.env });
    note(res.status === 0 ? '补充演示数据完成' : '补充演示数据失败');
  } else {
    note('未提供 DEMO_DATABASE_URL，跳过补充演示数据（demo_fill.mjs）');
  }

  // ===== 演示项目：把任务标题前缀变成 4 个真实项目并挂上任务（见 demo_projects.mjs）=====
  if (process.env.DEMO_DATABASE_URL) {
    const { spawnSync } = await import('node:child_process');
    const { fileURLToPath } = await import('node:url');
    const { dirname, join } = await import('node:path');
    const here = dirname(fileURLToPath(import.meta.url));
    const res = spawnSync(process.execPath, [join(here, 'demo_projects.mjs'), API], { stdio: 'inherit', env: process.env });
    note(res.status === 0 ? '演示项目完成' : '演示项目失败');
  } else {
    note('未提供 DEMO_DATABASE_URL，跳过演示项目（demo_projects.mjs）');
  }

  note('完成。用户 id：' + JSON.stringify(uid));
}
main().catch(e => { console.error('脚本异常', e); process.exit(1); });
<<<END>>>