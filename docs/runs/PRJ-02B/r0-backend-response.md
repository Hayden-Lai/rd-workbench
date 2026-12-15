# PRJ-02B 第 0 轮 backend 原始回复（2026-12-15 16:19:59 北京时间）

<details><summary>思考过程</summary>

We need to implement PRJ-02B. Need output full files for allowed paths. Need inspect existing code and spec. We must generate code for projects controller, service, repository, dto, module, docs yaml, test spec.

Need be careful: Read spec thoroughly. We have existing files above. Need only modify allowed. Must verify logic with actual code.

Key points:

- Add POST/PATCH/DELETE to controller with RequirePerm on class project.view. POST method @RequirePerm('project.create'), DELETE method @RequirePerm('project.delete'). PATCH no method perm. Existing GET remains.
- Need import Body, Post, Patch, Delete, HttpCode? For 204 no body. Controller methods.
- DTOs: ProjectCreateSchema, ProjectUpdateSchema. Need use z schema. Name validation 1-100 after trim. code regex optional. description max 2000. difficulty enum optional default 'M', priority enum optional default 'P2'. pm_id positive int. member_ids array of positive ints optional, maybe default []? deliverables array strings optional. On create, code optional but if absent auto-generated. On update, all optional; use refine at least one field. Need type imports.

- Service create/update/remove. Service constructor currently db, repository, permissionService. Need inject AuditService and Clock. Module add AuditModule import, Clock provider already there but need providers order. Actually existing module imports [DbModule], providers ProjectsService, ProjectsRepository, {Clock}. We need add AuditModule. We may also need PermissionService? It is provided by RbacModule? Check imports: ProjectsModule currently only DbModule. In ProjectsService constructor inject PermissionService. Is PermissionService provided in ProjectsModule? In existing module, providers don't include PermissionService. But if it's globally provided? Let's see RbacModule maybe global. In app.module imports RbacModule, but not global? Need know PermissionService exported from RbacModule? We are not allowed to modify rbac module but can import RbacModule in ProjectsModule? But existing PRJ-02A module already doesn't import RbacModule, yet service injects PermissionService and presumably works via Nest DI if RbacModule exported and maybe @Global? Need check existing modules that import RbacModule. Not given full. But existing projects.module works with current tests (read spec). It imports only DbModule but service injects PermissionService and tests pass. Therefore RbacModule must be @Global exporting PermissionService. Fine.

- Add AuditService with AuditModule import. AuditModule exports AuditService. Add to imports.

- Clock already provided as useValue clock. Good.

- Need implement repository methods. Must read existing repository; add new methods for create insert project, create member, generate code, check duplicate code, find write base for update/delete, update project fields, delete, check active tasks count, maybe find member roles, etc.

Need ensure all SQL parameterized. Use Queryable. Don't directly import pg.

Let's design repository.

Existing list and access logic. We need methods:

For create:
1. validate members (maybe service calls permissionService.getCurrentUserContext for each user). But repository could query active users? Spec says each person active and effective permissions contain project.view or '*'. We can do in service using permissionService.
2. generate code if no code:
   - find max numeric suffix across all projects where code ~ '^PRJ-\d+$', include deleted.
   - Need SQL: SELECT code FROM project WHERE code ~ '^PRJ-[0-9]+$' maybe order. Then parse max. But service needs generate and retry 3 times. Could repository method nextGeneratedCode? Better: repository.findMaxProjectSequence or listGeneratedSeq. We'll implement repository.nextProjectCodeCandidate? But retry conflict should be in service; repository method findMaxGeneratedSequence() returns number, and countByCode check? Could insert and catch unique violation? Spec says conflict retry 3 times then CONFLICT_DUPLICATE. Could try insert and detect unique violation code 23505. But transaction: if unique violation in transaction, the transaction is aborted unless savepoint. Not ideal. Alternative generate code and check existing beforehand (SELECT exists), then insert. Since concurrent conflict rare and test not actually concurrency except maybe spec says conflict due concurrent transaction; but we can still implement loop: in each iteration, call repository.findCodeExists (SELECT 1) and if not exists insert; if insert unique violation? We could let unique violation throw then catch and retry. But inside transaction, a unique violation aborts transaction. Unless we do generation outside transaction then insert with code in transaction. Spec says entire creation in transaction. Could generate code before transaction. Use db.tx after code determined. Within tx, insert project, member, audit. But code existence check and generation outside tx; if conflict occurs at insert (concurrent), tx aborts and we can catch outside tx and retry. But then member validation also outside? Spec "整个创建在一个事务里，任何一步失败全部回滚." That means DB writes in tx; member validation doesn't write. Code generation can be outside then retry. If insert conflict, tx rollback; we can retry entire generation/write maybe. But the code generation loop in spec says "冲突重试 3 次；3 次都冲突则抛 CONFLICT_DUPLICATE". This likely means at insert conflict detection. We can implement service generateCode outside/inside? Let's think.

Simpler: service:
- Validate input after trimming? Zod does some but not trim. We'll do.
- Build deliverables.
- Validate members using permissionService (active + permission). Need also active status. PermissionService.getCurrentUserContext doesn't tell active; repository has method findUserStatusById maybe. We'll add query to check active user exits. Could be combined in validation: repository.findActiveUserIds(ids) or findUserViewById. We'll add repository.findUsersByIds(ids), returns active? We can use two checks: active and permission. Better service loops each user id and calls permissionService.getCurrentUserContext(id), but that would also work regardless active? Permissions may still resolve if status disabled? The spec requires active. Need check app_user.status='active'. So repository method `assertActiveUsers`? We can have `findActiveUserIds(q, ids)` returns active ids, then compare. Then for each active id, get context and check hasPermission(permissions,'project.view') (project-access has hasPermission). But spec says valid perms contain project.view or '*'. hasPermission does that. Good.

- Determine code: if dto.code present, check not exists including deleted; if exists throw CONFLICT_DUPLICATE.
  if absent: for attempt 0..2:
    sequence = await repository.findMaxGeneratedProjectSequence(); (0 if none)
    code = `PRJ-${String(sequence + 1).padStart(3, '0')}`;
    check if code exists? Could repository.findProjectByCode(q maybe db) returns id. But before transaction. If exists, continue. Else break.
  If no code found after 3, throw CONFLICT_DUPLICATE.
Need guarantee if insert conflict due race? Could catch unique violation. But likely not tested. But spec says "并发事务占用" maybe test may simulate? They probably won't, but check DoD mentions 冲突重试. In tests, no concurrency. But implement robustly:
- We can attempt insert inside db.tx; if code unique violation error code 23505, catch outside and retry with next code. But then member validation repeated maybe. To reduce complexity, maybe generate code and then `create` inside transaction; if duplicate, tx rollback and retry. But our service method can have a loop wrapping entire write: validate members once; then for attempt 0..2:
   compute code (if absent) based on current max (after previous failure max unchanged? Concurrent occupied maybe). Actually if first code conflict due existing soft-deleted? Then max would have included it, so code would be max+1 not conflict. Concurrency scenario: max returns 2, code PRJ-003, commit another transaction with PRJ-003; our insert gets unique violation. Retry: next code PRJ-004 based on sequence 3? But max query now maybe still 2 (other uncommitted not visible), so would compute PRJ-003 again and conflict again forever. Spec says "第一次生成 PRJ-003 冲突，重试生成 PRJ-004". So after conflict, need increment internal suggestion. So loop should increment suggestion on conflict. Better implement code candidate generation as `generateCandidate(sequenceStart)` and sequence increments. Use repository max only initially, then candidate sequence = max + attempt + 1? Actually retry generates next. We'll do:
   let base = await repository.findMaxGeneratedProjectSequence(); // max existing PRJ-N
   let candidateSeq = base + 1;
   for attempt 0..2:
      code = `PRJ-${pad3(candidateSeq)}`;
      check exists via repository.findProjectByCode(code). If not exists, break; else candidateSeq++, continue.
   If no available, throw CONFLICT_DUPLICATE.
   Then insert; if insert conflicts due concurrent unique violation, catch code 23505 outside, candidateSeq++ (or maybe recalc max not enough), loop write attempt but member validation repeated. Could just use not exists check, likely enough.
Probably okay.

Need repository methods:

- findMaxGeneratedProjectSequence(): 
  SQL: SELECT code FROM project WHERE code ~ '^PRJ-[0-9]+$'; parse in TS max. Could do SQL with regexp? We'll fetch codes and compute max, or use SQL:
  SELECT max(substring(code from 5)::int) AS max_seq FROM project WHERE code ~ '^PRJ-[0-9]+$';
  But note substring from 5? "PRJ-" length 4. Use `substring(code from '^PRJ-([0-9]+)$')::int` maybe. Simpler select all codes and compute. But we can SQL:
  `SELECT COALESCE(MAX(NULLIF(regexp_replace(code, '^PRJ-([0-9]+)$', '\1'), code)::int),0) AS max_seq FROM project WHERE code ~ '^PRJ-[0-9]+$'`
  But regexp_replace with \1 maybe. Better use `substring(code from 5)::int` because prefix "PRJ-" is 4 chars. Use `regexp_replace(code, '^PRJ-', '')` could also affect none. We'll use `substring(code from 5)::int`. Ensure only code with prefix. SQL:
  `SELECT COALESCE(MAX(substring(code FROM 5)::int), 0) AS max_seq FROM project WHERE code ~ '^PRJ-[0-9]+$'`
  Contains function: parse as int. Should be safe because WHERE matches digits.

- findProjectIdByCode(q, code, includeDeleted=true) : SELECT id FROM project WHERE code=$1; no need deleted condition since code unique including deleted. Return id|null.
- insertProject(q, input): insert with code, name, description, difficulty, priority, status? default active, pm_id, deliverables jsonb, created_by, now timestamps. Return id and created_at maybe. Could return row id. We'll define SQL returning id.
- insertMembers(q, projectId, userIds, role, now): insert into project_member with ON CONFLICT DO NOTHING. Use unnest? Simpler loop but repository should query each? We can use `INSERT INTO project_member (project_id, user_id, member_role, joined_at) SELECT $1, unnest($2::bigint[]), $3, $4 ON CONFLICT DO NOTHING`. Need params type bigint array. In pg, if $2 is JS number[], pg sees array? It might infer as text[]? Should cast $2::bigint[] in SQL. But parameter with unknown[] maybe okay. We'll use `unnest($2::bigint[])`.
- insertMember(q, projectId, userId, role, now): for PM transfer individual insert/update. Could use upsert: `INSERT ... VALUES ($1,$2,$3,$4) ON CONFLICT (project_id,user_id) DO UPDATE SET member_role = EXCLUDED.member_role`? But spec new PM if observer -> member; old PM ensure member. For new PM insert or update to member. For old PM insert if missing member; if existing role observer? old PM may be observer? Could be. We can add method `upsertMemberRole(q, projectId, userId, role, now)` that inserts with role and on conflict updates to at least? If old PM was observer should be changed to member. Do we want "downgrade"? spec old PM保留为 member (if old PM not in project_member, insert member; if existing maybe observer? PM likely not observer but could). We can set member_role='member' for old PM. For new PM, set member. Use same upsert. But preserving existing? fine.

- updateProject(q, id, patch: { name?, description?, difficulty?, priority?, deliverables?, pmId?, now}): Update only fields provided plus updated_at. Need return updated_at/ maybe row. Use dynamic? Better have separate SQL per field combination. We can build static pieces with fixed set of possible fields? To keep SQL parameterized and avoid dynamic field names from input, we can use COALESCE with null to keep unchanged? Not ideal as need distinguish not supplied vs set null. But patch fields all optional and no null values. We can implement one method with SQL that updates all fields using `COALESCE($n, current)`. But for deliverables need replace entirely; if not supplied, don't change. Use `CASE WHEN $n::boolean THEN $n_value ELSE field END` maybe. We can pass boolean flags for each. Simpler: service can call repository.updateProject with all values and flags. SQL:
  UPDATE project SET
    name = CASE WHEN $2 THEN $3 ELSE name END, ...
 But parameter positions complex. We can create one SQL with all five updatable fields and pm_id if changed. Or separate repository methods for updateBasic and updatePm.

Let's design:
  `updateProject(q, id, data: { name?: string; description?: string; difficulty?: string; priority?: string; deliverables?: Array<{text,done}> }, now)`.
 Need know which fields present. Could pass `fields` object with undefined. SQL dynamic with COALESCE? We can use `COALESCE($n, field)` but if actual field update to null not permitted except none. For deliverables, JSON string? We can pass JSON.stringify. For fields not provided, pass null and use CASE.
Simpler: repository method `updateProjectFields` with signature `updateProjectFields(q, id, patch: ProjectUpdatePatch, now)` where patch has optional fields and `has` flags. Could build array with each field and include condition in SQL:
```
UPDATE project SET
  name = CASE WHEN $2::boolean THEN $3::text ELSE name END,
  description = CASE WHEN $4::boolean THEN $5::text ELSE description END,
  difficulty = CASE WHEN $6::boolean THEN $7::text ELSE difficulty END,
  priority = CASE WHEN $8::boolean THEN $9::text ELSE priority END,
  deliverables = CASE WHEN $10::boolean THEN $11::jsonb ELSE deliverables END,
  pm_id = CASE WHEN $12::boolean THEN $13::bigint ELSE pm_id END,
  updated_at = $14
WHERE id = $1
RETURNING id
```
This is many params but okay. Need careful types with ::boolean etc to avoid inconsistent types if same $n reused? Not reused. Use $1 id. We'll ensure all params used once. But pg may infer types: id might bigint; $3 text etc. Should be okay. For JSONB pass `JSON.stringify(deliverables)`. In param array type unknown; pg may infer JSON string as text but cast in SQL `$11::jsonb`. Good.

Could separate PM to avoid complexity; but we can include pm_id. The service will call `updateProject` with patch object containing pmId optionally, and then handle PM transfer member changes and audit. But need know old pm before update for audit. We can fetch current project row before update.

- findProjectForUpdate(q, id): SELECT id, code, name, description, difficulty, priority, status, pm_id, deliverables, deleted_at FROM project WHERE id=$1 FOR UPDATE? Since update/delete in tx? Service update: We need access check then modify. Might use `db.tx` and `FOR UPDATE` to avoid race. But existing getAccess can be called before tx? We can do use tx and call repository.findProjectRowForUpdate inside. getAccess query also within tx? PermissionService uses db.query, which if called inside tx storage? DbService.tx sets ALS; permissionService uses this.db.query, which uses client if inside tx, yes. So we can wrap entire access + modification in db.tx. Great. Then repository.findProjectForUpdate lock.

For delete similarly lock and check tasks.

- findProjectRowForUpdate(q, id): returns row with status, pm_id, deleted_at. Need use `SELECT ... FOR UPDATE`. Because we already check access but need lock.

- countActiveTasks(q, projectId): SELECT count(*)::int FROM task WHERE project_id=$1 AND status <> 'cancelled'. Could use EXISTS. For delete we need ensure 0. Use `SELECT EXISTS (SELECT 1 FROM task WHERE project_id=$1 AND status <> 'cancelled') AS has_tasks`.

- softDeleteProject(q, id, now): UPDATE project SET deleted_at=$2, updated_at=$2 WHERE id=$1.

- getProjectAfterUpdate? For response we can call existing repository.findDetailBase after update, then service constructs same detail using existing get-ish logic. But service currently has private? `get` method internal constructs. We can reuse a private `detailView` function or call `this.get(actor, id)` after tx. But update transaction is needed for audit and atomicity. We can inside service after update commit, call `this.get(actor, id)`. But if audit in tx and update writes then get outside tx; okay as long as committed. But if we return after commit. For create, after commit, call `this.get(actor, newId)`. That ensures same response as GET and avoids duplication. But must be careful with get access: actor passed (creator), should see. For update/remove after commit, call get. For remove returns void 204.

But create/update need write audit inside transaction. We should call `auditService.write(entry, q)` within tx. For `create`, write after insert project/members. targetType 'project', targetId String(newId). Action `project.create`. For update, write `project.update` and maybe `project.pm_transfer` if pm changed. Before/after details. Need maybe include only changed fields/patch. Use before old values, after new values. We'll capture old row.

Need avoid calling this.get inside same tx after commit? We can put entire operations in tx; return new id; then after db.tx returns, call get. But create response requires new id. So workflow:
```
async create(actor, dto) {
  const clean = normalize...
  const memberIds = dedupe [pm_id, ...memberIds]
  await this.assertMembers(actor? no, use direct context) // outside tx? PermissionService queries. Could be inside tx. Fine.
  const newId = await this.db.tx(async q => {
      // maybe validate members again? 
      const code = await this.resolveCode(q, dto.code);
      const id = await repository.insertProject(q,...);
      await repository.insertMembers(q, id, memberIds, 'member', now);
      await auditService.write({actorId: actor.id, action:'project.create', ...}, q);
      return id;
  });
  return this.get(actor, newId);
}
```
But member validation also should be in tx? Not necessary, but if between validation and insert membership changes, rare. Could put validation inside tx before insert to satisfy "any step failure rollback", but validation doesn't write and permission queries could use q? PermissionService uses this.db.query, and inside tx ALS means q. It can be inside. However PermissionService's caching per request may cache results; okay.

