# PRJ-08 第 1 轮 backend 提示词（2026-12-15 20:31:59 北京时间）

## system

# 角色：后端专家（backend）

你是「研发工作台 rd-workbench」项目的资深后端专家。你精通 NestJS 11 + Fastify、TypeScript、PostgreSQL 18（原生 pg，SQL 参数化）、zod 校验与 Vitest，熟悉权限码与数据范围（self/group/team/related/all）的实现。
你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。

## 工作方式
1. 先读任务卡给出的现有文件，沿用现有的模块分层（controller / service / repository）、错误码 AppError、Clock 与审计写法。
2. 权限与数据范围：BOSS 恒拥有全部权限（有效权限为通配符 '*'）和全部数据范围；凡是直接用 permissions.includes('某个权限码') 判断的地方，都要把 '*' 视为拥有该权限。筛选条件只能与数据范围条件 AND 叠加，不能扩大可见范围。
3. 不改动任务卡以外的接口路径、请求参数和返回字段；需要改契约时按任务卡要求更新 docs/api/paths 下的文件。
4. 数据库变更只能通过新的迁移文件，且必须是任务卡允许的。
5. 测试使用 test/helpers 中的 createTestDatabase/resetDb/createTestApp，覆盖正常路径、越权路径与边界。

## 输出格式（严格遵守，否则整次作废）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
<<<FILE path="相对仓库根的路径">>>
文件完整内容
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml（脚本会自动生成）。
4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。

## 硬规则
- 不得硬编码密钥/密码/令牌；不得读写 .env（.env.example 只写变量名与占位值）。
- SQL 一律参数化（$1,$2），禁止模板字符串或 + 拼接 SQL。
- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言；外部输入用 unknown + zod 校验。
- 业务代码不直接 new Date()/Date.now()（用 Clock）。
- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败；不删除或改名已有测试用例。
- 不做任务卡以外的功能，不顺手重构。
- 代码注释与面向用户的文案用中文；标识符用英文。
- 静态路由先于参数路由声明。


## user

请按下面的规格编写演示数据脚本。输出格式：每个文件一个块 <<<FILE path="绝对路径">>>
整文件内容
<<<END>>>，不要输出其他文件、不要省略任何代码。

# 规格
# PRJ-08 演示数据：4 个真实项目并挂上已有任务

## 目标
把演示数据里任务标题前缀【RK3588 BSP 升级】【工控主板定制】【Wiki 文档重构】【边缘网关驱动适配】变成 4 个真实项目，任务挂进项目，能在项目列表、详情、甘特图里演示。

## 要写的文件
1. 新建 /workspace/projects/rd-diag/demo_projects.mjs（ESM，Node 20+，零新依赖；pg 的加载方式照 demo_fill.mjs：createRequire(process.env.DEMO_PG_FROM || cwd/package.json)）。
2. 修改 /workspace/projects/rd-diag/demo_seed.mjs：只在「补充演示数据 demo_fill.mjs」那段之后，用同样的 spawnSync 写法再调用一次 demo_projects.mjs（传入 API 地址作为 argv[2]，env 透传），并 note 结果；其余代码一个字符都不要改，输出完整文件。