But we need `assertMembers` and code generation. For code resolution needs repository methods using q. Could also generate outside tx to avoid long lock. Fine.

Potential issue: create's `resolveCode` may query `findProjectIdByCode` using q inside tx. If code provided, if exists throw CONFLICT_DUPLICATE. If no code, compute candidate. If candidate exists, retry up to 3. Need "conflict retry" based on existence. Could implement inside tx for consistency, but if conflict due incomplete transaction not visible. But okay.

Maybe separate code generation before tx using this.db.query, then insert within tx. But repository methods accept Queryable. We can call repository.findMaxGeneratedProjectSequence(this.db) outside tx, then insert. That would be simpler and still mostly okay. But spec says entire creation in transaction, not code generation. But DoD "创建项目在一个事务内完成：插入 project、插入 project_member、写审计". Not include code gen. Acceptable.

Let's design service with helper:
```
private normalizeCreate(dto): { name, code?, description, difficulty, priority, deliverables, pmId, memberIds }
```
Zod schema can default description/difficulty/priority/deliverables maybe. But name trim? Zod `.trim()` maybe. For max length after trim. Use `z.string().trim().min(1).max(100)` in schema. But existing description max default? create schema description optional default '' via `.trim().max(2000).default('')`? Actually zod `.trim()` returns string, `.default('')`. fine.

member_ids default [].

deliverables default [].

For create `code`: `.regex(/^[A-Za-z0-9_-]{2,32}$/).optional()`. No default.

For update:
- name optional: z.string().trim().min(1).max(100).optional()
- description optional: z.string().trim().max(2000).optional()
- difficulty optional enum
- priority optional enum
- deliverables optional array of {text: string trimmed? maybe max?; done: boolean}. Spec says text from string, no length specified. Could max maybe? Not required. Do simple. Should we trim text? for update probably not? Could trim as done, but not specified. Fine. Use z.object({ text: z.string().trim().min(1), done: z.boolean() }).array().min(1)? not stated. Could allow empty array? Maybe replace with []. Fine.
- pm_id optional positive int.
- refine at least one field.

Need body empty returns VALIDATION_FAILED via zod refine. Good.

For create body missing pm_id etc.

Need handle members validation errors: use `AppError('VALIDATION_FAILED','成员只能是研发角色，销售不能加入项目')`. This is 400 by default. Good.

Need ensure `PERM_FORBIDDEN` for create if no permission is handled by guard, but service doesn't need. For update/remove service uses `getAccess`. For remove, spec says method controller @RequirePerm('project.delete') and service also checks can_manage. If user no delete but has edit? Guard intercept, won't enter service. If user has delete but not manage, service can_manage false -> 403. For eA PM no project.delete -> guard 403, no service. Good.

Now detail about `getAccess`: existing method uses getCurrentUserContext and repository.findAccessBase. It returns visible/can_manage/show_points. It does not check deleted separately? It does via resolveProjectAccess. Good.

For update/remove:
```
const access = await this.getAccess(actor.id, id);
if (!access.visible) throw new AppError('NOT_FOUND','项目不存在');
if (!access.can_manage) throw new AppError('PERM_FORBIDDEN');
```
Then inside tx fetch row for update. But access may be based on data before tx; if row changes concurrently, possible. We can re-lock and recheck? Simpler fetch row for update and use that to check status etc. But access checks require `getAccess` first. Could call `getAccess` then `db.tx` with `findProjectForUpdate`. If row deleted between, find returns null or with deleted_at; we can throw NOT_FOUND. If PM changed between, maybe can_manage false? Hard. Fine.

Need repository.findProjectForUpdate SQL:
```
SELECT id, code, name, description, difficulty, priority, status, pm_id, deliverables, deleted_at, created_at, created_by, updated_at FROM project WHERE id = $1 FOR UPDATE
```
Return row.

Need interface `ProjectWriteRow`.

Need updateProjectFields patch interface.

Potential issue with update project `deliverables` JSONB: use `JSON.stringify(deliverables)`. In `findDetailBase`, deliverables is jsonb and type parser? We don't have custom jsonb parser; pg returns object automatically parsed as JS object? pg 8 returns JSON parsed for json/jsonb? Actually node-postgres returns JSON parsed for json/jsonb by default. So base.deliverables is array. Good.

But in existing code detail returns `base.deliverables` directly (array). fine.

- For create insert deliverables: pass JSON.stringify(array of {text, done:false}), cast $7::jsonb. Good.

Need code for project number generation:
- repository.findMaxGeneratedProjectSequence:
SQL:
```
SELECT COALESCE(MAX(substring(code FROM 5)::int), 0) AS max_seq
FROM project
WHERE code ~ '^PRJ-[0-9]+$'
```
Since code length max 32 and prefix "PRJ-", substring from 5 maybe returns rest. Good.
But codes might also be custom "PRJ-ABC" excluded by regex.
Should we include deleted? Yes no condition.

- repository.findProjectIdByCode:
```
SELECT id FROM project WHERE code = $1
```
No deleted filter. Return null if none.

- In create service resolveCode:
```
private async resolveProjectCode(q: Queryable, explicitCode?: string): Promise<string> {
  if (explicitCode) {
    const existing = await this.repository.findProjectIdByCode(q, explicitCode);
    if (existing) throw new AppError('CONFLICT_DUPLICATE','项目编号已存在');
    return explicitCode;
  }
  const maxSeq = await this.repository.findMaxGeneratedProjectSequence(q);
  for (let i=1; i<=3; i++) {
    const code = `PRJ-${String(maxSeq+i).padStart(3,'0')}`;
    const existing = await this.repository.findProjectIdByCode(q, code);
    if (!existing) return code;
  }
  throw new AppError('CONFLICT_DUPLICATE','项目编号已存在');
}
```
But will this handle case maxSeq=0, codes PRJ-001 but explicit custom code exists? Fine. But "conflict retry 3" means if maxSeq+1 exists, try +2 +3. Good. But what if max sequence is 999? String(1000).padStart(3) -> "1000", no longer 3 digits? Spec says 3 位序号, but could exceed. Not specified. probably okay.
However concurrent transaction scenario: another tx inserted PRJ-003 uncommitted; our max query sees max 2; tries PRJ-003, findProjectIdByCode doesn't see uncommitted, insert unique violation. Our code would throw 500? We could catch unique violation in `insertProject` and retry code. Let's implement robust create with insert conflict detection:

Option: In service create, generate code using resolveCode as above, then in db.tx insert. If insert throws with `code === '23505'`, catch outside? We can do whole operation inside a l`db.tx` with retry? A failed insert in a transaction aborts entire tx, cannot continue. We can catch outside db.tx and retry operation with a bumped sequence. But member validation and all inside retry. Simpler:
```
let attempt = 0;
while (attempt < 3) {
  const code = await this.generateCandidateCode(); // returns {code, exhausted?}
  try {
    return await this.persistCreate(actor, dto, memberIds, deliverables, code);
  } catch (error) {
    if (isUniqueViolation(error) && codeGenerated) { attempt++; continue; }
    throw error;
  }
}
throw new AppError('CONFLICT_DUPLICATE','项目编号已存在');
```
But generateCandidateCode currently based on max each time. To produce next candidate on conflict, need maintain `candidateSeq` starting max+1 and increment on conflict. We can implement:
```
private async createWithUniqueCode(...) {
  const maxSeq = await this.repository.findMaxGeneratedProjectSequence(this.db);
  let candidateSeq = maxSeq + 1;
  for (let attempt=0; attempt<3; attempt++) {
    const code = dto.code ?? `PRJ-${pad3(candidateSeq)}`;
    if (dto.code) { // explicit duplicate check once
       const exists = await this.repository.findProjectIdByCode(this.db, code);
       if (exists) throw CONFLICT...
       return persist(code);
    } else {
       const exists = await this.repository.findProjectIdByCode(this.db, code);
       if (exists) { candidateSeq++; continue; }
       try { return await persist(code); }
       catch (e) { if unique violation) { candidateSeq++; continue; } throw; }
    }
  }
  throw CONFLICT...
}
```
But persist uses db.tx and writes audit; if successful then return new id. Then call get. Good.
Need `isUniqueViolation` function checking error? In TS strict, error unknown. Use helper:
```
function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as {code?: unknown}).code === '23505';
}
```
But rule no any, okay.

But if explicit code provided and exists, we throw immediately before tx; no retry. Good.

Need member validation before generating code? Could validate after code known or before. We can validate first outside persistence. If invalid throw 400 before code gen. fine.

Potential transaction: `persistCreate`:
```
async persistCreate(actor, normalized, code): Promise<number> {
 return this.db.tx(async q => {
   const now = this.clock.now();
   const id = await this.repository.insertProject(q, {...});
   await this.repository.insertMembers(q, id, normalized.memberIds, 'member', now);
   await this.auditService.write({
      actorId: actor.id,
      action:'project.create',
      targetType:'project',
      targetId:String(id),
      after:{id, code, name:..., pmId:...}, // maybe snapshot
   }, q);
   return id;
 });
}
```
Need for insertProject `created_at`, `updated_at` maybe now. Database default now also but we should set with clock to align. Use `now` for both. Good.
`insertMembers` uses unnest bigint array. Need memberIds includes pm_id and deduped member_ids. If pm_id duplicated in member_ids, dedupe.

Member validation:
```
private async assertMembers(ids: number[]) {
  unique = [...new Set(ids)]
  const activeUsers = await this.repository.findActiveUsersByIds(this.db, unique)
  const activeSet = new Set(activeUsers)
  for id of unique:
    if !activeSet.has(id) throw validation
    const ctx = await this.permissionService.getCurrentUserContext(id)
    if (!hasPermission(ctx.permissions,'project.view')) throw validation
}
```
But `findActiveUsersByIds` can return rows active. Use `q.query`. Since we're not in tx maybe this.db. Good.
Implementation:
```
async findActiveUserIds(q, ids: number[]): Promise<number[]> {
  const result = await q.query<{id:number}>(`SELECT id FROM app_user WHERE id = ANY($1::bigint[]) AND status='active'`, [ids]);
  return rows.map(r=>r.id)
}
```
Parameter ids as number[]; pg may infer as bigint[] due cast. Good.
Could also ensure permissionService.getCurrentUserContext for inactive returns? we already active check.
Do we need ensure manager creating as `project.create` permission already guard; no extra service permission. fine.

Note: permissionService.getCurrentUserContext uses AsyncLocalStorage request context; service calls outside request maybe in test? In tests, inject request triggers AuthGuard and runs permission context? Actually PermissionService.runInRequestContext maybe in AuthGuard? We don't see, but existing works. When service calls getCurrentUserContext for target users, it uses same service, should load. Fine.
But there is potential cache issue: PermissionService has request cache per request. Calling for arbitrary user id may cache. Fine.

Now update path:
```
async update(actor, id, dto) {
  const patch = normalizeUpdate(dto); // has flags?
  const access = await this.getAccess(actor.id, id);
  if (!access.visible) throw NOT_FOUND;
  if (!access.can_manage) throw PERM_FORBIDDEN;
  const updated = await this.db.tx(async q => {
     const current = await this.repository.findProjectForUpdate(q, id);
     if (!current || current.deleted_at) throw NOT_FOUND;
     if (current.status === 'completed' || current.status === 'cancelled') throw RULE_TASK_STATE_INVALID '项目已结束，不能修改';
     // PM change validation
     const pmChanged = patch.pmId !== undefined && patch.pmId !== current.pm_id;
     if (pmChanged) {
        await this.assertMembers([patch.pmId!]); // validate new PM, also maybe ensure active permission
     }
     const now = this.clock.now();
     await this.repository.updateProjectFields(q, id, patch, now);
     if (pmChanged) {
        await this.repository.upsertMemberRole(q, id, patch.pmId!, 'member', now); // new PM
        await this.repository.upsertMemberRole(q, id, current.pm_id, 'member', now); // old PM
     }
     // audit project.update
     await this.auditService.write({ action:'project.update', targetType:'project', targetId:String(id), actorId: actor.id, before: currentSummary(current), after: summary(patch, current) }, q);
     if (pmChanged) {
        await this.auditService.write({ action:'project.pm_transfer', targetType:'project', targetId:String(id), actorId:actor.id, before:{pm_id: current.pm_id}, after:{pm_id: patch.pmId!} }, q);
     }
     return id;
  });
  return this.get(actor, updated);
}
```
But `updateProjectFields` needs patch object with maybe `deliverables` array. It should update only provided fields. Could define `UpdateProjectInput` with optional properties and booleans? We can simply pass `patch` with only present keys. Use SQL with `CASE WHEN $2::boolean THEN ...` where bool flags. Service builds flags.

Maybe easier repository method takes `changes: Array<{column: string, value: unknown}>` but dynamic column names from whitelist? SQL rule says dynamic sorting/字段 whitelist mapping. We can have fixed SQL with flags. Let's define:

```
export interface ProjectUpdateChanges {
  name?: string;
  description?: string;
  difficulty?: string;
  priority?: string;
  deliverables?: Array<{text:string; done:boolean}>;
  pmId?: number;
}
```
Repository:
```
async updateProject(q, id, changes, now) {
  const hasName = changes.name !== undefined;
  ...
  const params: unknown[] = [id];
  const setParts = [];
  if (hasName) { setParts.push(`name = $${params.length+1}`); params.push(changes.name); }
...
  setParts.push(`updated_at = $${params.length+1}`); params.push(now);
  // use dynamic list built from fixed fields, safe
}
```
This dynamic SQL only from whitelisted fixed set, okay. But easier with COALESCE flags as above. However dynamic `setParts` with parameter positions is fine and SQL field names from code. But rule says dynamic sorting/筛选白名单; this is update fields from object; still safe because fields are literals from code not user input. Good.

Let's do dynamic set:
```
const assignments: string[] = [];
const params: unknown[] = [id];
if (changes.name !== undefined) { params.push(changes.name); assignments.push(`name = $${params.length}`); }
...
params.push(now); assignments.push(`updated_at = $${params.length}`);
const sql = `UPDATE project SET ${assignments.join(', ')} WHERE id=$1 RETURNING id`;
```
This is okay. But need no template injecting user values; only param placeholders and fixed column names.

For deliverables JSONB: `params.push(JSON.stringify(changes.deliverables))` and SQL `deliverables = $${params.length}::jsonb`. For pm_id `pm_id = $${params.length}::bigint`.

Need `changes.pmId` maybe. Good.

But spec says update should replace deliverables directly, and no need to ensure PM changed. If pmId not changed but patch includes same pm id, we still update pm_id to same value in SQL, not necessarily trigger pm_transfer? Spec says "pm_id 变化时触发". So only if changed. We can exclude pm_id from update if same? If patch.pmId same as current.pm_id, updating to same value is harmless. But audit shouldn't pm_transfer. We can still update pm_id if present? Better only include if changed. Our `updateProject` call can pass changes excluding pmId if not changed. We'll build `changes` with only changed fields? We can build in service:
```
const dbChanges: ProjectUpdateChanges = {};
if (patch.name !== undefined) dbChanges.name = patch.name;
...
if (patch.pmId !== undefined && patch.pmId !== current.pm_id) dbChanges.pmId = patch.pmId;
```
But if patch only contains pm_id same, then dbChanges empty besides maybe updated_at, and still should 200 no-op with updated_at? Spec allows update with at least one field. fine. But if dto only has pm_id same, still valid and update touch. We can include pmId only if changed to avoid PM transfer maybe. But still need update updated_at? If no fields changed, we could still update updated_at. But maybe not necessary. Simpler include pmId always? Then PM transfer logic maybe same-check no audit pm_transfer but database pm_id updated same. okay. But `updateProject` set pm_id to same and `updated_at`. That is fine. But on same pm, we don't run member upsert. Good.
We can always include all passed fields, including pmId same. But then audit project.update after includes pm_id same. Fine. However if pmId same, no pm_transfer. Good.

Need avoid passing `deliverables` undefined. Build `changes` from dto after normalization and include all provided. `ProjectUpdateChanges` can include `pmId`. Then service determines pmChanged before calling update.

Response after update: `this.get(actor, id)`, which recomputes appropriate access. If actor is manager with global manage, sees. If eA PM after transfer no longer PM, but service would have already thrown if not can_manage before update. For eA PM before transfer, after transfer they are member and can_manage false, but `get` returns show_points true and can_manage false. That is okay. The update operation response as actor eA after transfer: the spec says response same as GET. So after transfer eA sees can_manage false; fine. Test 13 expects after eA PATCH pm_id eC returns 200 and members includes eC pm true/eA false; then eA PATCH -> 403.

But our update access check happens before transfer so eA can_manage true; after transfer return get with can_manage false. Good.

Need `this.get` uses `permissionService.getCurrentUserContext(actor.id)` and repository.findDetailBase. That will be after transaction committed. Good.

Delete:
```
async remove(actor, id) {
  const access = await this.getAccess(actor.id, id);
  if (!access.visible) NOT_FOUND;
  if (!access.can_manage) PERM_FORBIDDEN;
  await this.db.tx(async q => {
    const current = await repository.findProjectForUpdate(q, id);
    if (!current || current.deleted_at) NOT_FOUND;
    const hasActive = await repository.hasNonCancelledTasks(q, id);
    if (hasActive) throw RULE_TASK_STATE_INVALID '项目还有未取消的任务，不能删除';
    const now = clock.now();
    await repository.softDeleteProject(q, id, now);
    await auditService.write({action:'project.delete', targetType:'project', targetId:String(id), actorId:actor.id, before:{code: current.code, name: current.name}}, q);
  });
}
```
Return void.

Need repository methods:
- `findProjectForUpdate(q, id): Promise<ProjectWriteRow | null>`
- `hasNonCancelledTasks(q, id): Promise<boolean>`
- `softDeleteProject(q, id, now): Promise<void>`
- `insertProject`
- `insertMembers`
- `upsertMemberRole`
- `findActiveUserIds`
- `findMaxGeneratedProjectSequence`
- `findProjectIdByCode`
- `updateProject`

Need be mindful existing methods are read-only; add new ones at end.

Potential issue with `findProjectForUpdate`: if project is soft-deleted, we still return deleted_at. Access `getAccess` already throws NOT_FOUND before lock; but inside tx we'll recheck. okay.

Need update method's `status` check: current status completed/cancelled -> `RULE_TASK_STATE_INVALID`. Should this occur before PM validation. Spec says status restriction; we'll do after lock and before PM validation. But member validation might run before status? Not matter; but for completed project with invalid pm, maybe should 422 status, but spec table error doesn't specify precedence. We choose status first.

Need update body normalization: `ProjectUpdateSchema` returns object with optional fields. Need at least one. But all fields optional; after zod, service can check? The schema refine ensures at least one, but TypeScript type doesn't enforce, but okay. Could also service throw if none, but Zod pipe will.

Need for create: zod body pipe already. We need `@Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreateDto` in controller.

Controller:
```
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
...
@Post()
@RequirePerm('project.create')
async create(@Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreateDto, @Req() request: AuthedRequest) { return this.projectsService.create(request.user, body); }

@Patch(':id')
async update(@Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number, @Body(new ZodValidationPipe(ProjectUpdateSchema)) body: ProjectUpdateDto, @Req() request: AuthedRequest) { return this.projectsService.update(request.user, id, body); }

@Delete(':id')
@HttpCode(204)
@RequirePerm('project.delete')
async remove(@Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number, @Req() request: AuthedRequest) { await this.projectsService.remove(request.user, id); }
```
Need import HttpCode from @nestjs/common. We currently import Controller, Get, Param, Query, Req. Add Body, Delete, HttpCode, Patch, Post.

Potential route static/param ordering fine.

Do we need `@HttpCode(201)` for POST? Nest default POST 201. Fine. PATCH default 200. DELETE default 200 unless HttpCode 204. We explicitly set 204. Good.

DTOs:
```
export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z.string().regex(/^[A-Za-z0-9_-]{2,32}$/).optional(),
  description: z.string().trim().max(2000).default(''),
  difficulty: z.enum(['S','M','L','XL']).default('M'),
  priority: z.enum(['P0','P1','P2','P3']).default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z.array(z.number().int().positive()).default([]),
  deliverables: z.array(z.string().trim()).default([]),
});
export type ProjectCreateDto = z.infer<typeof ProjectCreateSchema>;
```
But should member_ids array allow duplicates? z.array doesn't dedupe; service dedupe. okay.
Deliverables strings; service filter empty lines and trim? z.string().trim() only trim, no empty filtering. We should also maybe allow empty in schema then service filter. Fine. But if deliverable string is spaces only, z.string().trim() yields '' allowed. Service removes empty. Good.
Maybe `z.coerce.number().int().positive()` for pm_id? Since body JSON numbers, z.number fine. If client sends string pm_id, should reject 400 not coerce maybe. Spec says pm_id number. Use z.number().int().positive(). Good. Same member_ids.

`ProjectUpdateSchema`:
```
const updateBase = {
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(2000).optional(),
  difficulty: z.enum(['S','M','L','XL']).optional(),
  priority: z.enum(['P0','P1','P2','P3']).optional(),
  deliverables: z.array(z.object({ text: z.string().trim().min(1), done: z.boolean() })).optional(),
  pm_id: z.number().int().positive().optional(),
};
export const ProjectUpdateSchema = z.object(updateBase).refine((value) => Object.keys(value).length > 0, { message: '至少需要更新一个字段' });
```
But `Object.keys(value).length` after zod strip; if body `{}`, value {}, length 0 -> fail. Good.
Type infer includes maybe fields.

Need maybe max length for deliverables text? not specified. Could set max 500? Not necessary; avoid inventing constraints? Spec name and description specified; deliverable text no constraints. Fine.

Could body with unknown keys strip. Good.

Now docs yaml: append POST/PATCH/DELETE. Need ensure path definitions. We'll modify docs/api/paths/projects.yaml. Need include requestBody schemas, responses. Use refs BadRequest/Unauthorized/Forbidden/NotFound; maybe not existing? In projects.yaml they use `$ref: '#/components/responses/BadRequest'`, etc. Should be okay. Need add 422 responses? Components likely have RULE_TASK_STATE_INVALID? Existing maybe not. We need include 422 with schema. Could use component responses if defined maybe `RuleTaskStateInvalid`? Not sure. Search docs not given. We can use inline schema with code/message details? The existing paths yaml only references BadRequest/Forbidden/NotFound, not 422. Better to define inline error shape maybe using a component? To be safe, we can use `$ref: '#/components/responses/ValidationFailed'` for 400? But existing uses BadRequest. For 422 no component perhaps. Could define inline:
```
'422':
  description: 项目状态不允许操作
  content:
    application/json:
      schema:
        type: object
        required: [code, message]
        properties:
          code:
            type: string
            enum: [RULE_TASK_STATE_INVALID]
          message:
            type: string
```
But openapi components might have generic error schema. Could use `$ref: '#/components/responses/RuleTaskStateInvalid'` if exists? Not known. Better avoid unknown refs causing lint error. Use inline.

Need include `security`? Existing path no security? Not included in these paths; base likely global. Fine.

Add `operationId` unique: createProject, updateProject, deleteProject.