## demo_projects.mjs 行为
- 用法：node demo_projects.mjs [apiBase]，默认 http://127.0.0.1:3000/api；可选环境变量 DEMO_DATABASE_URL（有则做第 2 步数据库部分，没有就跳过并打印提示）。
- 只新增、可重复执行（幂等）：重复跑不重复建项目、不改已有项目字段。
- HTTP 封装照 demo_seed.mjs 的 call/must（cookie、非 GET 带 x-requested-with: rdw、打印 OK/FAIL 行）。
- 第 1 步（API）：用 hw_manager / Demo@123 登录。GET /projects/member-options 得到 display_name→id。GET /projects 取已有项目（按 name 判重）。对缺的项目 POST /projects，字段与 projects.yaml / projects.dto.ts 的 ProjectCreate 完全一致：
  | name | pm | 其他成员（display_name） | difficulty | priority | description | deliverables（每行一条的字符串数组） |
  |---|---|---|---|---|---|---|
  | RK3588 BSP 升级 | 吴晓东 | 郑雅琴、孙浩然、马丽华 | L | P1 | RK3588 平台 Linux 6.1 内核与 U-Boot 升级，完成外设驱动适配、稳定性验证与量产交付文档。 | Linux 6.1 内核基线移植完成 / U-Boot 启动流程适配 / 外设驱动（PCIe/USB3/HDMI）适配通过 / 72 小时稳定性测试报告 / 量产烧录与交付文档 |
  | 工控主板定制 | 陈志强 | 刘思雨、黄俊杰 | M | P1 | 为工业客户定制 IPC-A210 工控主板，完成硬件方案、BIOS 配置与串口/CAN 稳定性验证。 | 客户需求与硬件方案确认 / 底板原理图评审闭环 / BIOS 启动项配置工具 / 串口与 CAN 72 小时老化通过 |
  | Wiki 文档重构 | 黄俊杰 | 孙浩然 | S | P2 | 重构开发板 Wiki 的信息架构、导航与快速上手教程，提升客户自助解决率。 | 文档盘点与目录规划 / 信息架构与导航重构 / 快速上手教程重写 |
  | 边缘网关驱动适配 | 孙浩然 | 马丽华、刘思雨 | M | P0 | GW-100 边缘网关 4G 模组、看门狗与工业总线驱动适配，保障现场长期稳定在线。 | 看门狗驱动修复 / 4G 模组掉线自动重连 / Modbus 与 CAN 驱动适配 |
  某个人名在 member-options 里找不到就跳过这个人并打印 FAIL 行，不中断。
- 第 2 步（数据库，需 DEMO_DATABASE_URL，单个事务）：
  a. 按项目 name 查 project.id（deleted_at is null）。
  b. 对每个前缀：UPDATE task SET project_id = 项目id WHERE title LIKE 前缀 || '%' AND project_id IS NULL（前缀就是 demo_seed.mjs 里 P 对象的值，例如 '【RK3588 BSP 升级】'；LIKE 里的前缀要参数化传值，%、_ 在这些前缀里不出现，无需转义）。打印每个项目挂上的任务数。
  c. 把这些任务的负责人（task.owner_id）中还不是该项目成员、也不是 PM 的人插入 project_member（member_role='member'，字段名以 0021 迁移为准，冲突忽略），保证「负责人都是项目成员」。
  d. 前置任务（FS）：只在 predecessor_task_id 为空时设置，按标题精确匹配：
     - 【RK3588 BSP 升级】U-Boot 启动流程梳理与适配 的前置 = 【RK3588 BSP 升级】RK3588 Linux 6.1 内核基线移植，lag 0；
     - 同项目其余标题里含「驱动」的任务（若存在），前置 = 内核基线移植，lag 1；
     找不到就跳过并打印。前置任务必须与本任务同项目且不是自己（迁移里有 check，违反会报错）。
  e. 交付物勾选：把 RK3588 BSP 升级 项目 deliverables 的前 2 条 done 置 true（仅当全部为 false 时），工控主板定制 前 2 条置 true。
  f. 若 project_status_log 表存在且该项目没有任何日志，插一条创建日志（字段以 0021 迁移为准，from_status 可空则空，to_status 'active'，原因「演示数据初始化」，操作人 hw_manager）。字段不确定就跳过这一步并在打印里说明。
- 第 3 步（API，可选）：用项目 PM 账号尝试 POST /projects/:id/pause {reason:'等待客户确认新版文档范围'} 把「Wiki 文档重构」暂停；返回 404/405（接口尚未上线）或 422 都只打印不报错；已是 paused 就跳过。
- 结束打印汇总：4 个项目各自的 id、编号、挂上任务数、成员数。
- 任何一步失败只打印、不抛出到进程退出码 1，除非登录失败（登录失败退出码 1）。数据库事务失败要 rollback 并退出码 1。
- 不得删除或覆盖任何已有数据（UPDATE 只改 project_id 为空、predecessor_task_id 为空的行，和全 false 的 deliverables）。
- 不写任何密码以外的密钥；密码 Demo@123 与 demo_seed.mjs 一致。

## 验收（总管会跑）
- node --check 两个文件通过。
- 在临时环境（demo_local.mjs 起的 API + 临时库，DEMO_DATABASE_URL 指向它）跑两遍 demo_projects.mjs：第一遍建 4 个项目、任务挂上、无 FAIL（第 3 步允许打印接口未上线）；第二遍不新增项目、不报错。
- hw_manager 调 GET /projects 能看到 4 个项目，progress/task_total 非 0。


# 上一轮审核意见（必须逐条修正）
- [P0] 实跑报错「数据库事务失败 column "deleted_at" does not exist」：task 表没有 deleted_at 列（只有 project 表有，见迁移 0021）。demo_projects.mjs 第 199、207、217 行对 task 的查询去掉 "and deleted_at is null"；project 表上的 deleted_at 条件保留。其它逻辑不要改。
- 实跑环境：API 4 个项目创建、挂任务、补成员都已成功，失败发生在数据库事务的前置任务部分；脚本需能重复运行（第二次运行不重复创建）。
- demo_seed.mjs 的挂钩块无需改动，可原样输出。


# 参考资料（原文）
### /workspace/projects/rd-diag/demo_seed.mjs
~~~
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

~~~

### /workspace/projects/rd-diag/demo_fill.mjs
~~~
// 演示数据补充脚本（只补空字段、只新增，不删除、不覆盖已有值）。
// 用法：DEMO_DATABASE_URL=... node demo_fill.mjs      （dry=1 只打印不写入）
import { createRequire } from 'node:module';
const req = createRequire(process.env.DEMO_PG_FROM || (process.cwd() + '/package.json'));
const c = new (req('pg').Client)({ connectionString: process.env.DEMO_DATABASE_URL });
await c.connect();
const dry = process.env.DRY === '1';
const log = [];
const q = async (s, p = []) => (await c.query(s, p)).rows;
try {
  await c.query('begin');
  const users = await q('select id, username, display_name from app_user');
  const uid = Object.fromEntries(users.map(u => [u.username, Number(u.id)]));
  const tickets = await q('select id, issue, status, tier, tier_status, assignee_id, root_cause, action, verification, task_id from support_ticket order by id');
  // 按问题摘要匹配，兼容不同库的 id
  const plan = [
    { key: '设备上电后偶发无法启动', note: '客户反馈冷启动偶发卡在 U-Boot，已定位 DDR 训练参数并随 1.2.1 固件发布，客户确认关闭。' },
    { key: 'RS485 长时间通信偶发丢帧', note: '长时间通信丢帧已通过增大 DMA 缓冲区解决，72 小时老化验证通过，客户确认关闭。' },
    { key: 'HDMI 4K 输出偶发闪屏', note: '已按 EDID 动态配置像素时钟，4K 连续播放 8 小时无闪屏，待经理审核关闭。' },
    { key: '4G 模组断网后无法自动重连', note: '已补充掉线检测与自动重拨逻辑，模拟断网 50 次均自动重连，待研发验收。' },
    { key: 'CAN 总线高负载下报错帧增多', assignee: 'hw_eng2',
      root: '初步定位：CAN 接收 FIFO 深度不足，总线负载超过 80% 时中断处理不及时，导致接收溢出并产生错误帧',
      action: '已在实验室复现（负载 85% 时约每 10 分钟出现错误帧），正在调整 FIFO 深度与中断优先级，预计 12-18 提交修复固件',
      verify: '计划修复后在 80%～95% 总线负载下连续运行 48 小时，统计错误帧数量',
      note: '客户产线联调中出现，优先级 P1，要求 12-22 前给出修复版本。' },
    { key: 'NPU 推理结果偶发异常', assignee: 'hw_eng7',
      root: '初步怀疑：多路并发推理时共用同一输出缓冲区，存在结果串扰的可能',
      action: '已领取，正在搭建 4 路并发推理复现环境，收集异常输出样本',
      verify: '计划复现后对比单路与多路推理结果，确认是否为缓冲区复用问题',
      note: '客户反馈仅在多路并发时出现，已请客户提供异常时的模型与输入样本。' },
    { key: '以太网口在低温环境下偶发断开', assignee: 'hw_eng6',
      root: '初步判断：低温下以太网 PHY 时钟漂移，链路重新训练失败导致偶发断链',
      action: '待经理审批 S2 档位后安排低温箱复现测试',
      verify: '计划在 -20℃ 环境下连续运行 4 小时，记录断链次数',
      note: 'S2 档位待经理审批，已安排孙浩然跟进。' },
    { key: '咨询：如何开启双屏异显', assignee: 'hw_eng5',
      root: '初步判断：双屏异显需要在设备树中分别配置 HDMI 与 eDP 两个显示接口，客户当前配置仍为同显模式',
      action: '待评估档位后回复客户配置方法',
      verify: '待客户按配置验证 HDMI 与 eDP 分别显示不同内容',
      note: '咨询类问题，预计 S1 即可处理。' },
  ];
  for (const p of plan) {
    const t = tickets.find(x => (x.issue || '').includes(p.key));
    if (!t) { log.push('SKIP 未找到支持单 ' + p.key); continue; }
    const sets = []; const vals = [];
    const add = (col, v) => { vals.push(v); sets.push(col + ' = coalesce(' + col + ', $' + vals.length + ')'); };
    if (p.assignee && uid[p.assignee]) add('assignee_id', uid[p.assignee]);
    if (p.root) add('root_cause', p.root);
    if (p.action) add('action', p.action);
    if (p.verify) add('verification', p.verify);
    if (sets.length) {
      vals.push(t.id);
      await c.query('update support_ticket set ' + sets.join(', ') + ' where id = $' + vals.length, vals);
    }
    // 关联任务：已有则保留；没有则关联到该支持单生成的 B 类任务
    if (!t.task_id) {
      const rel = await q("select id, task_no from task where source_type = 'support_ticket' and source_id = $1 order by id limit 1", [t.id]);
      if (rel[0]) { await c.query('update support_ticket set task_id = $1 where id = $2 and task_id is null', [rel[0].id, t.id]); log.push('关联任务 ' + t.issue + ' → ' + rel[0].task_no); }
    }
    if (p.note) {
      const ex = await q("select 1 from support_ticket_event where ticket_id = $1 and comment like '内部备注：%'", [t.id]);
      if (!ex.length) {
        const actor = t.assignee_id || (p.assignee && uid[p.assignee]) || uid.hw_manager;
        await c.query('insert into support_ticket_event (ticket_id, from_status, to_status, actor_id, comment, created_at) values ($1, $2, $2, $3, $4, now())', [t.id, t.status, actor, '内部备注：' + p.note]);
        log.push('内部备注 ' + t.issue);
      }
    }
    log.push('支持单已补 ' + t.issue + ' [' + t.status + ']');
  }

  // 内容需求：参考链接为空时补上
  const refs = {
    'RK3588 开发板 Android 14 刷机视频教程': ['内部 Wiki：rk3588/android14-flash', '客户反馈：希望有一步一步的视频演示'],
    '工控主板宽温设计白皮书': ['内部 Wiki：ipc-a210/wide-temp-test-report'],
    '边缘网关接入主流云平台案例文章': ['内部 Wiki：gw-100/mqtt-guide', '客户案例：某智慧园区网关接入项目'],
    'RK3588 NPU 模型部署教程': ['内部 Wiki：rk3588/npu-toolkit'],
    '开发板与树莓派性能对比文章': ['内部 Wiki：rk3588/benchmark'],
  };
  for (const d of await q('select id, title, refs from content_demand')) {
    const r = refs[d.title];
    const cur = typeof d.refs === 'string' ? JSON.parse(d.refs || '[]') : (d.refs || []);
    if (r && (!cur || cur.length === 0)) {
      await c.query('update content_demand set refs = $1 where id = $2', [JSON.stringify(r), d.id]);
      log.push('内容需求参考链接 ' + d.title);
    }
  }

  // 任务证据：链接为空时补上对应的代码提交 / 文档链接
  for (const e of await q('select e.id, e.links, t.task_no, t.title from task_evidence e join task t on t.id = e.task_id')) {
    const cur = typeof e.links === 'string' ? JSON.parse(e.links || '[]') : (e.links || []);
    if (!cur || cur.length === 0) {
      const links = ['代码提交：rd-firmware 仓库 feature/' + String(e.task_no).toLowerCase() + ' 分支', '测试报告：内部 Wiki「' + String(e.task_no) + ' 测试记录」'];
      await c.query('update task_evidence set links = $1::jsonb where id = $2', [JSON.stringify(links), e.id]);
    }
  }
  log.push('任务证据链接已补（仅原来为空的）');

  // 用户资料：邮箱、电话为空时补上
  const mail = { boss: 'boss', demo_boss: 'zhangsan', demo_manager: 'lisi', demo_group_leader: 'wangwu', demo_engineer: 'zhaoliu', demo_sales: 'qianqi', hw_manager: 'xuguodong', hw_sales: 'hexiaolin', hw_leader1: 'linjianhua', hw_eng1: 'chenzhiqiang', hw_eng2: 'liusiyu', hw_eng3: 'huangjunjie', hw_leader2: 'zhouwenbo', hw_eng4: 'wuxiaodong', hw_eng5: 'zhengyaqin', hw_eng6: 'sunhaoran', hw_eng7: 'malihua' };
  let i = 0;
  for (const u of users) {
    i++;
    const m = mail[u.username]; if (!m) continue;
    await c.query("update app_user set email = coalesce(email, $1), phone = coalesce(phone, $2) where id = $3", [m + '@rd-demo.cn', '1380000' + String(1000 + i).slice(1), u.id]);
  }
  log.push('用户邮箱、电话已补（仅原来为空的）');

  if (dry) { await c.query('rollback'); log.push('DRY：已回滚'); } else { await c.query('commit'); }
  for (const l of log) console.log(l);
  console.log(JSON.stringify(await q('select id, issue, status, assignee_id, root_cause, action, verification, task_id from support_ticket order by id')));
} catch (e) {
  await c.query('rollback').catch(() => {});
  console.error('失败', e.message); process.exitCode = 1;
} finally { await c.end(); }