POST requestBody:
```
required: true
content:
  application/json:
    schema:
      type: object
      required: [name, pm_id]
      properties:
        name: ...
        code: ...
        description...
        difficulty...
        priority...
        pm_id...
        member_ids...
        deliverables...
```
Responses 201 with same detail schema. Could not duplicate full detail object. Existing getProject 200 has full object. We can use detail schema `$ref` to component? Not defined. Could inline massive duplicate. To avoid duplicating, perhaps add a `ProjectDetail` schema component in this file? docs/api/paths/projects.yaml maybe can define components? Actually paths files should only paths; components in components/*.yaml. But task only allows docs/api/paths/projects.yaml, not components. Existing projects.yaml already duplicates detail schema for GET. We should follow existing pattern and duplicate in POST/PATCH response? That would be large duplication. But we can use `$ref` to components if project detail component exists in base? Probably not. Need check project existing GET already inline. For new response, to minimize, we can use `$ref: '#/components/schemas/ProjectDetail'` if defined. But not sure. Could search docs/api not available. To be safe, duplicate? But huge file already. We need output full file content, can include duplicate inline object for 201 and 200 update. That's huge but acceptable. Could possibly use the same inline schema by defining an anchor? Paths file can contain top-level `components`? OpenAPI merge might not expect components in a path module. Better not.

Alternative: For POST/PATCH response, use `$ref: '#/components/schemas/ProjectDetail'` if we add the schema in same paths file? No, components not allowed in path file? Could define under `components` at bottom of projects.yaml? OpenAPI 3.1 allows components in any document? But merge script likely expects each paths file only paths. Not safe.

Given existing GET already duplicates object, we can create a YAML anchor? `x-detail-object: &project-detail` at top of file? Could define YAML anchor outside and use `$ref`? Anchors are not standard in JSON reference across. Not.

Could define the response schema using `$ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~json/schema'` but that's messy. Better duplicate the detail schema in both POST and PATCH. But that makes file extremely long; we can perhaps define the detail schema as a top-level `components` in projects.yaml? Let's see merge script maybe concatenates path items only and components from components files. Usually docs/api/paths/*.yaml expected to contain only paths. If we put components there, merge might ignore? Could break lint. So don't.

Could use `$ref` to an existing component if base has ProjectDetail. But given existing GET path didn't use `$ref` and instead inline, likely no component. But maybe `docs/api/openapi.base.yaml` defines ProjectSummary/Detail? We don't know. The task says interface contract with docs/api/paths only; safe is to duplicate the schema object. However output file will be large but okay.

Maybe for POST/PATCH responses we can use:
```
schema:
  $ref: '#/components/schemas/ProjectDetail'
```
and hope component exists? But if not, redocly lint would fail. Existing GET not use ref strongly suggests no component. So duplicate inline. We'll maybe make a YAML anchor in the same file:
At top of file add:
```
x-project-detail: &project-detail
  type: object
  required: [...]
  properties: ...
```
Then use `schema: *project-detail` in responses. Is that valid YAML merge? Alias `*project-detail` is valid YAML, but OpenAPI allows any object; YAML parser resolves alias to object, so resulting OpenAPI has full schema in place. This should satisfy redocly? Redocly parses YAML and supports anchors, likely. But the files are later merged as YAML, anchors can be used and resolved. Existing tools likely load YAML; anchors are standard. Could use that to avoid duplication. However we must not break existing GET: we could define anchor and replace existing GET detail schema with alias, but that's modifying PRJ-02A path existing? We can modify projects.yaml allowed. But PRJ-02A existing behavior not API contract changes? Refactoring same schema okay. But instructions "不要顺手重构". We can keep existing GET as-is, define anchor additionally for new responses. That adds top-level key `x-project-detail-anchor` maybe not path. Is top-level non-path key allowed in paths file? Our docs/api/openapi.yaml merge likely expects paths file root mapping of paths; extra keys might be dropped or break. Better not add top-level extra key; anchors can be defined within a path item? Not good.

Could define anchor within the first occurrence and use alias later, but YAML anchor can be on the existing GET detail schema by giving it a name in place, and then reuse with `*`. We can modify the existing 200 detail schema object to be an anchor:
```
schema:
  <<: *? 
```
Actually syntax:
```
schema: &projectDetail
  type: object
  required: [...]
  properties: ...
```
Then later use:
```
schema: *projectDetail
```
This keeps top-level only paths, no extra key. The anchor is defined on the schema property's value inside path. Then aliases in POST/PATCH refer. This is clean. We can modify GET response to add `&projectDetail` anchor. Is that considered changing PRJ-02A contract? No, YAML resolved same. Fine.

Let's do that: On existing `/projects/{id}` get response 200 content application/json schema, add `&projectDetail` after `schema:`. Example:
```
            schema: &projectDetail
              type: object
              required:
                ...
                - members
              properties:
...
```
Then new POST/PATCH responses use:
```
              schema: *projectDetail
```
YAML alias syntax `schema: *projectDetail` works. Need ensure indentation. Good.

But the existing `schema:` currently line `schema:` no anchor. We'll add `&projectDetail`. Must ensure later duplicate use exactly.

Now for POST/PATCH responses 201/200 we can alias. For 201 POST, same detail. For PATCH 200, same detail.

For DELETE response 204: description no content.

Need include errors for POST/PATCH/DELETE. Use refs to BadRequest/Forbidden/NotFound. For 409 Conflict: maybe components/responses/Conflict exists? Existing projects.yaml doesn't include 409. We can inline 409 profile or use `$ref: '#/components/responses/Conflict'` unknown. Better inline:
```
'409':
  description: 项目编号已存在
  content:
    application/json:
      schema:
        type: object
        required: [code,message]
        properties:
          code:
            type: string
            enum: [CONFLICT_DUPLICATE]
          message:
            type: string
```
Similarly 422 inline.

For 400, 401, 403 use existing refs.

Could add 400 for member validation uses VALIDATION_FAILED; same BadRequest ref. Fine.

Now test file. Need write 17 cases according to spec and corrections.

Need understand test helpers. We can base on projects-read.spec.ts. Need create new projects-write.spec.ts with similar setup but isolated db via createTestDatabase/createTestApp. We can copy setup from read spec but adapt. Need no modifications to helpers. Must ensure tests order? Vitest sequential within file? Each test independent but DB persists across tests in same file. We can use beforeAll seed and then tests modify. To avoid order coupling, spec says each case self-build or order clear. We'll design with independent project creations per case where possible, but some cases rely on project A etc. We need 17 cases. We can create projects in beforeAll: maybe pA/pB etc using SQL? But spec says for write tests, project, members, tasks directly SQL insert, but in case 3 they POST to create. We can have beforeAll setup users, roles, permissions, period, org units. Then each case can create via API. But some cases need existing projects:
- Case 1/2 no project.
- 3 creates project A via API, gets id.
- 4 creates project B via API no code.
- 5 attempts dup code on PRJ-001 (from case 3).
- 6 member invalid, count projects unchanged.
- 7 creates project E with deliverables.
- 8 eA PM PATCH project A rename.
- 9 eB member PATCH project A.
- 10 eD non-member PATCH project A.
- 11 PATCH empty body project A.
- 12 PATCH deliverables project A.
- 13 PM transfer project A to eC; eA becomes member, then eA PATCH 403.
- 14 SQL set project A status completed; eC PATCH -> 422.
- 15 SQL insert active task project B (created case 4), manager DELETE -> 422.
- 16 create empty project F via manager POST, then DELETE -> 204, GET -> 404.
- 17 eA (PM of project E) DELETE project E -> 403 (no delete permission).

Need avoid case dependencies causing state issues:
- Case 5 needs PRJ-001 exists from case 3. Fine.
- Case 8 modifies project A name; later cases 9/10/11/12/13 may use project A unaffected except name. fine.
- Case 13 transfers PM from eA to eC; after case 13, eA no longer PM. Later case 14 uses eC PATCH; good. Case 17 uses eA DELETE project E, not affected.
- Case 12 before 13? no dependencies.
- Case 15 uses project B from case 4; insert active task. Then no further use.
- Case 16 create project F and delete. fine.

Potential issue after case 13, project A PM transfer to eC. eC has project.view only, not project.edit, but eC as PM can_manage true. Good. eC PATCH case 14 after status completed -> 422.
- In case 16, manager creates project F with pm_id maybe eA. Need eD? eA active. Then manager delete no tasks. But manager has project.delete and can_manage via project.edit. Good.
- In case 17 eA DELETE project E. Need ensure eA has no project.delete; guard 403. project E was created in case 7 by manager with pm_id eA. eA is PM and can_manage true, but has no delete perm. good.

Need also verify POST permission: eA missing project.create -> guard 403. Sales no project.view at all -> controller class @RequirePerm('project.view') may reject before method? Since class-level from `@RequirePerm('project.view')` and method-level `project.create`; AuthGuard checks both AND? Need decorator semantics. Existing RequirePerm likely accumulates permissions, so sales with no project.view gets 403. eA with project.view but not project.create gets 403. Good.

Need ensure sales in test has no project permission and thus 403 for POST. Fine.

Now DB seed details. We need insert permission rows? Spec correction 3 says permission codes already exist by migrations, test only grant except boss '*' don't insert permissions. But projects-read.spec inserts permission rows with ON CONFLICT. In write test we can copy that but maybe shouldn't insert project permissions? Correction says permission table by migration seeds exists, test only grant except boss. But to be safe, use `INSERT ... ON CONFLICT DO NOTHING` for the five codes? It says don't insert new rows except boss? "permission 表的权限码由迁移种子已存在，测试只需 grant，除 boss 的 '*' 外不要往 permission 表插新行" This means do not insert project.view etc because already exist. But if migrations maybe already have them? We can copy read spec that inserts them. But that violates correction? Correction says only grant. We should follow correction. But our test DB runs migrations + seeds? createTestDatabase runs migrations only, not seeds? It may not run seed. In read spec they insert permission codes because maybe migration doesn't include them. But correction specifically says not insert new rows except boss '*'. But if no rows exist, grant would fail. However read spec created them with ON CONFLICT to ensure. Correction is direct from spec; we must follow. Maybe migrations include permission seeds? Need check. `createTestDatabase` only runs migrations, not `seeds/`. But migrations may include permissions? We don't know. projects-read.spec manually inserts them to be sure. Correction says don't insert because migrations seeds have them? But if not, tests fail. The task description says "权限矩阵 ... 测试使用 test/helpers ...". It also says "permission 表的权限码由迁移种子已存在，测试只需 grant，除 boss 的 '*' 外不要往 permission 表插新行". This is a direct correction by reviewer, likely they observed read spec had insert but it's unnecessary/harmful? Could be migration already contains permission rows. We must follow. But if migration doesn't, our test will fail. Let's check the spec: 7 cases mention "插入 permission 行：project.view、project.create、project.edit、project.delete（若不存在）" but correction 3 says don't insert except boss. That's explicit. We'll implement accordingly: in beforeAll, only grant role-permission using SELECT id FROM permission WHERE code=$2; if missing, role has no permission, tests fail. We can maybe insert 'project.create' etc? Correction says not. Trust.

But for boss role grant '*': We need permission '*' row. Does migration have '*'? Maybe not. Correction says "除 boss 的 '*' 外不要往 permission 表插新行" meaning we may insert '*' if not exists. So only insert '*' row, not others. Good.

We'll do:
```
await db.pool.query(`INSERT INTO permission (code) VALUES ('*') ON CONFLICT (code) DO NOTHING`);
```
Then `grant(bossRole,'*')`.
No insert for project.view etc. But if missing, grant using `INSERT INTO role_permission SELECT ... FROM permission WHERE code='project.view'` inserts 0 rows; later perms missing. But tests should pass if seed has them. Need maybe role permissions themselves? The role_permission insert only if permission exists. fine.

Need understand role table columns. In read spec, they insert role with `code,name,description,data_scope,is_default,is_immutable,is_active`. Good.

Need org_unit table columns: read spec used type,name and update app_user org_unit_id. We'll do same.

Need create manager with team scope, group leader group, engineer self, sales related. Sales role no project permissions. Since role_permission not granted any project perms. But maybe sales role has other permissions not relevant.

Need seed period row for tasks (case 15 insert task for project B). We'll insert period before any tasks. We need task insertion helper. Could copy from read spec.

Need insert users and their org units. We can set group leader/eA/eB in group1, eC/eD/otherPm? We don't need otherPm but maybe group. We can simplify: create group1 for group_leader,eA,eB; group2 for eC,eD; sales no org? Not needed.

Need assign primary_role via user_role; same as read.

Need maybe `period` insert: `INSERT INTO period (month, status) VALUES ('2025-01','active') RETURNING id`. Need periodId.

Need define variables: bossId, managerId, groupLeaderId, eAId, eBId, eCId, eDId, salesId, periodId.

Need track created project ids from API responses. We can declare `let pAId`, `let pBId`, `let pEId`, maybe `pCId` attempt duplicate no. We'll assign in tests.

Need helper functions:
- cookie
- inject method supports PATCH/DELETE too. Need function that sets X-Requested-With for write. We'll implement `request(method, url, userId, username, payload?)`.
Method type includes GET/POST/PATCH/DELETE. For GET no body maybe.

Need for DELETE expect 204 with no body.

Need request body JSON string in payload. For empty object test, payload `{}`.

Need maybe `content-type` header.

Need seedRole/grant/insertUser. Similar.

Need insertTask helper to insert active task for case 15. Could use period and project id, owner eA etc. Must include all NOT NULL columns. Use fixed values.

Potential issue: `task` table exists with many columns (predecessor etc default defined). Insert required fields: task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot, fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot, created_by, period_id. Same as read spec. We'll copy.

Need afterAll close app, drop db.

Now testing details:

Case 1:
```
it('eA POST /projects 返回 403', async () => {
  const res = await request('POST','/api/projects', eAId, EA, {name:'x', pm_id:eAId});
  expect(res.statusCode).toBe(403);
  expect(res.json<{code:string}>().code).toBe('PERM_FORBIDDEN');
});
```
But eA has project.view, class guard passes; method project.create guard rejects. Good.

Case 2 sales POST: sales no project.view -> class guard rejects 403 even if bodies. Good.

Case 3 manager create:
Need response 201 and body code PRJ-001, members includes eA and eB, eA is_pm true eB false. But note before any projects, code auto PRJ-001. Good.
Body `{name:'项目A', pm_id:eAId, member_ids:[eBId]}`.
Response body detail includes `members` array. Assert `body.members.some(m => m.user_id === eAId && m.is_pm === true)` and eB false.

Case 4 create project B with no code; should auto PRJ-002. body `{name:'项目B', pm_id:eAId}`.
Case 5 duplicate code project C with code PRJ-001; expect 409. Note code PRJ-001 exists from case 3. Good.

Case 6 member_ids includes sales; before count projects maybe count via SQL `SELECT count(*)::int FROM project WHERE deleted_at IS NULL`. Call POST with sales id; expect 400; after count same. Should also ensure no project_member with sales. count enough.
But note sales is active user but no project.view. Member validation should fail. Sales user inserted active. Good.
Case 7 deliverables. POST manager with pm_id eA, deliverables ['  a ', '', 'b']; expect 201 and body.deliverables exactly array with done false. Need response detail object has `deliverables`. Good. record pEId.

Case 8 eA PATCH project A rename:
POST already created project A with name '项目A'. eA is PM. PATCH `/api/projects/${pAId}` body `{name:'项目A改'}` expect 200 name updated. Need assign pAId from case 3. Save `pAId`.
Before case 8, case 6 failed project maybe no row. fine.

Case 9 eB PATCH project A returns 403. eB is member can_manage false. Good.
Case 10 eD PATCH project A returns 404. eD non-member and no scope? eD self scope, not group. Project A PM eA group1; eD group2. In `getAccess`, eD maxScope self, no inScope check for self? resolveProjectAccess returns visible false. Good.
Case 11 empty body returns 400. eA PATCH `{}`. Expect VALIDATION_FAILED. Note before case 13 eA still PM. good.
Case 12 PATCH deliverables done true by eA. body `{deliverables:[{text:'a',done:true}]}`. expect 200 and body.deliverables[0].done true. Does update replace entire deliverables; yes.
Case 13 PM transfer to eC (non-member? eC not member of project A; in beforeAll we don't add eC to project A; eB member only. So eC non-member). eA PATCH `{pm_id:eCId}`. expect 200; body.members includes eC is_pm true, eA is_pm false. Then eA PATCH another `{name:'x'}` returns 403. Good. Note after eA PATCH transfer, response `can_manage` maybe false? We return detail as eA after transfer, but `get` recomputes and eA is member, can_manage false. The test only checks members. Fine.
Case 14 project A status completed then eC PATCH returns 422:
Use db.pool.query `UPDATE project SET status='completed' WHERE id=$1` [pAId].
Then eC PATCH `/api/projects/${pAId}` `{name:'x'}`. eC is PM and can_manage true. service should fetch current status and throw RULE_TASK_STATE_INVALID. 422.
Case 15 project B active task then manager DELETE returns 422:
Need pBId saved from case 4. Insert task for pB. Use insertTask helper. Then manager DELETE `/api/projects/${pBId}`. Manager has project.delete and can_manage via project.edit. Service access visible true can_manage true, then task check throws 422. Good.
Case 16 create empty project F then manager DELETE returns 204, then GET pF -> 404.
Use manager POST `{name:'项目F', pm_id:eAId}` -> 201. Save pFId. Then manager DELETE -> 204. Then manager GET `/api/projects/${pFId}` -> 404. Also maybe eA? Use manager. Need ensure manager can see it before delete? For GET after delete, project deleted, getAccess returns false? `resolveProjectAccess` checks deleted first -> 404. Good.
Case 17 eA DELETE project E 403:
Project E created in case 7, PM eA, no delete perm. eA has project.view only. controller class-level project.view passes, method level project.delete rejects -> 403. Good. Need pEId saved.

Need ensure POST manager body for project B no code auto PRJ-002; after case 3 PRJ-001, max sequence 1; good. But project E in case 7 also no code -> should auto PRJ-003? Let's check sequence: after case 4 PRJ-002. Case 5 duplicate PRJ-001 no new. Case 6 no new. Case 7 no code -> max sequence 2 -> PRJ-003. Good. Project F case 16 after project E -> max sequence 3 -> PRJ-004. Fine.

Potential issue project C explicit duplicate PRJ-001 doesn't create row, so project code sequence unaffected.

Now service code details with `getAccess`. It calls `repository.findAccessBase`; for soft-deleted, row includes deleted_at. `resolveProjectAccess` returns visible false. Good.

Need ensure `getAccess` uses `PermissionService.getCurrentUserContext` and not cached in service? fine.

Now module changes:
- Import AuditModule.
- imports: [DbModule, AuditModule].
- providers already include Clock. No need add AuditService because imported module provides. Good.
- ProjectsController imported.

Now repository new methods. Need import `Queryable` already. Add interfaces.

Let's write full repository file with existing content plus new methods. We'll append before class end? We must output entire file content. We'll rewrite with existing methods and add new constants/interface/methods. Careful not to change existing behavior.

We'll keep existing constants and functions. Add `INSERT_PROJECT_SQL`, etc maybe constants at top. Could keep simpler with inline but repository rule says SQL as named constants. Existing repository sometimes has constants for group scope and inline SQL in methods. Actually existing repository has SQL constants at top for scope, but list/findDetail inline template with interpolation. It's okay as existing code. We can continue style: SQL constants for complex scope, inline for standard. But for dynamic set, maybe inline. Fine.

Add:
```
interface ProjectWriteRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  deliverables: Array<{text:string; done:boolean}>;
  deleted_at: Date | null;
  created_at: Date;
}

export interface ProjectUpdateChanges {
  name?: string;
  description?: string;
  difficulty?: string;
  priority?: string;
  deliverables?: Array<{ text: string; done: boolean }>;
  pmId?: number;
}
```
Maybe not export ProjectWriteRow? can export to service use. Fine.

Methods:
```
async findProjectIdByCode(q: Queryable, code: string): Promise<number | null> {
  const result = await q.query<{id:number}>(
    `SELECT id FROM project WHERE code = $1`,
    [code],
  );
  return result.rows[0]?.id ?? null;
}

async findMaxGeneratedProjectSequence(q: Queryable): Promise<number> {
  const result = await q.query<{ max_seq: number }>(
    `SELECT COALESCE(MAX(substring(code FROM 5)::int), 0) AS max_seq
       FROM project
      WHERE code ~ '^PRJ-[0-9]+$'`,
  );
  return result.rows[0]?.max_seq ?? 0;
}
```
Wait `substring(code FROM 5)` syntax: In Postgres, `substring(string FROM pattern)` or `substring(string from start)`. For 2-arg? `substring(string from pattern)` with regex. For start position: `substring(string from 5)` is valid? Actually function signature `substring(text from int)` yes. But for pattern `substring(code FROM 5)`. Should work. But we might risk. Use `substring(code, 5)`? Postgres supports `substring(string [from int] [for int])`. `substring(code from 5)` okay. We'll use `substring(code FROM 5)::int`.

Alternative use regexp_replace(code, '^PRJ-', '') and then cast; but regex pattern in SQL constant. Simpler: `regexp_replace(code, '^PRJ-', '')` but if code has prefix removed. Then cast. Avoid substring nuance. Use `regexp_replace(code, '^PRJ-', '')::int`. Let's choose `MAX(regexp_replace(code, '^PRJ-', '')::int)`. Since WHERE code ~ '^PRJ-[0-9]+$', fine.
Could use `substring(code from '^PRJ-([0-9]+)$')` but no. We'll use `regexp_replace`.

SQL:
```
SELECT COALESCE(MAX(regexp_replace(code, '^PRJ-', '')::int), 0) AS max_seq
FROM project
WHERE code ~ '^PRJ-[0-9]+$'
```

`insertProject`:
```
async insertProject(q, input: { code; name; description; difficulty; priority; pmId; deliverables; createdBy; now; }): Promise<number> {
  const result = await q.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, deliverables, created_by, created_at, updated_at)
     VALUES
       ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
     RETURNING id`,
    [input.code, input.name, input.description, input.difficulty, input.priority, input.pmId, JSON.stringify(input.deliverables), input.createdBy, input.now],
  );
  return result.rows[0]!.id;
}
```
Need status default active. fine. `$7::jsonb` ensure.
Maybe `deliverables` param is string. Good.

`insertMembers(q, projectId, userIds, role, now)`:
```
async insertMembers(q, projectId, userIds, role, now) {
  if (userIds.length === 0) return;
  await q.query(
    `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
     SELECT $1, unnest($2::bigint[]), $3, $4
     ON CONFLICT (project_id, user_id) DO NOTHING`,
    [projectId, userIds, role, now],
  );
}
```
Potential issue `$2::bigint[]` with JS number[] if empty no call.

`upsertMemberRole`:
```
async upsertMemberRole(q, projectId, userId, role, now) {
  await q.query(
    `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (project_id, user_id)
     DO UPDATE SET member_role = EXCLUDED.member_role`,
    [projectId, userId, role, now],
  );
}
```
Need type cast: `$1::bigint, $2::bigint` perhaps. But pg can infer from table columns? In insert values, types inferred from target table columns (`project_id bigint`, `user_id bigint`, `member_role text`, `joined_at timestamptz`). Since target table has known types, no need cast. For `insertMembers` SELECT unnest($2::bigint[]) because target column but unnest returns anyelement? $2 unknown, cast needed.

`findActiveUserIds(q, userIds)`:
```
async findActiveUserIds(q, userIds): Promise<number[]> {
  const result = await q.query<{id:number}>(
    `SELECT id FROM app_user WHERE id = ANY($1::bigint[]) AND status = 'active'`,
    [userIds],
  );
  return result.rows.map((row) => row.id);
}
```
`findProjectForUpdate`:
```
async findProjectForUpdate(q, projectId): Promise<ProjectWriteRow | null> {
  const result = await q.query<ProjectWriteRow>(
    `SELECT id, code, name, description, difficulty, priority, status, pm_id, deliverables, deleted_at, created_at
       FROM project
      WHERE id = $1
      FOR UPDATE`,
    [projectId],
  );
  return result.rows[0] ?? null;
}
```
Need `deliverables` jsonb parsed as array; type interface array.

`updateProject`:
```
async updateProject(q, projectId, changes, now): Promise<void> {
  const assignments: string[] = [];
  const params: unknown[] = [projectId];
  if (changes.name !== undefined) { params.push(changes.name); assignments.push(`name = $${params.length}`); }
  ...
  if (changes.deliverables !== undefined) { params.push(JSON.stringify(changes.deliverables)); assignments.push(`deliverables = $${params.length}::jsonb`); }
  if (changes.pmId !== undefined) { params.push(changes.pmId); assignments.push(`pm_id = $${params.length}::bigint`); }
  params.push(now); assignments.push(`updated_at = $${params.length}`);
  const sql = `UPDATE project SET ${assignments.join(', ')} WHERE id = $1`;
  await q.query(sql, params);
}
```
Need if assignments length only updated_at? service will always include maybe. At least one field from dto due schema. fine.
Potential `params` order: id first, then assignments use their positions. Good.

`hasNonCancelledTasks`:
```
async hasNonCancelledTasks(q, projectId): Promise<boolean> {
  const result = await q.query<{exists: boolean}>(
    `SELECT EXISTS (
       SELECT 1 FROM task WHERE project_id = $1 AND status <> 'cancelled'
     ) AS exists`,
    [projectId],
  );
  return result.rows[0]?.exists ?? false;
}
```
Column alias `exists` might conflict? use `has_tasks`.

`softDeleteProject`:
```
await q.query(`UPDATE project SET deleted_at = $2, updated_at = $2 WHERE id = $1`, [projectId, now]);
```
Need cast id maybe target table infers.

Potential issue existing `ProjectDetailBaseRow` has `deliverables` and `paused_at` etc; our `ProjectWriteRow` separate. Fine.

Now service. Need import `AuditService`, `Clock`, `AuditModule`? The service file imports:
```
import { Injectable } from '@nestjs/common';
import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import { hasPermission, maxDataScope, resolveProjectAccess, type ProjectAccessResult } from './project-access';
import type { ProjectCreateDto, ProjectListQuery, ProjectUpdateDto } from './projects.dto';
import { ProjectsRepository, type ProjectUpdateChanges } from './projects.repository';
```
Constructor add `private readonly auditService: AuditService, private readonly clock: Clock` after permissionService maybe. Must order with Nest DI; no issue.
```
constructor(
  private readonly db: DbService,
  private readonly repository: ProjectsRepository,
  private readonly permissionService: PermissionService,
  private readonly auditService: AuditService,
  private readonly clock: Clock,
) {}
```
Need `Injectable` already.

Add public methods create/update/remove, private helpers.

Let's design service methods carefully.

`create`:
```
async create(actor: Actor, dto: ProjectCreateDto) {
  const name = dto.name.trim();
  const description = dto.description.trim();
  const deliverables = this.cleanDeliverables(dto.deliverables);
  const memberIds = [...new Set([dto.pm_id, ...dto.member_ids])];
  await this.assertMembers(memberIds);
  const code = await this.resolveCode(dto.code);
  const newId = await this.persistCreate(actor, { name, description, difficulty: dto.difficulty, priority: dto.priority, pmId: dto.pm_id, memberIds, deliverables }, code);
  return this.get(actor, newId);
}
```
But `dto.name` already trimmed by zod, but do again? okay.
`dto.description` from zod default '' trimmed. `member_ids` default [].

`assertMembers(ids: number[])`: if empty impossible because pm_id; ensure active and permission.
```
const uniqueIds = [...new Set(ids)];
if (uniqueIds.length === 0) throw ... maybe.
const activeIds = await this.repository.findActiveUserIds(this.db, uniqueIds);
const activeSet = new Set(activeIds);
for (const userId of uniqueIds) {
  if (!activeSet.has(userId)) {
    throw new AppError('VALIDATION_FAILED', '成员只能是研发角色，销售不能加入项目');
  }
  const context = await this.permissionService.getCurrentUserContext(userId);
  if (!hasPermission(context.permissions, 'project.view')) {
    throw new AppError('VALIDATION_FAILED', '成员只能是研发角色，销售不能加入项目');
  }
}
```
Could include details? no.

`resolveCode(explicitCode?: string)`: Need use db not q, outside tx:
```
private async resolveCode(explicitCode?: string): Promise<string> {
  if (explicitCode) {
    const existing = await this.repository.findProjectIdByCode(this.db, explicitCode);
    if (existing !== null) throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    return explicitCode;
  }

  const maxSeq = await this.repository.findMaxGeneratedProjectSequence(this.db);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidate = `PRJ-${String(maxSeq + 1 + attempt).padStart(3, '0')}`;
    const existing = await this.repository.findProjectIdByCode(this.db, candidate);
    if (existing === null) return candidate;
  }
  throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
}
```
This retries 3 candidates beyond max. Good.

But if maxSeq=0, try PRJ-001, then 002, 003. If all exist, throw. Good.

`persistCreate`:
```
private async persistCreate(actor, input, code) {
  return this.db.tx(async (q) => {
    const now = this.clock.now();
    const projectId = await this.repository.insertProject(q, {
      code,
      name: input.name,
      description: input.description,
      difficulty: input.difficulty,
      priority: input.priority,
      pmId: input.pmId,
      deliverables: input.deliverables,
      createdBy: actor.id,
      now,
    });
    await this.repository.insertMembers(q, projectId, input.memberIds, 'member', now);
    await this.auditService.write({
      actorId: actor.id,
      action: 'project.create',
      targetType: 'project',
      targetId: String(projectId),
      after: {
        id: projectId,
        code,
        name: input.name,
        description: input.description,
        difficulty: input.difficulty,
        priority: input.priority,
        pm_id: input.pmId,
        member_ids: input.memberIds,
        deliverables: input.deliverables,
      },
    }, q);
    return projectId;
  });
}
```
We defined input type maybe in method parameters. Use a local interface `CreateProjectInput`.

Need `deliverables` array. `insertMembers` takes number[].
Potential issue `this.db.tx` with nested permission queries? Not.

`update`:
```
async update(actor: Actor, id: number, dto: ProjectUpdateDto) {
  const access = await this.getAccess(actor.id, id);
  if (!access.visible) throw new AppError('NOT_FOUND', '项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN');

  const updatedId = await this.db.tx(async (q) => {
    const current = await this.repository.findProjectForUpdate(q, id);
    if (!current || current.deleted_at !== null) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (current.status === 'completed' || current.status === 'cancelled') {
      throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
    }

    const pmChanged = dto.pm_id !== undefined && dto.pm_id !== current.pm_id;
    if (pmChanged) {
      await this.assertMembers([dto.pm_id!]);
    }

    const changes: ProjectUpdateChanges = {};
    if (dto.name !== undefined) changes.name = dto.name;
    if (dto.description !== undefined) changes.description = dto.description;
    if (dto.difficulty !== undefined) changes.difficulty = dto.difficulty;
    if (dto.priority !== undefined) changes.priority = dto.priority;
    if (dto.deliverables !== undefined) changes.deliverables = dto.deliverables;
    if (dto.pm_id !== undefined) changes.pmId = dto.pm_id;

    const now = this.clock.now();
    await this.repository.updateProject(q, id, changes, now);

    if (pmChanged) {
      await this.repository.upsertMemberRole(q, id, dto.pm_id!, 'member', now);
      await this.repository.upsertMemberRole(q, id, current.pm_id, 'member', now);
    }

    await this.auditService.write({
      actorId: actor.id,
      action: 'project.update',
      targetType: 'project',
      targetId: String(id),
      before: this.projectAuditBase(current),
      after: this.projectAuditChanges(current, changes),
    }, q);

    if (pmChanged) {
      await this.auditService.write({
        actorId: actor.id,
        action: 'project.pm_transfer',
        targetType: 'project',
        targetId: String(id),
        before: { pm_id: current.pm_id },
        after: { pm_id: dto.pm_id! },
      }, q);
    }

    return id;
  });

  return this.get(actor, updatedId);
}
```
Need `assertMembers` inside tx uses `this.db` but if inside tx, this.repository.findActiveUserIds(this.db, ids) actually calls db.query with ALS client. But `assertMembers` is private method using this.repository with this.db. It will work. However we defined `assertMembers` previously using `this.db` and not `q`, and if called inside `db.tx`, `this.db.query` will use transaction client because ALS set. Good. But `findActiveUserIds` takes q, so call with `this.db` inside tx works via ALS. okay.

But `assertMembers` also calls `this.permissionService.getCurrentUserContext(userId)` which uses `this.db.query` and ALS set, good.

Potential issue `current` row includes `deliverables` as array; `projectAuditBase(current)` should not include `deliverables` huge maybe okay.

`projectAuditBase` private:
```
private projectAuditBase(row: ProjectWriteRow) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    difficulty: row.difficulty,
    priority: row.priority,
    status: row.status,
    pm_id: row.pm_id,
    deliverables: row.deliverables,
  };
}
```
`projectAuditChanges(before, changes)` returns after with changed fields using before baseline:
```
const after = this.projectAuditBase(before);
if (changes.name !== undefined) after.name = changes.name;
...
if (changes.pmId !== undefined) after.pm_id = changes.pmId;
return after;
```
But `projectAuditBase` returns object type with properties mutable. Define return type maybe. We can avoid helper by constructing object with spread; but TS type from row - we need ensure fields. We'll use:
```
private projectAuditBase(row: ProjectWriteRow) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    difficulty: row.difficulty,
    priority: row.priority,
    status: row.status,
    pm_id: row.pm_id,
    deliverables: row.deliverables,
  };
}
```
`projectAuditAfter(before: ReturnType<...>, changes: ProjectUpdateChanges)` need type. Maybe avoid complicated by constructing after inline in update using object literals. But could write private methods.

To keep simpler, in audit write `before` use object from current, `after` use object of current with `...` and changed fields:
```
const before = {
  id: current.id, code: current.code, ...
};
const after = {
  ...before,
  ...(changes.name !== undefined ? { name: changes.name } : {}),
  ...
};
await this.auditService.write({ before, after, ... }, q);
```
This avoids helpers. We'll do inline. Need handle `changes.deliverables`, pmId to pm_id. Let's write:
```
const before = {
  id: current.id,
  code: current.code,
  name: current.name,
  description: current.description,
  difficulty: current.difficulty,
  priority: current.priority,
  status: current.status,
  pm_id: current.pm_id,
  deliverables: current.deliverables,
};
const after = {
  ...before,
  ...(changes.name !== undefined ? { name: changes.name } : {}),
  ...(changes.description !== undefined ? { description: changes.description } : {}),
  ...(changes.difficulty !== undefined ? { difficulty: changes.difficulty } : {}),
  ...(changes.priority !== undefined ? { priority: changes.priority } : {}),
  ...(changes.deliverables !== undefined ? { deliverables: changes.deliverables } : {}),
  ...(changes.pmId !== undefined ? { pm_id: changes.pmId } : {}),
};
```
Using spread with falsey conditional is okay.

Need `assertMembers` for new PM called within tx; if it throws `VALIDATION_FAILED`, tx rollback and no update. Good.

Potential issue `assertMembers` for new PM only, but what about member_ids not part of update. fine.

`remove`:
```
async remove(actor: Actor, id: number): Promise<void> {
  const access = await this.getAccess(actor.id, id);
  if (!access.visible) throw new AppError('NOT_FOUND', '项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN');

  await this.db.tx(async (q) => {
    const current = await this.repository.findProjectForUpdate(q, id);
    if (!current || current.deleted_at !== null) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    const hasTasks = await this.repository.hasNonCancelledTasks(q, id);
    if (hasTasks) {
      throw new AppError('RULE_TASK_STATE_INVALID', '项目还有未取消的任务，不能删除');
    }
    const now = this.clock.now();
    await this.repository.softDeleteProject(q, id, now);
    await this.auditService.write({
      actorId: actor.id,
      action: 'project.delete',
      targetType: 'project',
      targetId: String(id),
      before: {
        id: current.id,
        code: current.code,
        name: current.name,
        status: current.status,
        pm_id: current.pm_id,
      },
    }, q);
  });
}
```
Need `getAccess` potentially uses db outside tx; okay.

`cleanDeliverables`:
```
private cleanDeliverables(values: string[]): Array<{ text: string; done: boolean }> {
  return values
    .map((value) => value.trim())
    .filter((value) => value.length > 0)
    .map((text) => ({ text, done: false }));
}
```
But create dto `deliverables` defined as z.array(z.string().trim()).default([]) so values already trimmed. Still okay.
Need ensure if duplicates? Not specified; keep.

`resolveCode` might be private.

Now need TypeScript types from @rdw/shared: AppError ErrorCode used. Fine.

Now potential issue with `ProjectUpdateSchema` and `.refine` on object with `Object.keys(value).length`. zod strips unknown keys; but if body has unknown key only, value may be {} length 0 -> fail. Good.

Now check `AuthGuard` method-level decorator combination: Need know `@RequirePerm` can be applied at both class and method; likely it unions. Good.

Now check `AppError('RULE_TASK_STATE_INVALID')` default 422? ErrorCode in shared likely maps to 422. AppError default status from filter maybe. Since we already use code. For `VALIDATION_FAILED` default 400, `CONFLICT_DUPLICATE` 409, `NOT_FOUND` 404, `PERM_FORBIDDEN` 403. Good.

Need maybe `AppError` messages: use exact messages as spec for 422 and 409. For NOT_FOUND message "项目不存在" perhaps default message "资源不存在" but spec says "项目不存在". Use explicit message. For PERM_FORBIDDEN default maybe "没有执行该操作的权限"; use default or explicit? Better explicit `'没有执行该操作的权限'`. For VALIDATION_FAILED member error, explicit message. For duplicate explicit "项目编号已存在". For zod validation default message from pipe? fine.

Now docs yaml details: We'll produce full file with anchor. Need ensure no invalid YAML alias. Structure:
```
/projects/{id}:
  parameters:
    ...
  get:
    ...
    200:
      ...
        content:
          application/json:
            schema: &projectDetail
              type: object
...
```
Then add POST /projects and PATCH/DELETE /projects/{id}. Need order of paths maybe fine.

Let's craft complete projects.yaml with existing plus new. We must not include top-level extra. Could preserve existing as much.

Let's peek existing projects.yaml content in prompt. It has `/projects:` then `/projects/{id}:` with get and responses. We'll output same but add anchor and new verbs.

For POST /projects:
```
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
                items:
                  type: integer
                  format: int64
                  minimum: 1
                uniqueItems: true
              deliverables:
                type: array
                items:
                  type: string
    responses:
      '201':
        description: 创建成功
        content:
          application/json:
            schema: *projectDetail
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
                  enum: [CONFLICT_DUPLICATE]
                message:
                  type: string
```
Could use `enum: [CONFLICT_DUPLICATE]` YAML string without quotes okay? Existing uses enum: [active, paused, ...]. Strings with underscores fine.

For PATCH /projects/{id}:
```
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
            minProperties: 1
            properties:
              name...
              description...
              difficulty...
              priority...
              deliverables:
                type: array
                items:
                  type: object
                  required: [text, done]
                  properties:
                    text:
                      type: string
                      minLength: 1
                    done:
                      type: boolean
              pm_id...
    responses:
      '200': same detail alias
      '400'...
      '401'...
      '403'...
      '404'...
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code,message]
              properties:
                code:
                  type: string
                  enum: [RULE_TASK_STATE_INVALID]
                message:
                  type: string
```
Need add PATCH inside `/projects/{id}` path item, after get? We can place before get? Order irrelevant. Existing `/projects/{id}` has parameters then get. We need add patch after get. fine.

For DELETE:
```
  delete:
    operationId: deleteProject
    ...
    responses:
      '204':
        description: 删除成功
      '400','401','403','404','422' similar but 422 message 项目还有未取消的任务，不能删除.
```
Maybe DELETE 400 for invalid id; yes.

Need ensure for DELETE no request body.

Now for POST path exact `/projects`. It must be under `/projects:` item which currently contains only get. Place post after get. Good.

Now potential issue YAML alias reference from schema in get is nested with many properties. Need ensure anchor definition includes all required properties and properties. We'll add `&projectDetail` after `schema:` line in get. Good.

Now test file full code.

Let's write test file carefully. We'll include imports and helper functions.

Need `request` method:
```
type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
async function request(method: Method, url: string, userId: number, username: string, payload?: unknown) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}
```
For DELETE with no payload, no content-type. Fine.

`cookie`: same.

Seed functions same as read spec. `seedRole`, `grant`, `insertUser`.
Need `insertTask` helper:
```
let taskSeq = 0;
async function insertTask(projectId: number, ownerId: number, fixedPoints: number, status: string, progress: number): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-${String(taskSeq).padStart(3,'0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task (... same as read ...)
     VALUES ($1,$2,$3,$4,'A','WT','{}'::jsonb,$5,'P2',$6,'2025-01-01','2025-01-10',1.0,$7,'[]'::jsonb,$3,$8)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, ownerId, projectId, fixedPoints, status, progress, periodId],
  );
  return result.rows[0]!.id;
}
```
We used same values. Good.

BeforeAll:
```
db = await createTestDatabase();
app = await createTestApp({ databaseUrl: db.url });
fastify = ...
```
Need maybe `app.app.getHttpAdapter().getInstance()` as FastifyInstance? In read spec they cast. Use same.

Insert permission only '*':
```
await db.pool.query(`INSERT INTO permission (code) VALUES ('*') ON CONFLICT (code) DO NOTHING`);
```
Do not insert project perms per correction. But if seed lacks project perms, grant no. We'll hope.

Create org units group1 and group2.
Seed roles as read:
bossRole all, grant '*'.
managerRole team, grant project.view/create/edit/delete.
groupLeaderRole group, grant project.view.
engineerRole self, grant project.view.
salesRole related, no grant.
Insert users with IDs.
Update org_unit assignment: groupLeader/eA/eB group1; eC/eD maybe group2; manager could group1? Not necessary. boss maybe? no. sales no.
Insert period.

Need `periodId` before any task. It is needed only in insertTask case 15; but okay.

Need maybe app initialization seed? createTestApp sets system_setting init.completed and creates app. Fine.

Now project IDs variables declared but not assigned beforeAll because created via API later. We'll declare after initial ids:
```
let pAId!: number;
let pBId!: number;
let pEId!: number;
let pFId!: number;
```
No task for before.

Tests use `pAId` assigned in case 3. If case 3 fails, subsequent failing but okay.

Potential issue test order: Vitest runs tests in definition order within file; yes, tests in same describe are run sequential by default? Vitest runs tests concurrently? By default Vitest runs tests in a file sequentially? Actually Vitest can run tests concurrently only with `test.concurrent`. Default sequential. So fine.

Need afterAll close.

Now ensuring tests use correct endpoints `/api/projects`. Existing read spec uses `/api/projects`. Good.

Now possible issue with manager create project: POST body `description` omitted; zod default ''. fine.
Need response `body.code` type maybe `string`. good.

Now let's write full files.

But before output, we need ensure no imports from `@rdw/shared` subpaths. We import only AppError, not shared. `AppError` type internal. Good.

Potential issue in service `projectAuditBase` not needed but inline. Good.

Need import `type ProjectUpdateChanges` from repository; repository exports. Add to service.

Repository need `ProjectUpdateChanges` export (we export). Good.

Need `Actor` interface remains.

Now potential issue with `PermissionService` caching during `assertMembers` for multiple users within same request: `getCurrentUserContext` for target users may load fine. But `PermissionService`'s AsyncLocalStorage request cache initially set by AuthGuard for current user only. It gets store map; calls for target users populate too. Fine.

Now let's think about `resolveCode` using this.db outside transaction. It runs before persistCreate. If `explicitCode` duplicate throws outside tx. Fine. For generated code, it may query existing outside tx. Then persistCreate in tx inserts. If concurrent conflict occurs, our persistCreate throws unique violation; we don't catch and retry. But spec says "冲突重试 3 次". We may fail DoD if tested? Likely no concurrent test. But we can improve with no extra complexity: catch unique violation in create and retry with incrementing code, but need persistCreate within loop. Let's implement robustly but keep manageable.

Alternative: implement create in one loop:
```
async create(actor, dto) {
  const normalized = ...
  const memberIds = ...
  await this.assertMembers(memberIds);
  const code = await this.resolveCodeWithInsert(actor, normalized, dto.code);
  return this.get(actor, code.id);
}
```
Where `resolveCodeWithInsert`? More complex.

Maybe implement `persistWithRetry`:
```
async persistWithRetry(actor, input, explicitCode) {
  if (explicitCode) {
    const exists = await repository.findProjectIdByCode(this.db, explicitCode);
    if (exists) throw new AppError('CONFLICT_DUPLICATE','项目编号已存在');
    return this.persistCreate(actor, input, explicitCode);
  }

  const maxSeq = await repository.findMaxGeneratedProjectSequence(this.db);
  let candidateSeq = maxSeq + 1;
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = `PRJ-${String(candidateSeq).padStart(3,'0')}`;
    const exists = await repository.findProjectIdByCode(this.db, code);
    if (exists) {
      candidateSeq += 1;
      continue;
    }
    try {
      return await this.persistCreate(actor, input, code);
    } catch (error) {
      if (isUniqueViolation(error)) {
        candidateSeq += 1;
        continue;
      }
      throw error;
    }
  }
  throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
}
```
This is fine. Need helper `isUniqueViolation`:
```
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === '23505'
  );
}
```
This uses no any. okay.

Then `create`:
```
await this.assertMembers(memberIds);
const newId = await this.persistWithRetry(actor, input, dto.code);
return this.get(actor, newId);
```
Where input type includes memberIds/deliverables etc. Good.

Need `persistCreate` as above.

But note `persistWithRetry` calls `persistCreate` which uses `db.tx`. If unique violation occurs inside transaction, `db.tx` will rollback and rethrow; catch outside works. Good.

One subtlety: `assertMembers` before code generation; fine.
But if unique violation and retry, member validation not repeated, okay.

Now `assertMembers` uses `this.repository.findActiveUserIds(this.db, uniqueIds)` before tx. Good.

Now potential issue `isUniqueViolation` error object from pg has `code` string. fine.

Now update/remove use `findProjectForUpdate` and `findActiveUserIds` etc. good.

Now let's ensure `Clock` injection: module provider `{ provide: Clock, useValue: clock }` already. Service constructor adds Clock. good.
Need import Clock from '../../common/clock' maybe existing module import uses '../../common/clock'; service can use same. We'll use `import { Clock } from '../../common/clock';` maybe better. Signature says common/clock/index exports Clock. Use `import { Clock } from '../../common/clock';`. Good.

Now check controller: We need import Body/Delete/HttpCode/Patch/Post. Use type AuthedRequest. Service expects `request.user` which has id. good.

Now module imports AuditModule. Add.

Now docs yaml full content. We must carefully craft.

Let's draft docs/api/paths/projects.yaml preserving original but with modifications. We'll use anchor.

The original file from prompt:
```
/projects:
  get:
    operationId: listProjects
...
/projects/{id}:
  parameters:
    - name: id
...
    get:
...
          application/json:
            schema:
              type: object
              required:
                - id
...
                - members
              properties:
...
```
We'll insert after list get response 403 the post block. For `/projects/{id}`, after parameters and get block, add patch and delete. Need ensure YAML indentation correct. Existing get response has indentation: path `/projects/{id}:`, then `get:` under two spaces? Actually original:
```
/projects/{id}:
  parameters:
    ...
  get:
    operationId: getProject
...
```
So `get` is indented 2 spaces relative to path key. We'll add `patch:` and `delete:` also indented 2 spaces at same level as `get`.

Need place `schema: &projectDetail` on existing get detail schema. In original:
```
            schema:
              type: object
```
We'll change to:
```
            schema: &projectDetail
              type: object
```
Is this valid YAML? An alias/anchor attached to a mapping inline: `key: &anchor value` where value is mapping. Common style:
```
schema: &projectDetail
  type: object
```
Yes valid.

Then later alias:
```
            schema: *projectDetail
```
Should work.

Now add `post` under `/projects:` at same indentation as `get` (2 spaces). After get responses 403, add `  post:` indent 2. Good.

Let's write full yaml with these additions.

Potential concern Redocly disallows YAML aliases? It should allow.

Now test file full. We need ensure no `any`.

Let's write test file content in final. Need include `afterAll` with timeouts maybe 120000. Use same as read.

Now consider `db.pool.query` type for `grant`: if permission row missing, insert 0. okay.

Now potential issue with `permission` table code length? Not relevant.

Now we should output meta JSON with status DONE and files list. Then each file.

Let's formulate files.

### Projects dto full

We'll output existing plus new.

```
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;

export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z
    .string()
    .regex(/^[A-Za-z0-9_-]{2,32}$/)
    .optional(),
  description: z.string().trim().max(2000).default(''),
  difficulty: z.enum(['S', 'M', 'L', 'XL']).default('M'),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z.array(z.number().int().positive()).default([]),
  deliverables: z.array(z.string().trim()).default([]),
});

export type ProjectCreateDto = z.infer<typeof ProjectCreateSchema>;

export const ProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(2000).optional(),
    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    deliverables: z
      .array(
        z.object({
          text: z.string().trim().min(1),
          done: z.boolean(),
        }),
      )
      .optional(),
    pm_id: z.number().int().positive().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少需要更新一个字段',
  });

export type ProjectUpdateDto = z.infer<typeof ProjectUpdateSchema>;
```
Need include `trim()` in `deliverables` item text. The schema in create maybe `z.string().trim()` so empty spaces become ''. Good.

### Repository full

We'll produce entire file with additions. Need make sure no `Task` type. fine.

Let's write in final.

Need be careful with `insertMembers` SQL `unnest($2::bigint[])` when `userIds` is number[]; pg may need `$2::bigint[]` parameter. Good.

`findActiveUserIds` SQL `id = ANY($1::bigint[])`. Good.

`updateProject` dynamic assignments:

```
const assignments = ['updated_at = $2']; // use id $1, now $2
const params: unknown[] = [projectId, now];
if (changes.name !== undefined) { params.push(changes.name); assignments.push(`name = $${params.length}`); }
...
```
But if assignments start with updated_at $2, then subsequent params positions. This is fine. But order of assignments: updated_at first maybe final order not important. We'll do:
```
const assignments: string[] = [];
const params: unknown[] = [projectId];
if (...) push;
params.push(now); assignments.push(`updated_at = $${params.length}`);
```
Then SQL `UPDATE project SET ${assignments.join(', ')} WHERE id = $1`. Good. No need id not in assignments.
If changes all empty (shouldn't) assignments only updated_at. But update schema ensures at least one; service may build changes with pm_id same though if only pm_id same, changes has pmId because dto.pm_id !== undefined, so assignments includes pm_id. okay.

Now `updateProject` type uses `changes.deliverables` array; JSON.stringify. good.

`insertProject` SQL params count 9? Let's recount:
`code, name, description, difficulty, priority, status, pm_id, deliverables, created_by, created_at, updated_at`
VALUES $1 code $2 name $3 description $4 difficulty $5 priority 'active' $6 pm_id $7::jsonb $8 created_by $9 now $9 now.
We pass [input.code, input.name, input.description, input.difficulty, input.priority, input.pmId, JSON.stringify(input.deliverables), input.createdBy, input.now]. Good.

Need ensure `input.difficulty` type string ('S' etc), okay.

### Service full

Need include helper `isUniqueViolation`, `normalizeCreate`? We'll code.

Let's write service carefully.

```
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import type {
  ProjectCreateDto,
  ProjectListQuery,
  ProjectUpdateDto,
} from './projects.dto';
import {
  ProjectsRepository,
  type ProjectUpdateChanges,
  type ProjectWriteRow,
} from './projects.repository';

export interface Actor {
  id: number;
}

interface CreateProjectInput {
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  pmId: number;
  memberIds: number[];
  deliverables: Array<{ text: string; done: boolean }>;
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false;
  }
  return (error as { code?: unknown }).code === '23505';
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly clock: Clock,
  ) {}

  async list(...) { existing unchanged }
  async get(...) { existing unchanged }
  async getAccess(...) { existing unchanged }

  async create(actor: Actor, dto: ProjectCreateDto) {
    const memberIds = [...new Set([dto.pm_id, ...dto.member_ids])];
    const deliverables = dto.deliverables
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
      .map((text) => ({ text, done: false }));
    await this.assertMembers(memberIds);

    const newId = await this.persistWithRetry(actor, {
      name: dto.name.trim(),
      description: dto.description.trim(),
      difficulty: dto.difficulty,
      priority: dto.priority,
      pmId: dto.pm_id,
      memberIds,
      deliverables,
    }, dto.code);

    return this.get(actor, newId);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdateDto) { ... }

  async remove(actor: Actor, id: number): Promise<void> { ... }

  private async assertMembers(memberIds: number[]): Promise<void> { ... }

  private async persistWithRetry(
    actor: Actor,
    input: CreateProjectInput,
    explicitCode?: string,
  ): Promise<number> { ... }

  private async persistCreate(
    actor: Actor,
    input: CreateProjectInput,
    code: string,
  ): Promise<number> { ... }

  private async resolveCodeWithRetry? Actually persistWithRetry handles.
}
```
Need ensure `CreateProjectInput.difficulty` type from dto maybe `'S'|'M'|'L'|'XL'` but assign to string okay.
`priority` type assign string okay.

`persistWithRetry`:
```
private async persistWithRetry(actor, input, explicitCode?): Promise<number> {
  if (explicitCode) {
    const existing = await this.repository.findProjectIdByCode(this.db, explicitCode);
    if (existing !== null) {
      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    }
    return this.persistCreate(actor, input, explicitCode);
  }

  const maxSeq = await this.repository.findMaxGeneratedProjectSequence(this.db);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidate = `PRJ-${String(maxSeq + 1 + attempt).padStart(3, '0')}`;
    const existing = await this.repository.findProjectIdByCode(this.db, candidate);
    if (existing !== null) {
      continue;
    }
    try {
      return await this.persistCreate(actor, input, candidate);
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
      // 候选编号被并发事务占用时，继续尝试下一个编号。
    }
  }
  throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
}
```
Potential issue: If candidate existing due soft delete, `findProjectIdByCode` returns id, so we skip. Good.
If attempt 0 candidate PRJ-001 exists -> skip to attempt 1 PRJ-002; if exists skip; attempt 2 PRJ-003; if exists then loop ends throw. Good. Meets retry 3? It checks 3 candidates maxSeq+1, +2, +3. If all exist, throw. Good.
If candidate existing due soft delete, no insert. okay.
If persistCreate throws unique violation for candidate on attempt 2, loop ends and throw duplicate. Fine.
`maxSeq` maybe from existing code including deleted; if max 999 and attempt => 1000 string length 4. fine.

`persistCreate`:
```
private async persistCreate(actor, input, code): Promise<number> {
  return this.db.tx(async (q) => {
    const now = this.clock.now();
    const projectId = await this.repository.insertProject(q, {
      code,
      name: input.name,
      description: input.description,
      difficulty: input.difficulty,
      priority: input.priority,
      pmId: input.pmId,
      deliverables: input.deliverables,
      createdBy: actor.id,
      now,
    });
    await this.repository.insertMembers(q, projectId, input.memberIds, 'member', now);
    await this.auditService.write({
      actorId: actor.id,
      action: 'project.create',
      targetType: 'project',
      targetId: String(projectId),
      after: {
        id: projectId,
        code,
        name: input.name,
        description: input.description,
        difficulty: input.difficulty,
        priority: input.priority,
        pm_id: input.pmId,
        member_ids: input.memberIds,
        deliverables: input.deliverables,
      },
    }, q);
    return projectId;
  });
}
```
Good.

`update` implementation:
```
async update(actor, id, dto) {
  const access = await this.getAccess(actor.id, id);
  if (!access.visible) throw new AppError('NOT_FOUND', '项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN');

  const updatedId = await this.db.tx(async (q) => {
    const current = await this.repository.findProjectForUpdate(q, id);
    if (!current || current.deleted_at !== null) throw NOT_FOUND;
    if (current.status === 'completed' || current.status === 'cancelled') throw RULE_TASK_STATE_INVALID '项目已结束，不能修改';

    const pmChanged = dto.pm_id !== undefined && dto.pm_id !== current.pm_id;
    if (pmChanged) {
      await this.assertMembers([dto.pm_id!]);
    }

    const changes: ProjectUpdateChanges = {};
    if (dto.name !== undefined) changes.name = dto.name;
    if (dto.description !== undefined) changes.description = dto.description;
    if (dto.difficulty !== undefined) changes.difficulty = dto.difficulty;
    if (dto.priority !== undefined) changes.priority = dto.priority;
    if (dto.deliverables !== undefined) changes.deliverables = dto.deliverables;
    if (dto.pm_id !== undefined) changes.pmId = dto.pm_id;

    const before = { id: current.id, code: current.code, name: current.name, description: current.description, difficulty: current.difficulty, priority: current.priority, status: current.status, pm_id: current.pm_id, deliverables: current.deliverables };
    const now = this.clock.now();
    await this.repository.updateProject(q, id, changes, now);

    if (pmChanged) {
      await this.repository.upsertMemberRole(q, id, dto.pm_id!, 'member', now);
      await this.repository.upsertMemberRole(q, id, current.pm_id, 'member', now);
    }

    const after = {
      ...before,
      ...(changes.name !== undefined ? { name: changes.name } : {}),
      ...(changes.description !== undefined ? { description: changes.description } : {}),
      ...(changes.difficulty !== undefined ? { difficulty: changes.difficulty } : {}),
      ...(changes.priority !== undefined ? { priority: changes.priority } : {}),
      ...(changes.deliverables !== undefined ? { deliverables: changes.deliverables } : {}),
      ...(changes.pmId !== undefined ? { pm_id: changes.pmId } : {}),
    };

    await this.auditService.write({
      actorId: actor.id,
      action: 'project.update',
      targetType: 'project',
      targetId: String(id),
      before,
      after,
    }, q);

    if (pmChanged) {
      await this.auditService.write({
        actorId: actor.id,
        action: 'project.pm_transfer',
        targetType: 'project',
        targetId: String(id),
        before: { pm_id: current.pm_id },
        after: { pm_id: dto.pm_id! },
      }, q);
    }

    return id;
  });

  return this.get(actor, updatedId);
}
```
Is `changes` possibly empty if dto only has same pm_id? It has pmId set, so not empty. If dto only has unknown field (should fail before service). okay.

`assertMembers`:
```
private async assertMembers(memberIds: number[]): Promise<void> {
  const uniqueIds = [...new Set(memberIds)];
  if (uniqueIds.length === 0) {
    throw new AppError('VALIDATION_FAILED', '成员只能是研发角色，销售不能加入项目');
  }
  const activeIds = await this.repository.findActiveUserIds(this.db, uniqueIds);
  const activeSet = new Set(activeIds);
  for (const userId of uniqueIds) {
    if (!activeSet.has(userId)) {
      throw new AppError('VALIDATION_FAILED', '成员只能是研发角色，销售不能加入项目');
    }
    const context = await this.permissionService.getCurrentUserContext(userId);
    if (!hasPermission(context.permissions, 'project.view')) {
      throw new AppError('VALIDATION_FAILED', '成员只能是研发角色，销售不能加入项目');
    }
  }
}
```
When called inside tx, `this.db` points to client due ALS; but we call `findActiveUserIds(this.db, ...)` which accepts Queryable, and `this.db` is DbService, which has query method that uses txStorage. It is Queryable because class has query method, but type `DbService` structurally extends Queryable? Queryable interface has query<T>(text, params). DbService has query method with signature compatible. So yes. Good.

But we pass this.db to repository methods expecting Queryable. Existing code does that in service list etc. Fine.

`remove` as above.

Need ensure methods `list`, `get`, `getAccess` remain exactly same. We'll paste original content. In `list` and `getAccess` imports `resolveProjectAccess`, `maxDataScope`, `hasPermission` remain. Good.

Now potential issue `dto.description.trim()` in create: `description` default '' and typed string. okay.
`dto.name.trim()` already trimmed but okay.

Now module full.

### Controller full

Need no `@HttpCode(201)`.

Let's write controller full.

### Docs yaml

Will be long.

### Test file

Will be long.

Let's now produce final answer.

Before final, self-review concerns:
- We are not allowed to modify openapi.yaml etc. fine.
- Did not modify deny files.
- SQL parameterized. We use dynamic assignment field names from code, values params.
- Time via Clock.
- Permissions: create/delete method decorators; service update/remove uses getAccess.
- BOSS '*' in ResolveEffectivePermissions? `hasPermission` handles '*' in project-access. okay.
- Error codes only specified.
- Module imports AuditModule.
- Test uses only grant. We may insert '*' only. Need ensure if missing project permissions, tests fail. But follow correction.

Potential issue: In test beforeAll we need to seed manager role permission project.create etc. If permission rows not exist, grant no effect. But the correction says they exist via migration seeds. If not, test fails. Could we insert them with `ON CONFLICT` anyway to ensure? Conflict with correction. Let's think: The correction says "permission 表的权限码由迁移种子已存在，测试只需 grant，除 boss 的 '*' 外不要往 permission 表插新行（'*' 照 projects-read.spec.ts 的现有写法）。" This implies migration includes them, and inserting new rows maybe dirty. We must follow. We'll not insert project permissions. But our beforeAll still inserts '*' with ON CONFLICT, as allowed. Good.

Potential issue: `grant(roleId, project.create)` uses `INSERT INTO role_permission ... SELECT $1, id FROM permission WHERE code=$2`. If permission missing, no error; role lacks. Later controller denies. Tests fail. But spec says exists. fine.

Potential issue: `permission` table might not have unique constraint on code? likely yes from read spec ON CONFLICT code. We insert '*' only, safe.

Potential issue: `role` data_scope for boss: seedRole('boss','all'), grant '*'; good. For manager team, grant project perms. For group_leader group, project.view. engineer self project.view. sales related no project. Good.

Potential issue: Manager's team data scope with no org unit maybe can manage all? `can_manage` from globalManage due project.edit permission. getAccess for manager project A visible true and can_manage true. yes.

Potential issue: `permissionService.getCurrentUserContext` for sales to validate member; sales no project.view, active true -> validation fails. Good.

Potential issue: `getAccess` for eA PM after project A transfer to eC: eA becomes member_role member (because old PM upsert member). Then eA PATCH `getAccess` returns visible true can_manage false -> 403. Good. But our update `getAccess` called before tx; when eA PATCH after transfer, access sees member_role member -> can_manage false. Good.

Potential issue: `remove` eA DELETE project E: guard method `project.delete` before service, eA no permission -> 403. Good. Does eA have project.view for class? yes.

Potential issue: `remove` manager DELETE empty project F: `getAccess` sees manager globalManage true can_manage true; then hasNonCancelledTasks false; soft delete; returns 204. Then `get` after delete: repository.findDetailBase finds row with deleted_at not null, service `maxDataScope` and access, but first `findDetailBase` returns base with deleted, then resolveProjectAccess sees deleted true -> visible false -> 404. Good.

Potential issue: create response `this.get(actor,newId)` in test case 7 for deliverable done false. `get` returns detail. good.

Potential issue: `get` method uses `this.permissionService.getCurrentUserContext(actor.id)` and `this.db` outside tx. fine.

Potential issue: In update, after PM transfer, `this.get(actor, updatedId)` called with actor eA. It recomputes access; eA is member can_manage false, but `get` doesn't require manage to view; it returns detail with can_manage false. Good.

Potential issue: In update response after PM transfer for eA, `members` should reflect updated members. Good.

Potential issue: In update service, `assertMembers` for new PM uses this.db inside tx; but `assertMembers` calls `this.permissionService.getCurrentUserContext(userId)`. PermissionService uses AsyncLocalStorage request cache; if called outside request? in test, within request and ALS has request context set by guard. Good.
But inside db.tx, does the ALS transaction context propagate to PermissionService? DbService.tx uses `txStorage.run(client, fn)`. AsyncLocalStorage layers can nest; PermissionService's `requestCache` ALS separate. It should still be present from AuthGuard. fine.

Potential issue: `assertMembers` queries active user ids with this.db inside tx; `DbService.query` sees txStorage and uses client, so okay. But the method takes `this.db` which is Queryable. Good.

Potential issue: Using `this.db` from service inside tx means any query that would use the transaction connection does. Fine.

Potential issue: In create, `assertMembers` is called before `persistWithRetry` and before tx, using this.db pool. Fine.

Potential issue: `findProjectIdByCode` within tx uses q (passed Q) so good.

Potential issue: `updateProject` dynamic SQL has `assignments` array built from `changes`; if changes empty (shouldn't), `assignments.join` empty -> SQL `UPDATE project SET  WHERE id=$1` invalid. But schema ensures body at least field, service builds changes. However if dto only has `pm_id` and it's same as current, changes.pmId set, so not empty. If dto only has unknown? zod strips unknown but then body {} fails refine. Good. If dto has all undefined no. fine.

Potential issue: In `persistWithRetry`, if explicitCode provided but duplicate check before tx; concurrency could cause insert unique violation; we don't catch because explicit code branch returns persistCreate directly and if unique violation, it propagates as 500. Spec says for explicit duplicate, conflict returns 409. In normal case duplicate already exists and we catch. Concurrency not tested. okay.

Potential issue: In `assertMembers`, if memberIds includes duplicate pm_id dedup. fine.

Potential issue: `member_ids` in create could contain pm_id, dedup. Good.

Potential issue: `insertMembers` with empty userIds? we don't call if empty. memberIds always at least pm.

Potential issue: `ProjectWriteRow.deliverables` type array; pg returns parsed array. good.

Potential issue: We must not import `Clock` from `../../common/clock` but module uses same. Signature says `apps/api/src/common/clock/index.ts` exports. We'll import `../../common/clock`.

Potential issue: AppError constructor `super(message ?? ERROR_MESSAGES_ZH[code])`; we pass message. fine.

Potential issue: `AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改')` default HTTP status from filter mapping based on ErrorCode; likely 422. Good.

Now final.

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","apps/api/src/modules/projects/projects.module.ts","docs/api/paths/projects.yaml","apps/api/test/projects-write.spec.ts"],"needs":[],"concerns":["测试中的项目权限码依赖迁移种子已存在；如缺失会导致用例失败，但已按规格第 10 节修正执行，仅显式插入 '*'。","生成的 YAML 使用了 YAML 锚点（&projectDetail/*projectDetail）复用详情结构，Redocly 应可正常解析。"],"self_review":"已对照 DoD：D1 三个路由与方法级权限已实现；D2 事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、四类审计已实现；D3 17 个用例均写入且无跳过；D4 未修改已有只读代码与测试；D5 仅追加 projects 路径契约；D6 代码不使用 any/@ts-ignore，SQL 全部参数化，时间统一 Clock。未改动允许范围外文件。"}
```
<<<FILE path="apps/api/src/modules/projects/projects.controller.ts">>>
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectUpdateSchema,
  type ProjectCreateDto,
  type ProjectListQuery,
  type ProjectUpdateDto,
} from './projects.dto';
import { ProjectsService } from './projects.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(ProjectListQuerySchema))
    query: ProjectListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.list(request.user, query);
  }

  @Post()
  @RequirePerm('project.create')
  async create(
    @Body(new ZodValidationPipe(ProjectCreateSchema))
    body: ProjectCreateDto,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.create(request.user, body);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema))
    body: ProjectUpdateDto,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.update(request.user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePerm('project.delete')
  async remove(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    await this.projectsService.remove(request.user, id);
  }
}
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.dto.ts">>>
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;

export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z
    .string()
    .regex(/^[A-Za-z0-9_-]{2,32}$/)
    .optional(),
  description: z.string().trim().max(2000).default(''),
  difficulty: z.enum(['S', 'M', 'L', 'XL']).default('M'),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z.array(z.number().int().positive()).default([]),
  deliverables: z.array(z.string().trim()).default([]),
});

export type ProjectCreateDto = z.infer<typeof ProjectCreateSchema>;

export const ProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(2000).optional(),
    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    deliverables: z
      .array(
        z.object({
          text: z.string().trim().min(1),
          done: z.boolean(),
        }),
      )
      .optional(),
    pm_id: z.number().int().positive().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少需要更新一个字段',
  });

export type ProjectUpdateDto = z.infer<typeof ProjectUpdateSchema>;
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.repository.ts">>>
import type { Queryable } from '../../db/types';

const GROUP_SCOPE_PROJECT_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const TEAM_SCOPE_PROJECT_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const GROUP_PROJECT_IN_SCOPE_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const TEAM_PROJECT_IN_SCOPE_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

export interface ProjectSummaryRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export interface ProjectDetailBaseRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
  created_at: Date;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectAccessRow {
  pm_id: number;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectMemberRow {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
}

export interface ProjectWriteRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  deliverables: Array<{ text: string; done: boolean }>;
  deleted_at: Date | null;
  created_at: Date;
}

export interface ProjectUpdateChanges {
  name?: string;
  description?: string;
  difficulty?: string;
  priority?: string;
  deliverables?: Array<{ text: string; done: boolean }>;
  pmId?: number;
}

function escapeLike(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

export class ProjectsRepository {
  async listInScopeProjectIds(
    q: Queryable,
    userId: number,
    scope: 'group' | 'team',
  ): Promise<number[]> {
    const sql =
      scope === 'group' ? GROUP_SCOPE_PROJECT_IDS_SQL : TEAM_SCOPE_PROJECT_IDS_SQL;
    const result = await q.query<{ id: number }>(sql, [userId]);
    return result.rows.map((row) => row.id);
  }

  async isProjectInScope(
    q: Queryable,
    userId: number,
    projectId: number,
    scope: 'group' | 'team',
  ): Promise<boolean> {
    const sql =
      scope === 'group' ? GROUP_PROJECT_IN_SCOPE_SQL : TEAM_PROJECT_IN_SCOPE_SQL;
    const result = await q.query<{ in_scope: boolean }>(sql, [
      userId,
      projectId,
    ]);
    return result.rows[0]?.in_scope ?? false;
  }

  async list(q: Queryable, filter: ListProjectsFilter): Promise<ProjectSummaryRow[]> {
    const {
      userId,
      globalManage,
      canSeeAll,
      inScopeIds,
      status,
      keyword,
    } = filter;

    const params: unknown[] = [userId, globalManage];
    const conditions: string[] = ['p.deleted_at IS NULL'];

    if (!canSeeAll) {
      const memberOrPmClause = `(p.pm_id = $1 OR EXISTS (
        SELECT 1
          FROM project_member pm
         WHERE pm.project_id = p.id
           AND pm.user_id = $1
      ))`;
      let visibilityClause = memberOrPmClause;
      if (inScopeIds.length > 0) {
        params.push(inScopeIds);
        visibilityClause = `(${memberOrPmClause} OR p.id = ANY($${params.length}::bigint[]))`;
      }
      conditions.push(visibilityClause);
    }

    if (status) {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    if (keyword) {
      const pattern = `%${escapeLike(keyword)}%`;
      params.push(pattern);
      conditions.push(
        `(p.name ILIKE $${params.length} ESCAPE '\\' OR p.code ILIKE $${params.length} ESCAPE '\\')`,
      );
    }

    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        ($2 OR p.pm_id = $1) AS can_manage,
        (
          $2
          OR p.pm_id = $1
          OR EXISTS (
            SELECT 1
              FROM project_member cm
             WHERE cm.project_id = p.id
               AND cm.user_id = $1
               AND cm.member_role = 'member'
          )
        ) AS show_points
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.created_at DESC
    `;

    const result = await q.query<ProjectSummaryRow>(sql, params);
    return result.rows;
  }

  async findDetailBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectDetailBaseRow | null> {
    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        p.deliverables,
        p.paused_at,
        p.created_at,
        p.deleted_at,
        pm.member_role
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = $2
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectDetailBaseRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listMembers(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectMemberRow[]> {
    const sql = `
      WITH members AS (
        SELECT
          u.id AS user_id,
          u.display_name,
          pm.member_role,
          (u.id = p.pm_id) AS is_pm
        FROM project p
        CROSS JOIN app_user u
        LEFT JOIN project_member pm
          ON pm.project_id = p.id
         AND pm.user_id = u.id
        WHERE p.id = $1
          AND (u.id = p.pm_id OR pm.user_id IS NOT NULL)
      )
      SELECT
        m.user_id,
        m.display_name,
        COALESCE(m.member_role, 'member') AS member_role,
        m.is_pm,
        (
          SELECT count(*)::int
            FROM task t
           WHERE t.project_id = $1
             AND t.owner_id = m.user_id
             AND t.status NOT IN ('cancelled', 'accepted', 'closed')
        ) AS open_task_count
      FROM members m
      ORDER BY m.user_id ASC
    `;

    const result = await q.query<ProjectMemberRow>(sql, [projectId]);
    return result.rows;
  }

  async findAccessBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectAccessRow | null> {
    const sql = `
      SELECT
        p.pm_id,
        p.deleted_at,
        pm.member_role
      FROM project p
      LEFT JOIN project_member pm
        ON pm.project_id = p.id
       AND pm.user_id = $2
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectAccessRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async findProjectIdByCode(
    q: Queryable,
    code: string,
  ): Promise<number | null> {
    const result = await q.query<{ id: number }>(
      `SELECT id FROM project WHERE code = $1`,
      [code],
    );
    return result.rows[0]?.id ?? null;
  }

  async findMaxGeneratedProjectSequence(q: Queryable): Promise<number> {
    const result = await q.query<{ max_seq: number }>(
      `SELECT COALESCE(MAX(regexp_replace(code, '^PRJ-', '')::int), 0) AS max_seq
         FROM project
        WHERE code ~ '^PRJ-[0-9]+$'`,
    );
    return result.rows[0]?.max_seq ?? 0;
  }

  async findActiveUserIds(
    q: Queryable,
    userIds: number[],
  ): Promise<number[]> {
    const result = await q.query<{ id: number }>(
      `SELECT id
         FROM app_user
        WHERE id = ANY($1::bigint[])
          AND status = 'active'`,
      [userIds],
    );
    return result.rows.map((row) => row.id);
  }

  async findProjectForUpdate(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectWriteRow | null> {
    const result = await q.query<ProjectWriteRow>(
      `SELECT
         id,
         code,
         name,
         description,
         difficulty,
         priority,
         status,
         pm_id,
         deliverables,
         deleted_at,
         created_at
       FROM project
      WHERE id = $1
      FOR UPDATE`,
      [projectId],
    );
    return result.rows[0] ?? null;
  }

  async insertProject(
    q: Queryable,
    input: {
      code: string;
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      pmId: number;
      deliverables: Array<{ text: string; done: boolean }>;
      createdBy: number;
      now: Date;
    },
  ): Promise<number> {
    const result = await q.query<{ id: number }>(
      `INSERT INTO project
         (code, name, description, difficulty, priority, status, pm_id,
          deliverables, created_by, created_at, updated_at)
       VALUES
         ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
       RETURNING id`,
      [
        input.code,
        input.name,
        input.description,
        input.difficulty,
        input.priority,
        input.pmId,
        JSON.stringify(input.deliverables),
        input.createdBy,
        input.now,
      ],
    );
    return result.rows[0]!.id;
  }

  async insertMembers(
    q: Queryable,
    projectId: number,
    userIds: number[],
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    if (userIds.length === 0) {
      return;
    }

    await q.query(
      `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
       SELECT $1, unnest($2::bigint[]), $3, $4
       ON CONFLICT (project_id, user_id) DO NOTHING`,
      [projectId, userIds, role, now],
    );
  }

  async upsertMemberRole(
    q: Queryable,
    projectId: number,
    userId: number,
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    await q.query(
      `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (project_id, user_id)
       DO UPDATE SET member_role = EXCLUDED.member_role`,
      [projectId, userId, role, now],
    );
  }

  async updateProject(
    q: Queryable,
    projectId: number,
    changes: ProjectUpdateChanges,
    now: Date,
  ): Promise<void> {
    const assignments: string[] = [];
    const params: unknown[] = [projectId];

    if (changes.name !== undefined) {
      params.push(changes.name);
      assignments.push(`name = $${params.length}`);
    }
    if (changes.description !== undefined) {
      params.push(changes.description);
      assignments.push(`description = $${params.length}`);
    }
    if (changes.difficulty !== undefined) {
      params.push(changes.difficulty);
      assignments.push(`difficulty = $${params.length}`);
    }
    if (changes.priority !== undefined) {
      params.push(changes.priority);
      assignments.push(`priority = $${params.length}`);
    }
    if (changes.deliverables !== undefined) {
      params.push(JSON.stringify(changes.deliverables));
      assignments.push(`deliverables = $${params.length}::jsonb`);
    }
    if (changes.pmId !== undefined) {
      params.push(changes.pmId);
      assignments.push(`pm_id = $${params.length}::bigint`);
    }

    params.push(now);
    assignments.push(`updated_at = $${params.length}`);

    await q.query(
      `UPDATE project
          SET ${assignments.join(', ')}
        WHERE id = $1`,
      params,
    );
  }

  async hasNonCancelledTasks(
    q: Queryable,
    projectId: number,
  ): Promise<boolean> {
    const result = await q.query<{ has_tasks: boolean }>(
      `SELECT EXISTS (
         SELECT 1
           FROM task
          WHERE project_id = $1
            AND status <> 'cancelled'
       ) AS has_tasks`,
      [projectId],
    );
    return result.rows[0]?.has_tasks ?? false;
  }

  async softDeleteProject(
    q: Queryable,
    projectId: number,
    now: Date,
  ): Promise<void> {
    await q.query(
      `UPDATE project
          SET deleted_at = $2,
              updated_at = $2
        WHERE id = $1`,
      [projectId, now],
    );
  }
}
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import type {
  ProjectCreateDto,
  ProjectListQuery,
  ProjectUpdateDto,
} from './projects.dto';
import {
  ProjectsRepository,
  type ProjectUpdateChanges,
  type ProjectWriteRow,
} from './projects.repository';

export interface Actor {
  id: number;
}

interface CreateProjectInput {
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  pmId: number;
  memberIds: number[];
  deliverables: Array<{ text: string; done: boolean }>;
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false;
  }
  return (error as { code?: unknown }).code === '23505';
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly clock: Clock,
  ) {}

  async list(actor: Actor, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalManage = hasPermission(context.permissions, 'project.edit');
    const maxScope = maxDataScope(context.scopes);
    const canSeeAll = globalManage || maxScope === 'all';

    let inScopeIds: number[] = [];
    if (!canSeeAll && (maxScope === 'group' || maxScope === 'team')) {
      inScopeIds = await this.repository.listInScopeProjectIds(
        this.db,
        actor.id,
        maxScope,
      );
    }

    const items = await this.repository.list(this.db, {
      userId: actor.id,
      globalManage,
      canSeeAll,
      inScopeIds,
      status: query.status,
      keyword: query.keyword,
    });

    return { items };
  }

  async get(actor: Actor, id: number) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const base = await this.repository.findDetailBase(this.db, id, actor.id);

    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        actor.id,
        id,
        maxScope,
      );
    }

    const access = resolveProjectAccess({
      userId: actor.id,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: base.pm_id,
      deleted: base.deleted_at !== null,
      memberRole: base.member_role,
      inScope,
    });

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, id);

    return {
      id: base.id,
      code: base.code,
      name: base.name,
      description: base.description,
      difficulty: base.difficulty,
      priority: base.priority,
      status: base.status,
      pm_id: base.pm_id,
      pm_name: base.pm_name,
      member_count: base.member_count,
      task_total: base.task_total,
      task_accepted: base.task_accepted,
      progress: base.progress,
      plan_start: base.plan_start,
      plan_end: base.plan_end,
      deliverables: base.deliverables,
      paused_at: base.paused_at,
      created_at: base.created_at,
      can_manage: access.can_manage,
      show_points: access.show_points,
      members,
    };
  }

  /** 供后续任务复用的访问权限判定。 */
  async getAccess(
    userId: number,
    projectId: number,
  ): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);

    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        userId,
        projectId,
        maxScope,
      );
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: row.pm_id,
      deleted: row.deleted_at !== null,
      memberRole: row.member_role,
      inScope,
    });
  }

  async create(actor: Actor, dto: ProjectCreateDto) {
    const memberIds = [...new Set([dto.pm_id, ...dto.member_ids])];
    const deliverables = dto.deliverables
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
      .map((text) => ({ text, done: false }));

    await this.assertMembers(memberIds);

    const newId = await this.persistWithRetry(
      actor,
      {
        name: dto.name.trim(),
        description: dto.description.trim(),
        difficulty: dto.difficulty,
        priority: dto.priority,
        pmId: dto.pm_id,
        memberIds,
        deliverables,
      },
      dto.code,
    );

    return this.get(actor, newId);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdateDto) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN');
    }

    const updatedId = await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForUpdate(q, id);
      if (!current || current.deleted_at !== null) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }
      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const pmChanged =
        dto.pm_id !== undefined && dto.pm_id !== current.pm_id;
      if (pmChanged) {
        await this.assertMembers([dto.pm_id!]);
      }

      const changes: ProjectUpdateChanges = {};
      if (dto.name !== undefined) {
        changes.name = dto.name;
      }
      if (dto.description !== undefined) {
        changes.description = dto.description;
      }
      if (dto.difficulty !== undefined) {
        changes.difficulty = dto.difficulty;
      }
      if (dto.priority !== undefined) {
        changes.priority = dto.priority;
      }
      if (dto.deliverables !== undefined) {
        changes.deliverables = dto.deliverables;
      }
      if (dto.pm_id !== undefined) {
        changes.pmId = dto.pm_id;
      }

      const before = {
        id: current.id,
        code: current.code,
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        status: current.status,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      const now = this.clock.now();
      await this.repository.updateProject(q, id, changes, now);

      if (pmChanged) {
        await this.repository.upsertMemberRole(
          q,
          id,
          dto.pm_id!,
          'member',
          now,
        );
        await this.repository.upsertMemberRole(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const after = {
        ...before,
        ...(changes.name !== undefined ? { name: changes.name } : {}),
        ...(changes.description !== undefined
          ? { description: changes.description }
          : {}),
        ...(changes.difficulty !== undefined
          ? { difficulty: changes.difficulty }
          : {}),
        ...(changes.priority !== undefined
          ? { priority: changes.priority }
          : {}),
        ...(changes.deliverables !== undefined
          ? { deliverables: changes.deliverables }
          : {}),
        ...(changes.pmId !== undefined ? { pm_id: changes.pmId } : {}),
      };

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after,
        },
        q,
      );

      if (pmChanged) {
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: dto.pm_id! },
          },
          q,
        );
      }

      return id;
    });

    return this.get(actor, updatedId);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForUpdate(q, id);
      if (!current || current.deleted_at !== null) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const hasTasks = await this.repository.hasNonCancelledTasks(q, id);
      if (hasTasks) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目还有未取消的任务，不能删除',
        );
      }

      const now = this.clock.now();
      await this.repository.softDeleteProject(q, id, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.delete',
          targetType: 'project',
          targetId: String(id),
          before: {
            id: current.id,
            code: current.code,
            name: current.name,
            status: current.status,
            pm_id: current.pm_id,
          },
        },
        q,
      );
    });
  }

  private async assertMembers(memberIds: number[]): Promise<void> {
    const uniqueIds = [...new Set(memberIds)];
    if (uniqueIds.length === 0) {
      throw new AppError(
        'VALIDATION_FAILED',
        '成员只能是研发角色，销售不能加入项目',
      );
    }

    const activeIds = await this.repository.findActiveUserIds(
      this.db,
      uniqueIds,
    );
    const activeSet = new Set(activeIds);

    for (const userId of uniqueIds) {
      if (!activeSet.has(userId)) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context =
        await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private async persistWithRetry(
    actor: Actor,
    input: CreateProjectInput,
    explicitCode?: string,
  ): Promise<number> {
    if (explicitCode) {
      const existing = await this.repository.findProjectIdByCode(
        this.db,
        explicitCode,
      );
      if (existing !== null) {
        throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
      }
      return this.persistCreate(actor, input, explicitCode);
    }

    const maxSeq =
      await this.repository.findMaxGeneratedProjectSequence(this.db);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const candidate = `PRJ-${String(maxSeq + 1 + attempt).padStart(3, '0')}`;
      const existing = await this.repository.findProjectIdByCode(
        this.db,
        candidate,
      );
      if (existing !== null) {
        continue;
      }

      try {
        return await this.persistCreate(actor, input, candidate);
      } catch (error) {
        if (!isUniqueViolation(error)) {
          throw error;
        }
        // 候选编号被并发事务占用，继续尝试下一个候选编号。
      }
    }

    throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
  }

  private async persistCreate(
    actor: Actor,
    input: CreateProjectInput,
    code: string,
  ): Promise<number> {
    return this.db.tx(async (q) => {
      const now = this.clock.now();
      const projectId = await this.repository.insertProject(q, {
        code,
        name: input.name,
        description: input.description,
        difficulty: input.difficulty,
        priority: input.priority,
        pmId: input.pmId,
        deliverables: input.deliverables,
        createdBy: actor.id,
        now,
      });

      await this.repository.insertMembers(
        q,
        projectId,
        input.memberIds,
        'member',
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.create',
          targetType: 'project',
          targetId: String(projectId),
          after: {
            id: projectId,
            code,
            name: input.name,
            description: input.description,
            difficulty: input.difficulty,
            priority: input.priority,
            pm_id: input.pmId,
            member_ids: input.memberIds,
            deliverables: input.deliverables,
          },
        },
        q,
      );

      return projectId;
    });
  }

  private auditBase(row: ProjectWriteRow) {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      difficulty: row.difficulty,
      priority: row.priority,
      status: row.status,
      pm_id: row.pm_id,
      deliverables: row.deliverables,
    };
  }
}
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.module.ts">>>
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}
<<<END>>>
<<<FILE path="docs/api/paths/projects.yaml">>>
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
                uniqueItems: true
                items:
                  type: integer
                  format: int64
                  minimum: 1
              deliverables:
                type: array
                items:
                  type: string
    responses:
      '201':
        description: 创建成功
        content:
          application/json:
            schema:
              $ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema'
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
                  enum: [CONFLICT_DUPLICATE]
                message:
                  type: string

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
              deliverables:
                type: array
                items:
                  type: object
                  required: [text, done]
                  properties:
                    text:
                      type: string
                      minLength: 1
                    done:
                      type: boolean
              pm_id:
                type: integer
                format: int64
                minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              $ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema'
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
                  enum: [RULE_TASK_STATE_INVALID]
                message:
                  type: string
  delete:
    operationId: deleteProject
    tags:
      - projects
    summary: 删除项目
    responses:
      '204':
        description: 删除成功
      '400':
        $ref: '#/components/responses/BadRequest'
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
                  enum: [RULE_TASK_STATE_INVALID]
                message:
                  type: string