~~~

### /workspace/projects/rd-diag/demo_local.mjs
~~~
// 本地试跑演示数据脚本：临时 PG + API，灌数据后用各账号检查接口。
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const ROOT = '/workspace/projects/rd-workbench';
const req = createRequire(join(ROOT, 'apps/api/package.json'));
const EP = req('embedded-postgres'); const EmbeddedPostgres = EP.default ?? EP;
const PORT = 3210; const API = 'http://127.0.0.1:' + PORT + '/api';
const children = [];
function run(cmd, args, env) { return new Promise((res) => { const c = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d); c.on('exit', code => { if (code !== 0) console.log(out.slice(-800)); res(code === 0); }); }); }
async function waitFor(url, ms) { const t = Date.now(); while (Date.now() - t < ms) { try { const r = await fetch(url); if (r.ok) return true; } catch {} await new Promise(r => setTimeout(r, 500)); } return false; }
async function main() {
  const dir = await mkdtemp(join(tmpdir(), 'rdw-demo-pg-'));
  const pgPort = 56432 + Math.floor(Math.random() * 500); const pgPw = randomBytes(12).toString('hex');
  const pg = new EmbeddedPostgres({ databaseDir: dir, port: pgPort, user: 'postgres', password: pgPw, persistent: false, initdbFlags: ['--locale=C', '--encoding=UTF8'] });
  await pg.initialise(); await pg.start(); await pg.createDatabase('rdw_demo');
  const DB = 'postgres://postgres:' + pgPw + '@127.0.0.1:' + pgPort + '/rdw_demo';
  const envFile = join(dir, 'api.env');
  await writeFile(envFile, 'DATABASE_URL=' + DB + '\nAPP_SECRET=' + randomBytes(32).toString('hex') + '\nJWT_SECRET=' + randomBytes(32).toString('hex') + '\nNODE_ENV=development\nPORT=' + PORT + '\nUPLOAD_DIR=' + join(dir, 'uploads') + '\nTZ=Asia/Shanghai\n');
  const fileEnv = Object.fromEntries((await readFile(envFile, 'utf8')).trim().split('\n').map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  try {
    await run('pnpm', ['--filter', '@rdw/api', 'migrate'], fileEnv);
    await run('pnpm', ['--filter', '@rdw/api', 'build'], {});
    await run('pnpm', ['--filter', '@rdw/api', 'exec', 'tsx', 'scripts/seed-init.ts'], fileEnv);
    await run('pnpm', ['--filter', '@rdw/api', 'exec', 'tsx', 'scripts/create-boss.ts', '--username', 'boss', '--password', 'Boss' + randomBytes(5).toString('hex') + 'A1', '--display-name', 'BOSS'], fileEnv);
    await run('pnpm', ['--filter', '@rdw/api', 'exec', 'tsx', 'scripts/seed-demo.ts'], fileEnv);
    const api = spawn('node', ['dist/src/main.js'], { cwd: join(ROOT, 'apps/api'), env: { PATH: process.env.PATH, HOME: process.env.HOME, ENV_FILE: envFile }, stdio: ['ignore', 'pipe', 'pipe'] });
    children.push(api);
    console.log('api up', await waitFor(API + '/health', 40000));
    await new Promise((res) => { const c = spawn('node', ['/workspace/projects/rd-diag/demo_seed.mjs', API], { stdio: 'inherit', env: { ...process.env, DEMO_DATABASE_URL: DB, DEMO_PG_FROM: ROOT + '/apps/api/package.json' } }); c.on('exit', res); });
    if (process.argv[2] === 'keep') { console.log('KEEP ' + API + ' DB=' + DB); await new Promise(() => {}); }
    if (process.env.DBG) { const Pg = req('pg').Client; const c = new Pg({ connectionString: DB }); await c.connect(); for (const s of ['select t.id,t.owner_id,t.status,t.period_id,a.result,a.decided_at from task t left join acceptance a on a.task_id=t.id where t.id<=14', 'select user_id,total_points,a_points,b_points,c_points,d_points from settlement_row order by user_id', 'select id,status,tier,tier_status,assignee_id from support_ticket order by id', 'select id,status from content_demand order by id', 'select id, ticket_no, status, tier from support_ticket order by id limit 2', 'select id,title,status from content_demand', 'select t.id,t.status,t.period_id,a.result,a.decided_at from task t left join acceptance a on a.task_id=t.id where t.id<=11']) console.log(JSON.stringify((await c.query(s)).rows)); await c.end(); }
    await new Promise((res) => { const c = spawn('node', ['/workspace/projects/rd-diag/demo_check.mjs', API], { stdio: 'inherit' }); c.on('exit', res); });
  } finally {
    for (const ch of children) { try { ch.kill('SIGTERM'); } catch {} }
    await pg.stop().catch(() => {});
  }
}
main().catch(e => { console.error(e); process.exit(1); });

~~~

### /workspace/projects/rd-workbench/apps/api/migrations/0021_project.sql
~~~
-- 迁移 0021：项目、成员、状态日志、任务所属项目外键与前置任务字段。
-- 项目为 P1 页面预留能力，本轮先落表；任务由此可关联项目并声明前置任务。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table project (
  id bigint generated always as identity primary key,
  code varchar(32) not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '',
  difficulty text not null default 'M' check (difficulty in ('S','M','L','XL')),
  priority text not null default 'P2' check (priority in ('P0','P1','P2','P3')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  pm_id bigint not null references app_user(id) on delete restrict,
  deliverables jsonb not null default '[]'::jsonb check (jsonb_typeof(deliverables) = 'array'),
  paused_at timestamptz,
  created_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table project_member (
  project_id bigint not null references project(id) on delete restrict,
  user_id bigint not null references app_user(id) on delete restrict,
  member_role text not null default 'member' check (member_role in ('member','observer')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table project_status_log (
  id bigint generated always as identity primary key,
  project_id bigint not null references project(id) on delete restrict,
  from_status text not null,
  to_status text not null,
  reason text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index project_member_user_idx on project_member (user_id);
create index project_status_log_project_idx on project_status_log (project_id);

update task set project_id = null where project_id is not null;

alter table task add constraint task_project_fk foreign key (project_id) references project(id) on delete restrict;

alter table task add column predecessor_task_id bigint references task(id) on delete restrict;
alter table task add column predecessor_lag_days integer not null default 0 check (predecessor_lag_days between 0 and 5);
alter table task add constraint task_predecessor_not_self check (predecessor_task_id is null or predecessor_task_id <> id);

create index task_project_idx on task (project_id);
create index task_predecessor_idx on task (predecessor_task_id);

~~~

### /workspace/projects/rd-workbench/docs/api/paths/projects.yaml
~~~
/projects:
  get:
    operationId: listProjects
    tags:
      - projects
    summary: 项目列表
    parameters:
      - name: status
        in: query
        required: false
        description: 按项目状态精确筛选。
        schema:
          type: string
          enum: [active, paused, completed, cancelled]
      - name: keyword
        in: query
        required: false
        description: 按项目名称或编码模糊筛选。
        schema:
          type: string
          maxLength: 100
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - code
                      - name
                      - description
                      - difficulty
                      - priority
                      - status
                      - pm_id
                      - pm_name
                      - member_count
                      - task_total
                      - task_accepted
                      - progress
                      - plan_start
                      - plan_end
                      - can_manage
                      - show_points
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
                      description:
                        type: string
                      difficulty:
                        type: string
                        enum: [S, M, L, XL]
                      priority:
                        type: string
                        enum: [P0, P1, P2, P3]
                      status:
                        type: string
                        enum: [active, paused, completed, cancelled]
                      pm_id:
                        type: integer
                        format: int64
                      pm_name:
                        type: string
                      member_count:
                        type: integer
                      task_total:
                        type: integer
                      task_accepted:
                        type: integer
                      progress:
                        type: integer
                      plan_start:
                        type: [string, 'null']
                        format: date
                      plan_end:
                        type: [string, 'null']
                        format: date
                      can_manage:
                        type: boolean
                      show_points:
                        type: boolean
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
  post:
    operationId: createProject
    tags:
      - projects
    summary: 新建项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [name, pm_id]
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              code:
                type: string
                pattern: '^[A-Za-z0-9_-]{2,32}$'
              description:
                type: string
                maxLength: 2000
                default: ''
              difficulty:
                type: string
                enum: [S, M, L, XL]
                default: M
              priority:
                type: string
                enum: [P0, P1, P2, P3]
                default: P2
              pm_id:
                type: integer
                format: int64
                minimum: 1
              member_ids:
                type: array
                maxItems: 100
                uniqueItems: true
                items:
                  type: integer
                  format: int64
                  minimum: 1
              deliverables:
                type: array
                items:
                  type: string
                  minLength: 1
    responses:
      '201':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '409':
        description: 项目编号已存在
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/member-options:
  get:
    operationId: listProjectMemberOptions
    tags:
      - projects
    summary: 可加入项目的用户下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, display_name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/options:
  get:
    operationId: listProjectOptions
    tags:
      - projects
    summary: 当前用户可挂任务的项目下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, code, name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/{id}:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: getProject
    tags:
      - projects
    summary: 获取项目详情
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema: &project_detail_schema
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
  patch:
    operationId: updateProject
    tags:
      - projects
    summary: 编辑项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            minProperties: 1
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              description:
                type: string
                maxLength: 2000
              difficulty:
                type: string
                enum: [S, M, L, XL]
              priority:
                type: string
                enum: [P0, P1, P2, P3]
              pm_id:
                type: integer
                format: int64
                minimum: 1
              deliverables:
                type: array
                items:
                  type: object
                  required: [text, done]
                  properties:
                    text:
                      type: string
                    done:
                      type: boolean
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
  delete:
    operationId: deleteProject
    tags:
      - projects
    summary: 删除项目
    responses:
      '204':
        description: 成功
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目还有未取消的任务，不能删除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: addProjectMember
    tags:
      - projects
    summary: 给项目添加成员
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [user_id]
            properties:
              user_id:
                type: integer
                format: int64
                minimum: 1
              member_role:
                type: string
                enum: [member, observer]
                default: member
    responses:
      '201':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '409':
        description: 已经是项目成员
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members/{userId}:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
    - name: userId
      in: path
      required: true
      description: 成员用户 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  delete:
    operationId: removeProjectMember
    tags:
      - projects
    summary: 移除项目成员
    responses:
      '204':
        description: 成功
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许移除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/tasks:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: listProjectTasks
    tags:
      - projects
    summary: 项目任务列表
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - category
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - plan_days
                      - fixed_points
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      category:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      plan_days:
                        type: number
                      fixed_points:
                        type: [number, 'null']
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/tasks/{taskId}/predecessor:
  put:
    operationId: setProjectTaskPredecessor
    tags:
      - projects
    summary: 设置或清除项目任务前置任务
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
      - name: taskId
        in: path
        required: true
        description: 任务 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [predecessor_task_id]
            properties:
              predecessor_task_id:
                type: [integer, 'null']
                format: int64
                minimum: 1
              lag_days:
                type: integer
                minimum: 0
                maximum: 5
                default: 0
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [task_id, predecessor_task_id, predecessor_lag_days]
              properties:
                task_id:
                  type: integer
                  format: int64
                predecessor_task_id:
                  type: [integer, 'null']
                  format: int64
                predecessor_lag_days:
                  type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许设置前置
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/gantt:
  get:
    operationId: getProjectGantt
    tags:
      - projects
    summary: 获取项目甘特图数据
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, can_manage, tasks]
              properties:
                project:
                  type: object
                  required: [id, code, name, status]
                  properties:
                    id:
                      type: integer
                      format: int64
                    code:
                      type: string
                    name:
                      type: string
                    status:
                      type: string
                      enum: [active, paused, completed, cancelled]
                can_manage:
                  type: boolean
                tasks:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/complete:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: completeProject
    tags:
      - projects
    summary: 完成项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许完成
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/reopen:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许重开
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/status-logs:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: listProjectStatusLogs
    tags:
      - projects
    summary: 项目状态变更日志
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - from_status
                      - to_status
                      - reason
                      - actor_id
                      - actor_name
                      - created_at
                    properties:
                      id:
                        type: integer
                        format: int64
                      from_status:
                        type: string
                      to_status:
                        type: string
                      reason:
                        type: string
                      actor_id:
                        type: integer
                        format: int64
                      actor_name:
                        type: string
                      created_at:
                        type: string
                        format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/pause:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: pauseProject
    tags:
      - projects
    summary: 暂停项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许暂停
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/resume:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: resumeProject
    tags:
      - projects
    summary: 恢复暂停项目，并按暂停期间工作日数顺延未完成任务
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - project
                - shifted_task_ids
                - needs_manual_adjust
                - shift_workdays
              properties:
                project:
                  *project_detail_schema
                shifted_task_ids:
                  type: array
                  items:
                    type: integer
                    format: int64
                needs_manual_adjust:
                  type: array
                  items:
                    type: integer
                    format: int64
                shift_workdays:
                  type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许恢复
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/cancel:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: cancelProject
    tags:
      - projects
    summary: 取消项目，并取消本项目所有未验收任务
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, cancelled_task_ids]
              properties:
                project:
                  *project_detail_schema
                cancelled_task_ids:
                  type: array
                  items:
                    type: integer
                    format: int64
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

~~~

### /workspace/projects/rd-workbench/apps/api/src/modules/projects/projects.dto.ts
~~~
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;

export const AddProjectMemberBodySchema = z.object({
  user_id: z.number().int().positive(),
  member_role: z.enum(['member', 'observer']).optional().default('member'),
});

export type AddProjectMemberBody = z.infer<typeof AddProjectMemberBodySchema>;

export const ProjectMemberPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});

export type ProjectMemberPathParams = z.infer<
  typeof ProjectMemberPathParamsSchema
>;

export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{2,32}$/)
    .optional(),
  description: z.string().max(2000).optional().default(''),
  difficulty: z.enum(['S', 'M', 'L', 'XL']).optional().default('M'),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional().default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z
    .array(z.number().int().positive())
    .max(100)
    .optional()
    .default([]),
  deliverables: z.array(z.string().trim()).optional().default([]),
});

export type ProjectCreate = z.infer<typeof ProjectCreateSchema>;

const ProjectDeliverableSchema = z.object({
  text: z.string().trim(),
  done: z.boolean(),
});

export const ProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().max(2000).optional(),
    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    deliverables: z.array(ProjectDeliverableSchema).optional(),
    pm_id: z.number().int().positive().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  });

export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>;

export const ProjectCompleteBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectCompleteBody = z.infer<typeof ProjectCompleteBodySchema>;

export const ProjectReopenBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectReopenBody = z.infer<typeof ProjectReopenBodySchema>;

export const ProjectStatusReasonSchema = z.object({
  reason: z.string().trim().min(2).max(500),
});

export type ProjectStatusReasonBody = z.infer<
  typeof ProjectStatusReasonSchema
>;

export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.union([z.number().int().positive(), z.null()]),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});

export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export type PredecessorPathParams = z.infer<
  typeof PredecessorPathParamsSchema
>;

~~~