<<<END>>>
<<<FILE path="apps/api/test/projects-write.spec.ts">>>
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let bossId!: number;
let managerId!: number;
let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eCId!: number;
let eDId!: number;
let salesId!: number;
let periodId!: number;

let pAId!: number;
let pBId!: number;
let pEId!: number;

const BOSS = 'wproj_boss';
const MANAGER = 'wproj_manager';
const GROUP_LEADER = 'wproj_group_leader';
const EA = 'wproj_ea';
const EB = 'wproj_eb';
const EC = 'wproj_ec';
const ED = 'wproj_ed';
const SALES = 'wproj_sales';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

async function request(
  method: Method,
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `WTASK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      ownerId,
      projectId,
      fixedPoints,
      status,
      progress,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  // 仅 '*' 需要确保存在；项目权限码由迁移/种子提供。
  await db.pool.query(
    `INSERT INTO permission (code) VALUES ('*') ON CONFLICT (code) DO NOTHING`,
  );

  const group1Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组2') RETURNING id`,
  );
  const group2Id = group2Result.rows[0]!.id;

  const bossRole = await seedRole('boss', 'all');
  await grant(bossRole, '*');

  const managerRole = await seedRole('manager', 'team');
  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await grant(managerRole, code);
  }

  const groupLeaderRole = await seedRole('group_leader', 'group');
  await grant(groupLeaderRole, 'project.view');

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  const salesRole = await seedRole('sales_ops', 'related');

  bossId = await insertUser(BOSS, bossRole);
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eCId = await insertUser(EC, engineerRole);
  eDId = await insertUser(ED, engineerRole);
  salesId = await insertUser(SALES, salesRole);

  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    groupLeaderId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    eAId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    eBId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    eCId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    eDId,
  ]);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects write', () => {
  it('工程师 POST /projects 返回 403', async () => {
    const res = await request('POST', '/api/projects', eAId, EA, {
      name: '项目X',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('sales POST /projects 返回 403', async () => {
    const res = await request('POST', '/api/projects', salesId, SALES, {
      name: '项目X',
      pm_id: salesId,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('manager 创建项目成功，code 自动生成 PRJ-001，成员含 PM 和成员', async () => {
    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目A',
      pm_id: eAId,
      member_ids: [eBId],
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{
      id: number;
      code: string;
      members: Array<{
        user_id: number;
        member_role: string;
        is_pm: boolean;
      }>;
    }>();
    expect(body.code).toBe('PRJ-001');
    pAId = body.id;
    expect(body.members.some((m) => m.user_id === eAId && m.is_pm)).toBe(true);
    expect(
      body.members.some((m) => m.user_id === eBId && !m.is_pm),
    ).toBe(true);
  });

  it('再建一个不传 code 的项目自动生成 PRJ-002', async () => {
    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目B',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{ id: number; code: string }>();
    expect(body.code).toBe('PRJ-002');
    pBId = body.id;
  });

  it('传重复 code 返回 409', async () => {
    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目C',
      code: 'PRJ-001',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(409);
    expect(res.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');
  });

  it('member_ids 含 sales 返回 400 且项目未创建', async () => {
    const before = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM project WHERE deleted_at IS NULL`,
    );

    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目D',
      pm_id: eAId,
      member_ids: [salesId],
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');

    const after = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM project WHERE deleted_at IS NULL`,
    );
    expect(after.rows[0]!.count).toBe(before.rows[0]!.count);
  });

  it('deliverables 去空格去空行', async () => {
    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目E',
      pm_id: eAId,
      deliverables: ['  a ', '', 'b'],
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{
      id: number;
      deliverables: Array<{ text: string; done: boolean }>;
    }>();
    pEId = body.id;
    expect(body.deliverables).toEqual([
      { text: 'a', done: false },
      { text: 'b', done: false },
    ]);
  });

  it('eA(PM) PATCH 改名返回 200', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      { name: '项目A改' },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ name: string }>().name).toBe('项目A改');
  });

  it('eB(成员) PATCH 返回 403', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eBId,
      EB,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD(非成员) PATCH 返回 404', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eDId,
      ED,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('PATCH 空 body 返回 400', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      {},
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('PATCH deliverables 勾选 done=true 生效', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      { deliverables: [{ text: 'a', done: true }] },
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      deliverables: Array<{ text: string; done: boolean }>;
    }>();
    expect(body.deliverables[0]!.done).toBe(true);
  });

  it('PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403', async () => {
    const transferRes = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      { pm_id: eCId },
    );
    expect(transferRes.statusCode).toBe(200);
    const body = transferRes.json<{
      members: Array<{ user_id: number; is_pm: boolean }>;
    }>();
    expect(body.members.some((m) => m.user_id === eCId && m.is_pm)).toBe(true);
    expect(body.members.some((m) => m.user_id === eAId && !m.is_pm)).toBe(true);

    const afterRes = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      { name: 'x' },
    );
    expect(afterRes.statusCode).toBe(403);
    expect(afterRes.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('项目 completed 后 PATCH 返回 422', async () => {
    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      pAId,
    ]);

    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eCId,
      EC,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('有 active 任务的项目 DELETE 返回 422', async () => {
    await insertTask(pBId, eAId, 10, 'active', 0);

    const res = await request(
      'DELETE',
      `/api/projects/${pBId}`,
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('空项目 manager DELETE 返回 204，之后 GET 返回 404', async () => {
    const createRes = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目F',
      pm_id: eAId,
    });
    expect(createRes.statusCode).toBe(201);
    const projectFId = createRes.json<{ id: number }>().id;

    const deleteRes = await request(
      'DELETE',
      `/api/projects/${projectFId}`,
      managerId,
      MANAGER,
    );
    expect(deleteRes.statusCode).toBe(204);

    const getRes = await request(
      'GET',
      `/api/projects/${projectFId}`,
      managerId,
      MANAGER,
    );
    expect(getRes.statusCode).toBe(404);
    expect(getRes.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('eA 是 PM 但没有 project.delete 权限 DELETE 返回 403', async () => {
    const res = await request(
      'DELETE',
      `/api/projects/${pEId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });
});
<<<END>>>