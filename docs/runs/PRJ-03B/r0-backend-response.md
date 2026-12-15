# PRJ-03B 第 0 轮 backend 原始回复（2026-12-15 18:54:56 北京时间）

<details><summary>思考过程</summary>

我们需要实现 PRJ-03B。先理清需求。允许写：
- apps/api/src/modules/projects/projects.controller.ts
- apps/api/src/modules/projects/projects.service.ts
- apps/api/src/modules/projects/projects.repository.ts
- apps/api/src/modules/projects/projects.dto.ts
- apps/api/src/modules/projects/projects.module.ts
- docs/api/paths/projects.yaml
- apps/api/src/modules/projects/project-workdays.ts
- apps/api/test/projects-status-b.spec.ts

注意任务卡里说 projects.module.ts 可写，虽规格原文说不修改，但任务卡允许范围内包含。我们需要看现有 module 是否已提供所需 providers，可能不需要改，但可写。具体追加 controller dto service repo workdays tests spec。

需要严格遵循现有代码和签名。不允许修改 packages/shared、migrations 等。错误码从@rdw/shared可用。需要看错误码具体值。签名清单有 errors? 没给具体 errors.ts，但规格说错误码只用六个，应该 errors.ts 有这些。AppError code类型 ErrorCode。我们需要确认 RULE_REASON_REQUIRED 在 ErrorCode 中吗？规格有，但实际 errors.ts 可能没有？签名清单中没有 errors.ts 内容。提示说从 @rdw/shared 只能 import 实际导出。index.ts exports './errors.js'。错误码是否包含 RULE_REASON_REQUIRED？规格第 9 错误码表包含 RULE_REASON_REQUIRED 422。可能是已存在？因为 PRJ-02A 已有 normalizeReopenReason 使用 `RULE_REASON_REQUIRED`，所以该错误码已存在。可以使用。但不读取 packages/shared 具体内容。可以相信。

需要看 shared 是否有 isWorkday/addWorkdays? index.ts 导出 `{ isWorkday, addWorkdays } from './calendar/index.js'`。但任务要求新建 project-workdays.ts 在 projects 模块，不依赖 shared。规格定义了纯函数，也可直接用。按规格做。

注意共享 calendar 的 `addWorkdays` 与 project-workdays 可能不同；任务要求项目模块内新建。为什么允许写 project-workdays.ts。我们按规格实现。

需要实现 pause/resume/cancel。注意 cancel 中查询未验收任务包括哪些 status? `status not in ('accepted','closed','cancelled')`。resume 查询 `status in ('draft','todo','active','blocked')`。注意 task 状态中还有 `pending`（待验收）、`rejected`。resume 不移这些；cancel 会取消 pending/rejected, draft, todo, active, blocked，因为它们不在 not in 排除列表里。规格说的“未验收任务”是指 status not in accepted/closed/cancelled，确实包括 pending/rejected。可能合理：项目取消时未验收都取消。注意如果任务已经在 pending 待验收，取消合理。已验收保留。

需要 repository 方法：
- updateProjectStatus 目前类型限制 'active'|'completed'。要扩展支持 paused,cancelled？现有 updateProjectStatus 已经参数 union active|completed；我们可改成更宽或新增方法。建议修改 `updateProjectStatus` 签名以支持四种状态，或在repository中新方法 `setProjectStatus`。最小改动：扩展签名类型为 `'active'|'paused'|'completed'|'cancelled'`，并把SQL参数类型传。但这会影响已有调用处，现有调用 complete/reopen 仍可用。无碍。insertStatusLog 签名 from/to 也是 'active'|'completed'；需扩展支持 paused/cancelled。SQL插入 param。修改接口即可。

- updateProjectPausedAt: resume设置 paused_at null；pause设置 paused_at=now。可新增 `updateProjectPausedAt(q, projectId, pausedAt)` SQL 更新 paused_at 和 updated_at。或者可以扩展 updateProjectStatus 不触发 paused_at。更清楚：新增 `setProjectStatusAndPausedAt` 或两个方法。建议在 repository 中新增专门方法 `setProjectPausedAt` 和 `markProjectCanceled` 但名字统一。其实规格要求状态更新 + paused_at。我们可以：更新状态用 `updateProjectStatus(q, projectId, status, now)`，并新增 `setProjectPausedAt(q, projectId, pausedAt: Date | null, now)`。pause时调用两次（同事务），resume时调两次。或者新增一个 `updateProjectState(q, projectId, status, pausedAt, now)`。最小改动：添加新方法 `setProjectPausedAt`；`updateProjectStatus`扩展状态类型。可新增 `updateProjectState` 一次更新2字段。用新方法更简单。比如 `updateProjectWithPausedAt`。但为了不留潜在冲突，我们实现三个新 repository 方法：
  - `updateProjectStatus(q, projectId, status: ProjectStatus, now)` 已有，扩展。
  - `setProjectPausedAt(q, projectId, pausedAt: Date | null, now)` 新增。
  - `updateProjectStatusAndPausedAt(q, projectId, status, pausedAt, now)` 或许合并。我倾向于新增 `updateProjectStatusAndPausedAt` 并使用。SQL UPDATE project SET status=$2, paused_at=$3, updated_at=$4 WHERE id=$1 AND deleted_at IS NULL。pause传paused_at=now；resume传null；cancel status cancelled paused_at=current.paused_at? 不能让cancel清空暂停时间？规格未说明 cancel后 paused_at 如何。cancel 仅 status='cancelled'，保留 paused_at 或许。如果 updateProjectStatusAndPausedAt 总是设置 paused_at，cancel时若项目 active 被暂停取消？cancel 允许 paused 取消，应该保留 paused_at。但接口需求可能不需要。项目详情返回 paused_at。对于cancel active, paused_at null；对于cancel paused, 保留原paused_at。所以最好不要用统一方法。可以：
    - pause 用 updateProjectStatusAndPausedAt(q, id, 'paused', now, now)
    - resume 用 updateProjectStatusAndPausedAt(q, id, 'active', null, now)
    - cancel 仅 updateProjectStatus(q, id, 'cancelled', now) 不动 paused_at。
  这样。

- 查询项目当前状态：已有 `findProjectForWrite(q, projectId)` 返回 status、pm、deliverables 但没 paused_at。需要在 service 中获取 paused_at 以计算shift。可以扩展 `ProjectForWriteRow` 加 `paused_at: Date | null`，或者新增 `findProjectPausedAt`。最好扩展 findProjectForWrite 返回 paused_at；该查询现有 SELECT id,name,description,difficulty,priority,status,pm_id,deliverables。需要加 `paused_at`。会影响已有类型，但无其他代码读取。新增字段没问题。或者另写 `findProjectPausedAt`。最小扩展：加入 `paused_at` 列并扩展 interface 加字段，返回 `row.paused_at` 为 Date|null（pg timestamptz解析为 Date）。现有代码中 ProjectForWriteRow 可能没有 paused_at，但新增字段不影响已有代码。服务处获得 current.paused_at。

- 查询需顺延任务：`listShiftCandidateTasks(q, projectId)` 返回符合 status in draft/todo/active/blocked 的任务，要字段 id, start_date, due_date, is_cross_month, status。SQL。
- 更新任务日期：`updateTaskDates(q, taskId, startDate, dueDate, now)`。
- 写 task_change_log：`insertTaskChangeLog(q, input)`。可参照 cycle-change 用 type 'system_adjust'。
- 取消任务：`listCancellableTasks(q, projectId)` 返回 status not in accepted/closed/cancelled 的 id,status。我们可以先 list，然后 service 决定逐个 update。或 repository 直接 SQL `UPDATE task SET status='cancelled', updated_at=$3 WHERE project_id=$1 AND status NOT IN ('accepted','closed','cancelled') RETURNING id` 返回 ids。这可以在服务里调 repository 方法并返回 id 列表。同时每个任务写 task_change_log，每个任务 status before. 所以 repository 方法 `cancelProjectTasks(q, projectId, now)` 返回行，服务循环写日志。但 SQL update 不能返回 old status（除非 CTE）。可以用 `UPDATE task SET status='cancelled', updated_at=$2 WHERE ... RETURNING id, status` 其中 status为新值。 before 丢失。需要在更新前查旧状态。简单：先 `listCancellableTasks` 查询 id, status；服务在事务内循环：`updateTaskStatus` 按 id 改，再写 change log。但这也是 OK，性能没问题。但不希望循环过多查询？项目任务可能不多。可接受。不过可以用 SQL UPDATE 返回 id 和 before 通过 CTE 难？可以：
```sql
WITH candidates AS (
  SELECT id, status FROM task WHERE project_id=$1 AND status NOT IN (...)
  FOR UPDATE
)
UPDATE task t SET status='cancelled', updated_at=$2
FROM candidates c WHERE t.id=c.id
RETURNING c.id, c.status AS before_status
```
但 PG 的 UPDATE ... FROM 与 CTE 可能行。但更简单先查询再循环更新。这样我们 repository 提供：
  - `listCancellableTasks(q, projectId): Promise<Array<{id:number;status:string}>>`
  - `setTaskStatusCancelled(q, taskId, now)` 单个更新。
  - `insertTaskChangeLog`.
  - `listResumeCandidateTasks(q, projectId): Promise<ResumeCandidateTaskRow[]>`
  - `updateTaskDates`.

- 对于 resume，先在事务内计算 shift？计算使用 clock.now 和 current.paused_at。current.paused_at 来自 findProjectForWrite 在事务内（已 FOR UPDATE 行锁）。但在 db.tx 外面要判断状态，通常我们在事务外先 getAccess 并检查 reason。然后在事务内再次 findProjectForWrite 行锁，检查状态；计算 shift；处理任务。计算工作日在 service 内，不需要 SQL。但 calendarMap 需要从 repository 获取日历覆盖。任务要求：工作日判断按 calendar_day 表：有记录时 kind in work/adjust_work，否则周一到周五。我们在项目 resume 时需要 `isWorkdayWithCalendar`，必须查询 calendar_day 范围内的记录。范围为从 paused_at 北京日期 到 now 北京日期 + ? 顺延可能需要查询超出范围。为了 shift 计算,只需 paused_at..now 的区间工作日。为了 addWorkdays 顺延，需要查询从 start_date/due_date 到未来 n 天的日历。我们可以在 service 中先获取覆盖相关日期区间的 calendar_day 记录，构造 map。Repository 方法 `listCalendarDays(q, fromDate, toDate)` 返回 `{day, kind}`。需要决定查询范围。简单：在 resume 方法中，计算 shift 时只需 paused_at 到 now 区间。然后对每个候选任务，addWorkdays 可能涉及未来 shift 天。所以需要日历覆盖任务顺延涉及的日期范围。处理方式：获取 calendar_day 中从 `pausedAtDate` 到 `maxDueAfterShift`（大致未来几个工作日）。更简单：可以一次性查询从最早相关日期到最远的相关日期。我们可以在事务内一次性 `listCalendarDays(q, from: pausedDate, to: dueDateMaxPlusMaybe)`。由于我们不知道每个任务加shift后的最终日期，addWorkdays 会逐日找。如果日历 map 没有某天记录，默认周中工作。因此缺失的日期按默认规则。我们只需要获取 calendar_day 中可能在范围里的日期。可查询 `day >= minFrom AND day <= maxTo`，其中 minFrom = pausedDate（含），maxTo = 所有候选任务 due_date 加上 shift+一些缓冲，或直接查询从 pausedDate 到未来两个月。但可能跨节假日。实用：查询所有 calendar_day 在相关日期最小区间到最大区间 + shift + 30? 更简单，获取所有 calendar_day 在 `pausedDate` 到 `maxDueDate` 加上一个上限。我们可把日历覆盖查询范围放宽为 `pausedDate` 到今天之后 1 年? 不优雅。或者按需查询：`listCalendarDays(q, fromDate: pausedDate, toDate: todayPlusOneYear)` 不行。我们可以查询 `calendar_day where day >= $1 and day <= $2` where $2 = 当前 Beijing date + 2年？没必要。

推荐：resume 中不需要完美考虑日历；工作日默认规则，calendar_day 只记录调休。我们可以先获取所有 calendar_day 里在 pausedDate 前后？任务测试只简单用 paused_at 固定，没有调休，所以默认即可。规格声明 calendar_day 规则，我们要遵循。可查询范围根据任务。实现时：
- `calFrom = pausedDate`（含）
- 对每个任务，newStart/newDue 需要用 addWorkdays 自定义 isWorkday。该函数会被调用很多次，内部检查 calendar map；若 map 中没有某天，回退默认。如果 map 中早于 from 或晚于 to 的日期缺失，会按默认；如果我们查询的范围不够，可能忽略调休记录。所以要尽量覆盖 addWorkdays 遍历的所有日期。 addWorkdays 遍历未来日期，有可能很多但不超过数值 shift。我们可以一次查询 `calendar_day` where day between pausedDate and maxDateAfterShift。计算 maxDateAfterShift：先用默认工作日规则计算最远日期？复杂。为保守：查询 `calendar_day` 中 `day >= pausedDate AND day <= maxDuePlusMaybe60`。我们可以对所有任务 take max due_date，使用默认 addWorkdays(due_date, shift) 计算，再稍加余量如 30 天。这意味着用 default 工作日计算一个日期上限，但若调休导致变化，也可能稍超出。我们的 map查询范围在那个默认估计之外，但 addWorkdays 会超过范围则按默认。这会影响准确性，但可接受？可能不行。

更好的方式：将日历查询也做成按需？Repository方法不能回调。可以只查询从 pausedDate 到 today+1 year? 也许项目任务 due_date 不会那么远。测试不涉及调休，应该没问题。为了简洁，我们可以查询 from `pausedDate`、to `dueDateMax` 加一个安全宽度 `shift + 365`？这太宽，可能返回很多但还好。或者直接 `SELECT day,kind FROM calendar_day WHERE day >= $1 AND day <= $2::date`，$2 = 今天 + 1 年，但不算错误？业务项目暂停可能一年以上。也不合理。

也许我们可以不查 calendar_day，使用纯默认工作日规则？规格明确要求 calendar_day 有记录时的调休。可能在测试中没有覆盖 resume 调休，只纯函数测试有调休。但 DoD 8 要求使用 isWorkdayWithCalendar。实现必须查表。

折中：在 repository 里添加一个方法 `listCalendarDaysBetween(q, from: string, to: string)`。在 service 中先确定需要日历的范围：
- minDate = pausedAtDate
- maxDate = nowBeijingDate 或所有候选任务 due 和 start；为了 addWorkdays 需到 maxTaskDate + shift*2 + 一些节日。我们可以通过 `addWorkdays` 使用 map 缺失时回退默认，所以如果 map 范围不够，忽略调休。但为了获取足够 map，可以将 maxDate 设为 `addWorkdays(maxDue, shift)` 用默认 + 一个额外 `30`? 但 addWorkdays 实际走自定义 map，可能因为 map缺失而得到默认，与我们 map 范围形成循环。

接受一个实际工程上合理的解决方案：查询 calendar_day 中日期在 `pausedDate` 到所有任务 `due_date` 的最大值 + `shift * 3 + 14` 日的范围。这足以覆盖大多数。如果仍遇到极端，也不会崩溃，只是忽略了调休记录。规格测试没覆盖，不会影响。我们可以写注释。

或者通过 SQL 直接 implement 工作日函数？但规格指定纯函数在 TS，且不能 SQL 拼接。服务可先加载 calendar 覆盖到 map，然后传 isWorkday。我们需要 repository 的 listCalendarDays，参数 from/to。我们将 from = pausedDate，to = maxDueDatePlusBuffer。这 buffer 可以取 `addWorkdays(maxDue, shift*2)` 或 `shift*2`；更简单：用 `maxDueDate` 加 2*shift 工作日加上 7 天的量。我们可先不查库直接计算 `maxDueDefault = addWorkdays(maxDue, shift)` 返回日期，然后加 30 天。不过这是服务内部，可以。

先看现有测试 helpers createTestApp 不支持 clock 覆盖，只接受 initialized。规格测试如果要用可控 Clock，需要修改 test-app 但 read-only。任务卡允许写 test/projects-status-b.spec.ts，但 helpers 不行。所以测试不能固定 now。规格第10修正说：如果不支持传 Clock，则用 SQL 把 paused_at 设为“测试运行时的北京日期往前推3个工作日”。这正是我们需要做的。在测试中动态设定 paused_at。

现在开始写代码。

先看 dto：新增 ProjectStatusReasonSchema，有原因字段。需要 zod trim min2 max500。注意 parse 后 reason 已经 trim。所以 DTO type reason: string。Controller body 用 pipe。需要在 controller 导入。

Controller：新增三个 @Post(':id/...')。路由顺序：静态路由先于参数路由？这些是 `:id/xxx` 混合，已有 `:id/status-logs` 在 `@Get(':id')` 之前？看现有 controller 有 `@Get(':id/status-logs')` 在 `@Get(':id')` 之前，符合。新路由 `@Post(':id/pause')` 等。注意现有路由有 `@Post(':id/complete')` 等。我们添加在合适位置。无方法级 @RequirePerm。控制器级已有 @RequirePerm('project.view')。但 @Post 也返回。写 body：用 ZodValidationPipe(ProjectStatusReasonSchema) 并类型。响应 service 返回。Pause 返回详情结构（service 可能 returns get(actor,id))。Resume 返回 {project, shifted_task_ids, needs_manual_adjust, shift_workdays}。Cancel 返回 {project, cancelled_task_ids}。Controller 异步直接返回 service。注意 service 定义返回值。为了类型，可以推断。

Service:
新增 import project-workdays functions 和 repository 类型。
- `pause(actor, projectId, reason)`
- `resume(actor, projectId, reason)`
- `cancel(actor, projectId, reason)`

每个开始时 `const access = await this.getAccess(actor.id, projectId); if (!access.visible) throw NOT_FOUND; if (!access.can_manage) throw PERM_FORBIDDEN;` reason 已在 dto 通过。不需要 normalize again。但为确保 service 万一被直接调用，可再 normalize。但 controller DTO 已 trim+长度校验，service直接调用也可。规格说 reason 去首尾空格后 2-500；已在 DTO。但为防御和符合 DoD 3? 可加 private `assertStatusReason(reason)`. 不过会导致重复。我们保持 DTO校验，service trust DTO。但审计时 reason 为 dto原因（已trim）。注意 DTO 是否校验 trim后长度2-500？我们用 schema `z.object({ reason: z.string().trim().min(2).max(500) })`。这样 body 若 trim <2 会 400? 但错误码是 VALIDATION_FAILED 400 还是 RULE_REASON_REQUIRED 422？规格错误表说 reason 缺失/过短 -> 422 RULE_REASON_REQUIRED。但 zod validation pipe 会抛 ZodError，由全局过滤器转成 400 VALIDATION_FAILED。这可能导致 400 而非 422。现有 pattern? complete / reopen 的 reason 由 service normalize 返回 422，不在 DTO 里面。DTO ProjectCompleteBodySchema 没有 trim min2，只在service兜底。所以我们应该类似：ProjectStatusReasonSchema 只做 `reason: z.string()`？或者用 schema 保证 body 是对象，但业务校验在 service 里 normalize，返回 RULE_REASON_REQUIRED 422。规格 §6.1 说缺失/过短 -> 422 RULE_REASON_REQUIRED。而原因字段“去首尾空格后 2-500字”，所以应使用 service 内 normalize，而不是 zod min。这样可控制错误码。但是 DTO 可做 `reason: z.string().optional()`？然后 body 缺失也进入 service。但缺失时 service 需判 undefined 返回 422。§4.1错误表说明 `VALIDATION_FAILED` 400 触发 body 不是对象，而不是 reason 缺失。因请求体缺失 reason，规格错误表 `RULE_REASON_REQUIRED` 422。所以 DTO 不能强要求 reason。我们可以让 schema 是 `z.object({ reason: z.string().trim().optional() }).optional()` 类似 complete/reopen。这样 body 缺失不会 validation fail，service 处理。 ProjectStatusReasonSchema 应定义：
```
export const ProjectStatusReasonSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type ProjectStatusReasonBody = z.infer<typeof ProjectStatusReasonSchema>;
```
或者要求属性但允许省略? `reason: z.string().trim().max(500).optional()` 则 body可为空？不要求。那么 service 检查 undefined -> RULE_REASON_REQUIRED。`reason: '  '` trim为 '' 长度0； service 检查长度<2 -> 422。但 zod pipe 不校验 min。 这样正确。另外 body 缺失 `POST` 无 body? controller `@Body(new ZodValidationPipe(ProjectStatusReasonSchema)) body` 如果无 body，Nest 会收到 undefined？现有 complete 用 `.optional()` 整个 schema；我们也可以这样。但合同请求体 required? spec 说请求体有 reason 字段。可以 `ProjectStatusReasonSchema = z.object({ reason: ... }).optional()`? 类似 complete。如果 body 缺失返回 undefined，service 处理。但 complete 返回 default? 看 service `normalizeCompleteReason(reason?: string)` 默认若 undefined -> '项目完成'，而 spec 原因可选。这里 StatusReason 要求必填。所以 DTO schema 必须允许无 body 但 service 会 422。最好让 schema 本身不 optional，若 body 缺失则 Nest 可能把 body 当 {}?? 需要确认。一般 @Body with pipe + schema，如果没有 body，body 是 undefined，zod object parse undefined -> error 400。但 spec 希望 reason 缺失时 422。所以我们参考 complete 处理：使用 `.optional()` 于 schema 整体，body 缺失时 body undefined，service 检查。所以定义：
```
export const ProjectStatusReasonSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();
export type ProjectStatusReasonBody = z.infer<typeof ProjectStatusReasonSchema>;
```
这样 body 缺失或 {}。但 spec 请求体 schema 要求 `reason` 必填，契约可以写 required reason。DTO 稍宽松但 service 会给422。这种在现有 complete 也类似契约 required 但 DTO optional。OK。

然而我们 controller 使用 `body: ProjectStatusReasonBody`，如果 body undefined，service 调用 body?.reason。TS 需要处理 undefined。类型 `ProjectStatusReasonBody` 是 `{ reason?: string } | undefined`。在 controller 调用 `this.projectsService.pause(request.user, id, body?.reason)`，body 可能 undefined。OK。

service private normalizeStatusReason(reason?: string): string：
```
if (reason === undefined) throw AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
const trimmed = reason.trim();
if (trimmed.length <2 || trimmed.length >500) throw AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
return trimmed;
```
注意 DTO already max but ok. Use same messages. 如果我们 trim 后再检查。 `reason.trim()` 等于 DTO trim。好。

Pause service:
```
async pause(actor, projectId, reason?: string) {
  const access = await this.getAccess(actor.id, projectId);
  if (!access.visible) throw new AppError('NOT_FOUND','项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN','没有执行该操作的权限');
  const normalizedReason = this.normalizeStatusReason(reason);
  await this.db.tx(async q => {
    const current = await this.repository.findProjectForWrite(q,projectId);
    if (!current) throw new AppError('NOT_FOUND','项目不存在');
    if (current.status !== 'active') throw new AppError('RULE_TASK_STATE_INVALID','只有进行中的项目可以暂停');
    const now=this.clock.now();
    await this.repository.updateProjectStatusAndPausedAt(q,projectId,'paused',now,now);
    await this.repository.insertStatusLog(q,{projectId,fromStatus:'active',toStatus:'paused',reason:normalizedReason,actorId:actor.id,now});
    await this.auditService.write({...},q);
  });
  return this.get(actor,projectId);
}
```
注意 insertStatusLog 的 fromStatus/toStatus 需扩展。需要在 repository 扩展类型。我们改 repository 的接口如下。

Resume:
```
async resume(actor, projectId, reason?: string) {
  access...
  const normalizedReason = this.normalizeStatusReason(reason);
  return this.db.tx(async q => {
    const current = await this.repository.findProjectForWrite(q,projectId);
    if (!current) throw NOT_FOUND;
    if (current.status !== 'paused') throw RULE...'只有已暂停的项目可以恢复';
    const now = this.clock.now();
    const pausedDate = this.beijingDate(current.paused_at);
    const nowDate = this.beijingDate(now);
    // query calendar days before computing? 
    const candidates = await this.repository.listResumeCandidateTasks(q, projectId);
    // get max due? compute shift with calendar map maybe need query.
    const calRows = await this.repository.listCalendarDays(q, pausedDate, this.maxDueCandidate? );
    const calendarMap = new Map...
    const isWorkdayFn = (dateStr)=> { const row=calendarMap.get(dateStr); if (row) return row.kind === 'work' || row.kind === 'adjust_work'; return isWorkday(dateStr); }; 
    const shift = countWorkdays(pausedDate, nowDate, isWorkdayFn);
    ...
  });
}
```
问题：查询 calendar 范围需要在知道候选任务 due。可以先查询候选任务，再确定 maxDate，再查日历。但当前有 nowDate/pausedDate。我们可以：
- 计算 shift 之前需要日历 map；但日历 map 范围包括 pausedDate..nowDate plus future candidates。先查候选任务拿到日期范围，然后查日历。
- 用默认工作日? 我们可以先在事务内查询候选任务，然后确定日历范围为从 pausedDate 到 `maxCandidateEndDate + shiftDefault + buffer`。但 shift 未知，依赖日历。为了简单，我们可以先查候选任务，然后确定 `calendarStart = pausedDate`，`calendarEnd = this.addCalendarBuffer(endDate, 60)` maybe。或者先默认 `countWorkdays(pausedDate, nowDate, isWorkday)` 计算 shift，然后任务顺延时使用同一日历 map。但 countWorkdays 需要日历，所以先需要 map。 不能先算。 
可先查询日历范围从现在/暂停到候选任务最大日期 + 100 天。我们可设置：
```
const maxDue = candidates.reduce((max,t)=> t.due_date > max ? t.due_date : max, pausedDate);
const calendarEnd = maxDue? addDays?) 
```
用简单的 `maxDue` 加上 100 天日历日。这种范围对任务顺延够用，因为 addWorkdays 最多 shift 个工作日，shift 不会超过 100 个自然日（除非项目暂停多年）。若多年 shift 可能很大，addWorkdays 可能超过 maxDue+100，导致 map缺失。但实际可以。需要 robust？我们可以使用动态方法：先查询日历从 min(pausedDate, earliest start) 到 `max(pausedDate, nowDate, max due) + 366`。这样足够。或者不用范围上限，干脆查询 `calendar_day` 中 date >= pausedDate OR date between minStart and maxDuePlusYear。 SQL `WHERE day >= LEAST($1,$2...) AND day <= $3`。不能无限增加。我们可以添加 buffer 一年。虽不完美但安全。由于测试不涉及 resume 调休，不会考验。合同未要求极端。
为了更干净，可以 `select day,kind from calendar_day where day >= $1 and day <= $2::date`，$2 = maxDatePlusOneYear? 现在用 `addDays(maxDue, 366)`？这里可以自定义 `addDays`/`addCalendarDays`，不依赖注入。但项目工作日内 addWorkdays 有默认，我们可以自己加 365 个自然日。用 `new Date(maxDue + 'T00:00:00+08:00')` + 365 days。可以写 helper `addDays(dateStr, days)`。这样 map 够。

另一种方案：干脆只查询所有日历记录（表应该不大），`SELECT day,kind FROM calendar_day`。日历表按年生成，可能不多。最安全且简单！然后构建 Map。任务规格没有禁止。这个项目日历日可能只有几年份，表不会太大。这样可以不纠结范围。我们就让 repository `listAllCalendarDays(q)`? 但项目工作天数可能每年都要生成，最多几年。现有 CalendarRepository countByYear等。可以 `SELECT day, kind FROM calendar_day`。这最简单且准确。可是万一表很大？日历表很小。我提议 repository 方法 `listCalendarDays(q)` 不带参数，返回全表。这符合数据范围? calendar_day 是公共日历，无权限限制。可以。但任务为项目暂停恢复，读全表可能影响性能，但日历行数365*几年不会大，可接受。但这增加不必要的扫描？不大。我们就让 `listCalendarDays(q): Promise<CalendarDayRow[]>`，service 构建 map。这样最简单。但repository的SQL常量为 `SELECT day, kind FROM calendar_day ORDER BY day`. 参数无。

我们也可以只查 `calendar_day` 全量。但这查询如果在事务内会锁?普通SELECT无锁。OK.

Resume 算法：
```
const calendarRows = await this.repository.listCalendarDays(q);
const calendarMap = new Map(calendarRows.map(r => [r.day, r.kind]));
const isWorkdayWithCalendar = (dateStr) => { const row = calendarMap.get(dateStr); if (row) return row.kind === 'work' || row.kind === 'adjust_work'; return isWorkday(dateStr); };
const shift = countWorkdays(pausedDate, nowDate, isWorkdayWithCalendar);
await this.repository.updateProjectStatusAndPausedAt(q, projectId, 'active', null, now);
await insertStatusLog(... from paused to active ...)
...
const shiftedIds:number[] = [];
const needsManual:number[] = [];
if (shift >0) {
  const candidates = await this.repository.listResumeCandidateTasks(q, projectId);
  for (const task of candidates) {
    if (task.is_cross_month) { needsManual.push(task.id); continue; }
    const newStart = addWorkdays(task.start_date, shift, isWorkdayWithCalendar);
    const newDue = addWorkdays(task.due_date, shift, isWorkdayWithCalendar);
    const origMonth = task.due_date.slice(0,7);
    const sameMonth = newStart.slice(0,7)===origMonth && newDue.slice(0,7)===origMonth;
    if (sameMonth) {
      await this.repository.updateTaskDates(q, task.id, newStart, newDue, now);
      await this.repository.insertTaskChangeLog(q, { taskId: task.id, actorId: actor.id, before: { startDate: task.start_date, dueDate: task.due_date }, after: { startDate: newStart, dueDate: newDue }, reason: `项目恢复，按暂停 ${shift} 个工作日顺延`, now});
      shiftedIds.push(task.id);
    } else {
      needsManual.push(task.id);
    }
  }
}
await audit...
return { project: await this.get(actor, projectId), shifted_task_ids: shiftedIds, needs_manual_adjust: needsManual, shift_workdays: shift };
```
注意 if `shift === 0`，跳过任务处理，也返回空数组。 But spec says if shift=0, do not shift any, needs manual empty. We only query candidates if shift>0. Good.

一个微妙：顺延后同月判断：规范要求 newStart 和 newDue 都与原 due_date 同月。我们使用原 due_date 的 month，与 newStart、newDue 都相同。OK.
假设原 start_date 可能不同月? 任务 is_cross_month false 表示同一个周期内，但 start和 due 可能同一月。按口径 fine.

备注：`pausedDate` 和 `nowDate` 是 Beijing date strings。 `current.paused_at` Date|null。转换用 helper:
```
private shanghaiDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit' }).format(date);
}
```
Intl.DateTimeFormat 'en-CA' 可能输出 YYYY-MM-DD. 但要确保。我们可以用 project-workdays 的 formatDate with timezone? project-workdays 实现 `formatDate(d: Date): string` uses `getFullYear/getMonth/getDate` in local timezone? 但服务器时区可能 UTC。我们需要北京日期。spec 说用 Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Shanghai'}) 或等价。我们可以在 service 中写 helper：
```
private beijingDate(value: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const year = parts.find(p=>p.type==='year')!.value;
  const month = parts.find(p=>p.type==='month')!.value;
  const day = parts.find(p=>p.type==='day')!.value;
  return `${year}-${month}-${day}`;
}
```
或者 simpler:
```
return new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit' }).format(value);
```
This returns '2025-01-06'. Use.

Cancel:
```
async cancel(actor, projectId, reason?: string) {
  access...
  const normalizedReason = this.normalizeStatusReason(reason);
  await this.db.tx(async q=>{
    const current = await this.repository.findProjectForWrite(q, projectId);
    if (!current) NOT_FOUND;
    if (current.status !== 'active' && current.status !== 'paused') throw RULE_TASK_STATE_INVALID '项目已结束';
    // list cancellable
    const tasks = await this.repository.listCancellableTasks(q, projectId);
    const now=this.clock.now();
    await this.repository.updateProjectStatus(q, projectId, 'cancelled', now); 
    await insertStatusLog(q,{projectId,fromStatus:current.status,toStatus:'cancelled',reason:normalizedReason,actorId:actor.id,now});
    const cancelledIds:number[] = [];
    for (const task of tasks) {
      await this.repository.updateTaskStatusCancelled(q, task.id, now);
      await this.repository.insertTaskChangeLog(q, { taskId: task.id, actorId: actor.id, before:{status:task.status}, after:{status:'cancelled'}, reason:`项目取消：${normalizedReason}`, now});
      cancelledIds.push(task.id);
    }
    await this.auditService.write({... before:{status:current.status}, after:{status:'cancelled'}, reason:normalizedReason}, q);
    return { project: await this.get(actor, projectId), cancelled_task_ids: cancelledIds };
  });
  // But get outside tx? get uses db (pool) separate, after commit. OK, but inside tx uses same q? get uses db direct and can be called after commit only if we exit. We can call get after tx. So:
}
```
事务内返回需要 `project` 详情 after commit. 我们可以在 service method 里:
```
let cancelledIds:number[] = [];
await this.db.tx(async q=>{... cancelledIds=...});
return { project: await this.get(actor, projectId), cancelled_task_ids: cancelledIds };
```
同样 resume 返回 project after commit. 但 get 调用会再次查详情。可以。不过 get 在 service 内部，会在事务外。对于 pause 直接 return this.get after tx. 
Pattern:
```
async pause(...) {
  ... await this.db.tx(...)
  return this.get(actor, projectId);
}
async resume(...) {
  let shifted:number[]=[];
  let needsManual:number[]=[];
  let shift=0;
  await this.db.tx(async q=>{... shifted=...; ... shift=...;});
  return { project: await this.get(actor, projectId), shifted_task_ids: shifted, needs_manual_adjust: needsManual, shift_workdays: shift };
}
```
注意事务内更新后调用 get（使用 this.db,不在事务内）没问题。但 get 内部 `resolveProjectAccess` uses permissions，不依赖 tx。

需要扩展 repository `updateProjectStatus` 类型。原方法签名 status union active | completed. 我们将它改为 `status: 'active' | 'paused' | 'completed' | 'cancelled'`。同样 insertStatusLog fromStatus/toStatus 扩展。这样已有调用无影响，但 TypeScript 类型更宽。好。

Repository 新增 SQL constants:
- LIST_RESUME_CANDIDATE_TASKS_SQL = SELECT id, start_date, due_date, is_cross_month, status FROM task WHERE project_id=$1 AND status IN ('draft','todo','active','blocked') ORDER BY id;
- UPDATE_TASK_DATES_SQL = UPDATE task SET start_date=$2, due_date=$3, updated_at=$4 WHERE id=$1;
- INSERT_TASK_CHANGE_LOG_SQL = INSERT INTO task_change_log (task_id, changed_by, type, before, after, reason, created_at) VALUES ($1,$2,'system_adjust',$3::jsonb,$4::jsonb,$5,$6)
- LIST_CANCELLABLE_TASKS_SQL = SELECT id, status FROM task WHERE project_id=$1 AND status NOT IN ('accepted','closed','cancelled') ORDER BY id;
- UPDATE_TASK_STATUS_CANCELLED_SQL = UPDATE task SET status='cancelled', updated_at=$2 WHERE id=$1;
- UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL = UPDATE project SET status=$2, paused_at=$3, updated_at=$4 WHERE id=$1 AND deleted_at IS NULL;
- LIST_CALENDAR_DAYS_SQL = SELECT day, kind FROM calendar_day ORDER BY day (or no order, map). 
需确认 calendar_day 表有 `day` 和 `kind`。规格说列名 day,kind。好。

类型接口：
- ResumeCandidateTaskRow {id:number; start_date:string; due_date:string; is_cross_month:boolean; status:string}
- CancellableTaskRow {id:number; status:string}
- CalendarDayRow {day:string; kind:string}
- ProjectForWriteRow add paused_at: Date | null
- ProjectStatus maybe type union.

还要注意 SQL 参数类型。`insertTaskChangeLog` 中 before/after 用 JSON.stringify。参数 $1 taskId bigint, $2 actorId bigint, $3::jsonb text, $4::jsonb text, $5 reason text, $6 now timestamptz。没有重复类型问题。 updateProjectStatusAndPausedAt 中 paused_at 可用 Date|null 参数；pg parameter null fine。
`updateProjectStatus` 原 SQL 未变更。`updateProjectStatusAndPausedAt` 新增。

现在 test file。需要遵循现有 helpers 签名：createTestApp({ databaseUrl }) 不支持 clock。因此测试用例 11/12 不固定 now，采用 SQL 把 paused_at 设为“测试运行时北京日期往前推3个工作日”，并动态构造任务日期。还要避免月份边界。 We can implement.

让我们设计测试。

测试文件 `describe('projects status b')` 需要 beforeAll 建库。根据现有 projects-read patterns。我们可 copy some setup, create roles, users, period, projects, tasks. 注意不能 import helpers 之外。

结构：
- import from project-workdays for pure tests
- import createTestApp, createTestDatabase.
- DB setup beforeAll.

角色用户：boss, manager, group_leader, engineer eA, eB, eD, sales. 与 read 相似，可以用较小。团队组织可能不需要 group scope 因为 service getAccess 只用 permission + membership；但 manager/group leader maybe? 我们只需要测试 can_manage 与 visible。对 eD 非成员无权限。 可简化：只创建 boss, eA, eB, eD, sales? 规格用例有 14 个：pause 422/200/403, resume 200, cancel 200/422. 需要 P1 active PM eA, member eB; P2 paused PM eA; P3 cancelled PM eA. 需要任务。需要 sales 无 project 权限? 没用，因为控制器级 @RequirePerm 会 403，但我们主要测试 service can_manage。 但 DoD 权限矩阵卖点? 第 5 权限矩阵要求覆盖权限路径。测试用例列表中没 include sales 403? 列表有 eB 403 检查，没 sales。可以不用 sales。 But DoD says permissions? Not critical. We can create roles for eA/eB/eD/boss maybe. manager not needed? For can_manage global edit? 用例 not include. 但规格提到 manager. Not mandatory test for manager. Could include but not necessary. 但 D1 standard maybe. We can create only necessary.

测试需要 createTestDatabase 确保 databaseUrl。任务第7节 says roles same as 02A. We can mimic read setup with org_units etc. But we can simplify to reduce complexity. However `project-access` resolve visibility may depend on scope; for eB member can see project; for eD with self scope not in scope can not see. 我们只需 engineer role self; eB member project_member. eD not member. So okay. No org_unit needed for self scope. In `getAccess`, maxDataScope(context.scopes) self; for group/team not used. So no org unit needed. Good.

Permission service needs permission rows: '*' and 'project.view' etc. We insert.

Seed roles: boss all + *; engineer self + project.view. Maybe eA/eB/eD all engineer. No manager. We can also add a sales role with no project permission but not used. But permission matrix says sales no project permission -> guard 403. Not in test list. We can include sales? Not necessary.

Need insert each user: username, display_name, password_hash, status, primary_role_id, token_version. `insertUser` copy.

Need period row for tasks. Insert `period (month,status)` maybe.

Projects:
- P1 active pm eA, member eB. For pause tests and cancel tests. But same P1 used pause then maybe changed status causing conflict with cancel test. 测试用例 8 pauses P1 => P1 becomes paused. Then test 13 cancel active P1 would fail because status not active. Use different projects or separate describe and order? The test list: 
  - 8 pause 成功 status 变 paused (P1)
  - 9 非 active pause 返回422 (P2 paused)
  - 10 eB pause 403 (P1 active). But if test 8 runs first, P1 already paused; test 10 expects eB pause on P1 active, will get RULE_TASK_STATE_INVALID 422 instead of 403? Wait order tests likely sequential and test 8 modifies P1. In test list, P1 active initially. But test 8 changes P1 to paused. Test 10 later uses P1 expecting 403; if P1 paused, access getAccess okay, then service check status before? Our service does getAccess first then status? In pause, after access checks, we run tx findProjectForWrite then status. For eB, access visible=true (member), can_manage=false -> throws 403 before status. So even if P1 paused, eB still gets 403. Good. Fine. For test 13 cancel active uses P1 but after test 8 P1 is paused, not active. That would fail. Spec says 用例 13 用 P1 (active). But test 8 pauses P1 earlier. That's a conflict! 第10修正 claims use different projects for cases that modify status? 第7 notes 用例 13 用 P1（active），用例 14 用 P3（cancelled），避免相互影响，但 case 8 also used P1 and modifies. 任务列表 may run any order? Vitest tests within describe run in declaration order, but shouldn't rely. D2 says all cases pass. Need avoid cross-test mutating shared fixture. Better create separate projects:
- P_pause: active, PM eA, member eB for pause success (case 8)
- P_pause_denied: maybe P1 active used for eB 403 and cancel? Use two different.
- P_active_for_cancel: active for cancel test 13.
- P_paused_for_resume: P2 paused for resume case 11/12.
- P_paused_non_active: P2? Case 9 pause on paused returns 422. Use P2 after resume? But resume may change status. Better separate P_paused_for_pause_422.
- P_cancelled: P3 for case 14.

我们可创建:
- P1: active, pm eA, member eB, used case 7(no reason 422 on pause no body? Actually reason invalid triggers 422 before status; not mutate) , case 8 pause success (mutates to paused), case 10 eB 403 (still can). fine.
- For cancel active case 13 need separate P4 active.
- P2: paused for resume cases, might be mutated to active after case 11/12 (both use tasks and reason). Both case 11 and 12 use same project P2. If case 11 runs first and resumes all candidates, then case 12 using same P2 now active -> resume fails RULE_TASK_STATE_INVALID. So need separate projects for cases 11 and 12, or one resume case that checks both tasks and both shifted/manual. 第7 用例 11/12 names two different tasks, but same P2. It says 用例 11 和 12 用不同的任务（T1、T2），避免用例顺序相互影响. That suggests both cases use same project with distinct tasks, but if first resume shifts tasks, second project becomes active and can't resume. However if tasks T1,T2 in same project and first resume will process both T1 and T2: T1 maybe shift, T2 maybe manual depending. Then returned response includes both shifted_task_ids and needs_manual_adjust. Then case 12 later would see active state. Better combine into one test: `resume 同月任务顺延、跨月任务进 manual`. But requirement says 14 cases; Must have two separate it names. Could use two separate projects:
- P_resume_shift: paused with task T1 same-month for case 11.
- P_resume_manual: paused with task T2 cross-month for case 12.
This avoids order.

Then case 9 pause on non-active can use P_resume_shift? If it resumes then status changes. Use separate P5 paused no tasks? But easier use P_resume_manual before resume? Could still. But order issue. Use separate P_paused_for_pause_422.

So create:
- P_active_a: active, pm=eA, member eB (for pause success and eB 403). We may pause in case 8, but eB 403 still okay. For case 7 no reason invalid also okay. We don't need P1 active after pause.
- P_active_b: active, pm=eA (for cancel active case 13). No tasks? Need tasks T3 active and T4 accepted.
- P_paused_shift: paused, pm=eA, with task T1 same month (for case 11). paused_at set relative.
- P_paused_manual: paused, pm=eA, with task T2 near month end (for case 12). paused_at set relative.
- P_paused_422: paused, pm=eA (for case 9 pause non-active 422). No tasks.
- P_cancelled: cancelled, pm=eA (for case 14 cancel 422).

Need project codes unique. Insert code accordingly.

Need tasks for resume/cancel:
- T1 in P_paused_shift: start_date and due_date same month with padded after shift. Dynamic based on current Beijing date. The shift will be 3 working days. We need to choose dates such that after addWorkdays(start,3) and addWorkdays(due,3) remain in same month as original due. Since current date variable. We can compute dynamically in beforeAll.

First, how to set paused_at relative to now. We cannot control Clock. We can set paused_at to the Beijing date 3 working days before "today". The service resolves now via Clock.now() (actual current time). To make shift = 3, we need paused_at Beijing date = `subtractWorkdays(todayBeijing, 3)?` Spec says shift = countWorkdays(pausedDate(含), nowDate(不含)). If paused_at Beijing date equals today? shift 0. We want shift 3 by setting paused_at date to 3 working days before today? Then countWorkdays(paused, today) counts paused, next two days? Let's compute. If today=Thu, want shift=3, set paused=Monday; countWorkdays(Mon, Thu) = Mon,Tue,Wed =3. Yes subtract 3 working days from today but count excluding today. `subtractWorkdays(today, 3)` if today Thu returns Mon? Let's define: from date往前数 n个工作日. If today Thu and n=3 -> 往前第3个工作日: Wed(1), Tue(2), Mon(3) => Mon. Then countWorkdays(Mon, Thu) = Mon,Tue,Wed =3. Correct.
If today Tue, subtract 3 returns previous Thu? Let's check: previous workday(1) Mon, (2) Fri, (3) Thu. Then countWorkdays(Thu,Tue) = Thu,Fri,Mon =3. fine.

Spec says若 Clock 不可控，用 SQL 相对 today往前推3个工作日。 We'll implement dynamically in beforeAll:
- compute todayBeijing = format Beijing current date using new Date() (test code can use new Date(), rules tests okay? Test code is not business code? Yes) or use Intl. We'll compute `todayBeijing = shanghaiDate(new Date())`.
- compute pausedDate = subtractWorkdays(todayBeijing, 3) using project-workdays functions? That function returns Date from date string? We can implement in test or import `addWorkdays` maybe not subtract. We have `addWorkdays` and `countWorkdays` in project-workdays. We need subtract workdays. Could implement test helper `subtractWorkdays(dateStr, n)`: loop backward. Or find date by iterate. Or simply use `addWorkdays` plus brute? We can write local. But tasks must be relative.

For shift=3, set paused_date = string of subtractWorkdays(todayBeijing, 3). Then SQL insert project beforeAll with `paused_at = pausedDate + 'T00:00:00+08:00'`. We can compute.

Need tasks T1 same month after shift. Choose start_date and due_date maybe around current month but ensure after shift same month. Since shift = 3 workdays. We can choose dates that are not near month end. For shift project:
- original start_date = today？ But task start/due should be in period_month (we insert period '2025-01'? That would conflict). We can create period for current month? Tasks period_id must exist. We can insert period with month maybe current month 'YYYY-MM' or any because project not bound by period. We can insert a period row with any month and tasks with dates in that month. If we choose dates in 2025-01 but today is 2026-12, paused_date relative to today would be in current month, while tasks in 2025-01; shift=3, addWorkdays will shift 2025-01 dates but calendar map default weekdays. Fine. But pause project paused_at using current date, tasks due_date 2025-01, shift calculation uses current pause and now (2026). That has shift large if using today 2026? We set paused_at = today -3 workdays, now current date, shift=3 (because only 3 workdays difference). Then addWorkdays on 2025-01 due +3 -> still in Jan 2025. This works independent of today. That's fine. We don't need task dates tied to actual current month; only need same month as each other and not near their own end for shift. Choose 2025-01-06/01-20. But shift=3, new due 2025-01-23 same month, good. So we can use fixed 2025-01-06 and 2025-01-20. period month can be 2025-01. Good. Paused_at is actual now-3 workdays (2026-12 maybe), shift=3 workdays. Great! No need dynamic task dates. Similarly manual task: pick due_date near month end, e.g., start 2025-01-28, due 2025-01-31, shift=3 -> newDue 2025-02-05 different month, go manual. Paused_at same relative. Shift still 3 workdays because now-paused equals 3 workdays. Works.

So we can set paused_at dynamic but tasks fixed 2025-01. Great.

Need calculate paused_at Beijing date in beforeAll. Use local function in test:
```
function beijingDate(d: Date): string { return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit'}).format(d); }
function subtractWorkdays(dateStr: string, n: number): string { 
  let date = parseShanghai(dateStr);
  while (n>0) { date.setUTCDate(date.getUTCDate()-1); const str=formatShanghai(date); if (isWorkday(str)) { n--; } }
  return formatShanghai(date);
}
```
But need parse Shanghai date robust. Could use `addWorkdays` not subtract. Use local date manipulation with Date.UTC, careful. We'll write:
```
function parseDate(dateStr:string): Date { return new Date(`${dateStr}T00:00:00+08:00`); }
function formatDate(d:Date): string { 
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth()+1).padStart(2,'0');
  const day = String(d.getUTCDate()).padStart(2,'0');
  return `${year}-${month}-${day}`;
}
```
But Date with +08:00 uses UTC methods? `new Date('2025-01-06T00:00:00+08:00')` creates UTC time previous day 16:00. getUTCDate is UTC day but not Asia day. Need use an offset representation. For adding/subtracting calendar days and formatting Shanghai date, better use a pure string/date with "no timezone shift by treating UTC as Shanghai date". We can use:
```
function dateToShanghaiDay(date: Date): string { return formatDate(date); }
```
If we create Date.UTC(year,month-1,date) with components parsed from dateStr, then getUTC works. For today Beijing, use Intl DateTimeFormat to get components then Date.UTC. For task fixed dates, parse into Date.UTC. Then subtract n days by Date.UTC manipulation and formatDate from UTC. Use isWorkday on formatted string. Good.

Test helper:
```
function parseDateToUtc(dateStr: string): Date {
  const [y,m,d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m-1, d));
}
function formatUtcDate(date: Date): string {
  const y=date.getUTCFullYear(); ...
}
function subtractWorkdays(dateStr: string, n: number): string {
  let date = parseDateToUtc(dateStr);
  while (n > 0) {
    date = new Date(date.getTime() - 24*60*60*1000);
    if (isWorkday(formatUtcDate(date))) n--;
  }
  return formatUtcDate(date);
}
```
For today:
```
const todayBeijingParts = new Intl.DateTimeFormat('en-CA',{...}).formatToParts(new Date());
const todayStr = ...;
```
Then password.

Now build beforeAll:
- Insert permission rows: '*', 'project.view'.
- Create roles: boss, engineer. Maybe sales no permission not needed.
- Insert period 2025-01? But paused_at uses current date. Task dates 2025-01. period month can be 2025-01.
- Insert users eA, eB, eD. Also boss maybe not used. We might not need boss id, but maybe we can skip. But permission matrix not tested. For can_manage? PM eA. eB member.
- Need eD non member maybe not used in test? It appears in permission matrix but test list doesn't have eD 404. Actually list says 404? No. So skip. We only use eA/eB. But for can_manage correctness, maybe boss not needed. We'll create eA/eB/eD? not necessary. But user roles required. We'll create eA, eB.
- Project P_active_a active pm eA with member eB.
- P_active_b active pm eA for cancel.
- P_paused_shift paused pm eA with paused_at = pausedDateStr + 'T00:00:00+08:00'.
- P_paused_manual paused pm eA same paused_at.
- P_paused_for_422 paused pm eA.
- P_cancelled cancelled pm eA.
- Insert member for P_active_a eB.

- Tasks:
  - For P_paused_shift: T1 start 2025-01-06, due 2025-01-20, is_cross_month false, status 'active', owner eA, project_id, period_id.
  - For P_paused_manual: T2 start 2025-01-28, due 2025-01-31, is_cross_month false, status 'active'.
  - For P_active_b cancel: T3 active, T4 accepted. Both maybe start/due any.
- Need task_cancel tests: T3 active, T4 accepted.

Testing notes: `task` insert requires fields as existing insertTask function. We'll copy or write helper. We may need `task_no`, `work_type_code`, `work_type_snapshot`, `dod_snapshot`, `created_by`, `period_id`. We'll create.

Now, because createTestApp doesn't support clock, service Clock uses actual clock.now each request. But we set paused_at relative to today in beforeAll. There may be edge: if test runs close to midnight, the now may be next day resulting shift different. But by making paused_at = today -3 at setup time, shift around 3 but if test executes after midnight, now may be tomorrow, then shift could be 4. To reduce risk, compute paused_at based on `Date.now()` during beforeAll; tests run soon. But could still cross midnight. The spec accepted this approach. We'll accept. Maybe use current time, not date, and set paused_at to now minus 3 workdays at exact time? If set paused_at to `now - 3 workdays` as timestamp, shift countWorkdays uses Beijing dates. If tests run within minutes, same date. Good. We can compute `pausedAt = new Date(now.getTime() - 3*24*3600*1000)` but that may skip weekends weird. Better compute pausedDateStr from today Beijing -3 workdays, and set paused_at to that date at noon Beijing `pausedDateStr + 'T12:00:00+08:00'`. Then if now current date same day, shift=3. Good. We could set same date at 12:00, now may be earlier or later within same day. countWorkdays(paused,now) not affected by time, only dates. So fine.

Now test pure functions. We import `isWorkday`, `countWorkdays`, `addWorkdays` from `../src/modules/projects/project-workdays` path? Test file is in apps/api/test. Import path `../src/modules/projects/project-workdays`. Good.

Need implement project-workdays.ts exact required. We'll decide.

Implementation of project-workdays:
```
export type IsWorkday = (dateStr: string) => boolean;

const WEEKEND_DAYS = new Set([0,6]);

function parseDateUtc(dateStr: string): Date {
  const [year,month,day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDate(d: Date): string {
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth()+1).padStart(2,'0');
  const day = String(d.getUTCDate()).padStart(2,'0');
  return `${year}-${month}-${day}`;
}

export function isWorkday(dateStr: string): boolean {
  const date = parseDateUtc(dateStr);
  const day = date.getUTCDay();
  return day !== 0 && day !== 6;
}

export function countWorkdays(fromInclusive: string, toExclusive: string, isWorkdayFn: IsWorkday = isWorkday): number {
  let count = 0;
  let cursor = parseDateUtc(fromInclusive);
  const end = parseDateUtc(toExclusive);
  while (cursor < end) {
    const str = formatDate(cursor);
    if (isWorkdayFn(str)) count += 1;
    cursor = new Date(cursor.getTime() + 24*60*60*1000);
  }
  return count;
}

export function addWorkdays(dateStr: string, n: number, isWorkdayFn: IsWorkday = isWorkday): string {
  if (n < 0) throw new Error('n must be >= 0'); // but spec says n>=0. Could avoid throw? Not specified for invalid. Fine.
  if (n === 0) return dateStr;
  let cursor = parseDateUtc(dateStr);
  let added = 0;
  while (added < n) {
    cursor = new Date(cursor.getTime() + 24*60*60*1000);
    if (isWorkdayFn(formatDate(cursor))) added += 1;
  }
  return formatDate(cursor);
}
```
Note that using parse date as UTC and adding ms may cross DST? UTC no DST. fine.

`countWorkdays` fromInclusive > toExclusive? Should return 0? While cursor<end false. fine.

Now service helper beijingDate:
```
private beijingDate(value: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(value);
}
```
Need ensure output format. With `en-CA`, typical format "2025-01-06". Good.

Now repository changes. Need import types. Let's craft actual file content. Ensure no `any`. We'll add methods.

Potential issue: `INSERT_TASK_CHANGE_LOG_SQL` uses `type` literal 'system_adjust'. Fine.

Potential issue: `updateProjectStatusAndPausedAt` uses `paused_at=$3` with Date | null. Parameter passed now/null.

Potential issue: `findProjectForWrite` SQL currently select no paused_at. Add `paused_at` to SELECT and interface. Must ensure existing service `update` etc ignores new field. OK.

Potential issue: `insertStatusLog` currently typed from/to 'active'|'completed'. We change to ProjectStatusStage type maybe. Could define `export type ProjectStatus = 'active'|'paused'|'completed'|'cancelled'` in repository. Use in methods. But controller/service type maybe. If we define interface and export, use. Simpler: change union inline. But avoid duplicating. In repository, define:
```
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';
```
Then use in ProjectForWriteRow.status and updateProjectStatus signature and insertStatusLog. Good.
Need also update existing SQL constants UPDATE_PROJECT_STATUS_SQL etc no changes.

Now controller import new dto type. Ensure @Post routes. We add before maybe existing complete/reopen? Static routes after dynamic? They are all dynamic with :id and specific suffixes. For Fastify, route matching order? It should route exact. Existing has @Post(':id/complete') and @Post(':id/reopen'); we add similarly. No conflicting.

Now docs yaml: append three paths. Need avoid `$ref` to paths, use inline path parameters. Also cannot use YAML alias to `#/paths`? Current file uses `*project_detail_schema` anchor. We can reuse `*project_detail_schema`? The instruction says avoid `$ref` to `#/paths/...`, not YAML aliases. Anchors are fine. But for new endpoints, can we reference `*project_detail_schema` in response? That alias is defined within same file; should be OK. But openapi-merge may handle. However instruction says "契约硬性要求：docs/api/paths/projects.yaml 里禁止用 $ref 指向 '#/paths/...'... 需要复用的结构直接内联写出，路径参数在每个 operation 内联写 parameters。只允许 $ref 到 '#/components/...'." YAML anchors are not `$ref`, so OK. But to be safe, we can inline detail structure or use anchor from existing file. Existing file defines anchor `&project_detail_schema` in response of `/projects/{id}`. We can refer `*project_detail_schema` in new responses. That is allowed within same file. But if we change? It's fine. However when merging, anchors may be lost? Usually openapi merge? But we only write path file; generated openapi maybe. Anchor is within file. Should be good. But could generate issues? The previous file already uses anchor. New paths can use same. Simpler: for new endpoints, specify `schema: *project_detail_schema` for project object or inline minimal. But resume/cancel return wrapper object with `project`, etc; project field use `*project_detail_schema`. Good.

Need DOC for new paths:
- `/projects/{id}/pause`:
  parameters inline:
  ```
  - name: id
    in: path
    required: true
    schema: { type: integer, format: int64, minimum: 1 }
  ```
  post:
    requestBody required with schema {type object, additionalProperties:false, required:[reason], properties:{reason:{type:string,minLength:2,maxLength:500}}}
    responses 200 detail schema inline or *project_detail_schema; errors.
- resume response:
  type object required [project, shifted_task_ids, needs_manual_adjust, shift_workdays]
  properties:
    project: *project_detail_schema
    shifted_task_ids: array integer
    needs_manual_adjust: array integer
    shift_workdays: integer
- cancel response:
  object required [project, cancelled_task_ids]

Need maybe 400,401,403,404,422. Use `$ref` to components responses. This is allowed.

Now test file. Let's craft robust test file. Need import afterAll beforeAll describe expect it. We need Cookie injection. We'll copy packet.

Important: createTestApp options only `databaseUrl`; no clock. Good.

Test code plan:

```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import { addWorkdays, countWorkdays, isWorkday } from '../src/modules/projects/project-workdays';

interface IdRow { id: number }

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let eAId!: number;
let eBId!: number;

let pActiveId!: number;
let pActiveCancelId!: number;
let pPausedShiftId!: number;
let pPausedManualId!: number;
let pPaused422Id!: number;
let pCancelledId!: number;

let tShiftId!: number;
let tManualId!: number;
let tActiveId!: number;
let tAcceptedId!: number;
let periodId!: number;

const EA = 'proj_status_ea';
const EB = 'proj_status_eb';

function cookie(userId:number, username:string): string { ... }

async function post(userId, username, url, payload) { return fastify.inject({...}) }

function seedRole...
function grant...
function insertUser...

function parseDateUtc...
function formatDate...
function subtractWorkdays(dateStr,n)...
function todayBeijing(): string {...}
```

BeforeAll:
- reset sequence? Not needed per fresh DB.
- create permissions '*','project.view'
- create roles engineer self project.view.
- create users.
- insert period row `('2025-01','active')`.
- compute pausedDate = subtractWorkdays(todayBeijing(), 3)
- Insert projects:
  - pActiveId code 'PRJ-A1' active pm eA
  - pActiveCancelId code 'PRJ-A2' active pm eA
  - pPausedShiftId code 'PRJ-P1' paused, paused_at pausedDate + 'T12:00:00+08:00' pm eA
  - pPausedManualId code 'PRJ-P2' paused, same paused_at pm eA
  - pPaused422Id code 'PRJ-P3' paused, same paused_at pm eA
  - pCancelledId code 'PRJ-C1' cancelled pm eA (status cancelled; no paused_at)
- insert member for pActiveId eB member.
- insert tasks:
  - pPausedShift: tShiftId task no `TSHIFT`, owner eA, fixed_points 10, status active, start_date '2025-01-06', due_date '2025-01-20', is_cross_month false, plan_days 5 maybe? use `plan_days 1.0` or consistent. 
  - pPausedManual: tManualId start '2025-01-28', due '2025-01-31', is_cross_month false, status active.
  - pActiveCancel: tActiveId status active, tAcceptedId status accepted. Dates maybe same 2025-01.
- Need insert tasks require many columns. We'll write helper:
```
let taskSeq=0;
async function insertTask(projectId, ownerId, status, startDate, dueDate, isCrossMonth=false) {
  taskSeq +=1;
  const taskNo=`PRJ-TASK-${String(taskSeq).padStart(3,'0')}`;
  const result=await db.pool.query<IdRow>(
    `INSERT INTO task (...)
     VALUES ($1,$2,$3,$4,'A','WT','{}'::jsonb,$5,'P2',$6,$7,$8,1.0,$9,'[]'::jsonb,$3,$10)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, ownerId, projectId, 10, status, startDate, dueDate, progress, isCrossMonth, periodId]
  );
  return result.rows[0]!.id;
}
```
Need progress 0. fixed_points 10.

Better explicit full:
```
async function insertTask(opts: { projectId; ownerId; status; startDate; dueDate; isCrossMonth?: boolean }) { ... }
```
Task no unique. Use separate.

Now test cases:

Pure tests:
1 `addWorkdays 跨周末顺延` expect `addWorkdays('2025-01-10',3)` = '2025-01-15'
2 `addWorkdays n=0 返回原日期`...
3 `addWorkdays 含 calendar 调休` define map local:
```
const calendarMap = new Map<string,string>([
 ['2025-01-11','adjust_work'],
 ['2025-01-13','rest'],
]);
function isWorkdayWithCalendar(dateStr) { const k=calendarMap.get(dateStr); if(k) return k==='work'||k==='adjust_work'; return isWorkday(dateStr); }
expect(addWorkdays('2025-01-10',3,isWorkdayWithCalendar)).toBe('2025-01-15')
```
Wait spec revision says expected '2025-01-15' not '2025-01-14'. But our logic with calendar: Starting Fri 01-10.
- n=3.
Loop:
cursor 01-10 initial; while added<3:
  +1 -> 01-11; calendar row adjust_work -> workday added=1
  +1 -> 01-12 Sunday default rest, no
  +1 -> 01-13 calendar rest, no
  +1 -> 01-14 Tuesday workday added=2
  +1 -> 01-15 Wednesday workday added=3
Return 01-15. Good.

CountWorkdays tests:
4 countWorkdays('2025-01-10','2025-01-14') should 2 (01-10 Fri, 01-13 Mon; 01-11/12 weekend)
5 0
6 countWorkdays('2025-01-10','2025-01-14', isWorkdayWithCalendar) -> 01-10 Fri, 01-11 adjust_work, 01-13 rest (01-12 weekend) => 2 as spec says 2 (01-10 and 01-11). Good.

Integration:
7 `pause 无 reason 返回 422`: `post(eAId, EA, `/api/projects/${pActiveId}/pause`, {})` or payload `{}` or no reason. Our DTO schema allows `{reason: undefined}`? In JSON payload `{}`. Controller body will be `{}`. service receives body?.reason undef -> 422. Use `{}`. Expect 422 code RULE_REASON_REQUIRED.
8 `pause 成功 status 变为 paused`: payload `{reason:'客户项目暂停'}`. Expect 200, res.json().status paused, paused_at not null. Then SQL query project_status_log count 1. But maybe beforeAll no logs; count where project_id=pActiveId to be 1. Use db.pool query. Need ensure `paused_at` non null.
9 `非 active 项目 pause 返回 422`: use pPaused422Id, payload `{reason:'暂停不合法'}` maybe reason valid. Expect 422 RULE_TASK_STATE_INVALID.
10 `eB 普通成员 pause 返回 403`: use pActiveId (maybe already paused after case 8) but eB member can_manage false; service getAccess then 403 before status. Expect 403 PERM_FORBIDDEN. Payload `{reason:'尝试暂停'}`. Fine.

11 `resume 同月任务 due_date 顺延 3 个工作日`: use pPausedShiftId, payload `{reason:'硬件已到位，恢复项目'}`. Expect 200, shift_workdays=3, shifted_task_ids contains tShiftId, needs_manual_adjust empty. Then SQL query task due_date = addWorkdays('2025-01-20',3) = '2025-01-23'. Also task_change_log count 1. Note if shift_workdays maybe 3 assuming beforeAll paused date. We'll assert equals 3. But possible midnight issue? We aim. Could compute expected shift at beforeAll and store `expectedShift` variable. Then assertions use that. Even if midnight, expected shift computed at beforeAll, and actual now in tests should same if no midnight. We'll store `pausedDateStr` and maybe `shiftWorkdaysExpected = 3`. But if test crosses midnight, test fails. Accept.
Need maybe calendar default no rows. Good.
```
await db.pool.query('SELECT start_date, due_date FROM task WHERE id=$1',[tShiftId]) ...
```
Date strings returned by pg parser? db.pool uses node-postgres default date parser maybe returns string? We can access rows[0].due_date maybe Date object? But type-parsers in app doesn't affect direct pool. The task start_date/due_date is `date`, node-postgres returns string for date? In PG, date returned as string (via pg default parser?) Actually pg returns date as string by default? It parses date as string? pg-types for DATE (1082) returns string using local time? It returns string. But we only assert code. We can cast `String(row.due_date).slice(0,10)` to be safe. Better use `toDateString` maybe. We'll do:
```
const due = result.rows[0]!.due_date;
expect(typeof due === 'string' ? due.slice(0,10) : new Date(due).toISOString().slice(0,10)).toBe(expectedDue);
```
But if date string is local, toISOString may shift. We'll just use `String(due).slice(0,10)` because PG returns '2025-01-23'. likely. We'll use `String`.

12 `resume 跨月任务进入 needs_manual_adjust 且日期不变`: use pPausedManualId, payload. Expect 200, shift_workdays=expected, needs_manual_adjust contains tManualId, shifted_task_ids not contains. Query task start/due unchanged '2025-01-28','2025-01-31'.
13 `cancel active 任务变 cancelled、accepted 任务不变`: use pActiveCancelId, payload `{reason:'项目终止'}`. Expect 200, cancelled_task_ids contains tActiveId not tAcceptedId. Query T3 cancelled, T4 accepted.
14 `已 cancelled 项目再 cancel 返回 422`: use pCancelledId. Expect 422 RULE_TASK_STATE_INVALID.

Need maybe after each status-changing test, cannot reuse same project in later cases except case 8 then case 10 uses pActiveId but 10 before status check returns 403, okay. case 8 changes pActiveId to paused. `Project` details after pause means pActiveId paused. No later pause success. OK.

Now test helper for post:
```
async function injectPost(userId, username, url, payload) {
  return fastify.inject({
    method:'POST',
    url,
    headers: { cookie: cookie(userId,username), 'x-requested-with':'rdw', 'content-type':'application/json' },
    payload: JSON.stringify(payload),
  });
}
```
Use `payload` object.

Need ensure Cookie sign uses fastify.jwt.sign; fastify instance has jwt decorator? Existing tests use `fastify.jwt.sign`. We'll do same.

Now module modifications. Ensure imports. ProjectsModule currently providers [ProjectsService, ProjectsRepository, { provide: Clock, useValue: clock }] and imports Db, Audit. We may not need to change module at all. But allowed. Existing module already imports AuditModule, DbModule. Service already injects AuditService and Clock. No new dependency. Good. We can leave module unchanged. But task card includes module file write; no need. We can output same content or maybe not output if unchanged? Output format says each file we write. We can output module unchanged to satisfy. But "files" in meta should include written paths. We can include only files we change. Since module not needed, maybe omit to avoid unnecessary. But task allows writing; no need unless we change. We don't need to write module. The meta can list only files we actually change. But if module already OK, no need. However output "每个文件一个块" for written files. We'll write controller, service, repository, dto, project-workdays, yaml, test. That's 7 files. Module maybe no change, skip. Meta files include these 7. That's fine.

Now we need actual full file content. We must embed existing content fully with our additions. Let's plan each.

### projects.dto.ts
Add:
```
import { z } from 'zod';
...
export const ProjectStatusReasonSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectStatusReasonBody = z.infer<
  typeof ProjectStatusReasonSchema
>;
```
Maybe name `ProjectStatusReasonBody`. Controller import. Keep existing exports.

### projects.controller.ts
Add import type ProjectStatusReasonBody. Add three methods:

```
@Post(':id/pause')
@HttpCode(200)
async pause(
  @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
  @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
  body: ProjectStatusReasonBody,
  @Req() request: AuthedRequest,
) {
  return this.projectsService.pause(request.user, id, body?.reason);
}
```
Similar resume/cancel. Could place after complete/reopen or before. Ensure route not conflicting with `@Post(':id/complete')`. Fine.

### projects.repository.ts
Add SQL constants and types and methods.

Let's write full repository carefully. Must preserve all existing. We'll edit via output. We'll craft final.

Additional SQL constants:
```
const UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL = `
  UPDATE project
     SET status = $2,
         paused_at = $3,
         updated_at = $4
   WHERE id = $1
     AND deleted_at IS NULL
`;
const LIST_CALENDAR_DAYS_SQL = `
  SELECT day, kind
    FROM calendar_day
   ORDER BY day ASC
`;
const LIST_RESUME_CANDIDATE_TASKS_SQL = `
  SELECT id, start_date, due_date, is_cross_month, status
    FROM task
   WHERE project_id = $1
     AND status IN ('draft','todo','active','blocked')
   ORDER BY id ASC
`;
const UPDATE_TASK_DATES_SQL = `
  UPDATE task
     SET start_date = $2,
         due_date = $3,
         updated_at = $4
   WHERE id = $1
`;
const INSERT_TASK_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'system_adjust', $3::jsonb, $4::jsonb, $5, $6)
`;
const LIST_CANCELLABLE_TASKS_SQL = `
  SELECT id, status
    FROM task
   WHERE project_id = $1
     AND status NOT IN ('accepted','closed','cancelled')
   ORDER BY id ASC
`;
const UPDATE_TASK_STATUS_CANCELLED_SQL = `
  UPDATE task
     SET status = 'cancelled',
         updated_at = $2
   WHERE id = $1
`;
```

Define type:
```
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';
```
Change `ProjectForWriteRow.status: ProjectStatus` and add `paused_at: Date | null`.
`ProjectSummaryRow` etc no need.

Update `updateProjectStatus` signature:
```
status: ProjectStatus
```
`insertStatusLog` signature:
```
fromStatus: ProjectStatus;
toStatus: ProjectStatus;
```
Add methods after `listResumeCandidateTasks` perhaps.
Need add interface:
```
export interface ResumeCandidateTaskRow {
  id: number;
  start_date: string;
  due_date: string;
  is_cross_month: boolean;
  status: string;
}

export interface CancellableTaskRow {
  id: number;
  status: string;
}

export interface CalendarDayRow {
  day: string;
  kind: string;
}
```
Add repository methods:
```
async listCalendarDays(q: Queryable): Promise<CalendarDayRow[]> { ... }
async listResumeCandidateTasks(q, projectId): Promise<ResumeCandidateTaskRow[]> { ... }
async updateTaskDates(q, taskId, startDate, dueDate, now): Promise<void> { ... }
async insertTaskChangeLog(q, input:{taskId; actorId; before: unknown; after: unknown; reason; now}): Promise<void> { ... }
async listCancellableTasks(q, projectId): Promise<CancellableTaskRow[]> { ... }
async updateTaskStatusCancelled(q, taskId, now): Promise<void> { ... }
async updateProjectStatusAndPausedAt(q, projectId, status: ProjectStatus, pausedAt: Date | null, now): Promise<void> { ... }
```
Insert after `updateProjectStatus` maybe. `updateProjectStatusAndPausedAt` could be placed near updateProjectStatus.

Need `findProjectForWrite` SQL select add `paused_at`:
```
SELECT id, name, description, difficulty, priority, status, pm_id, deliverables, paused_at
...
```
`ProjectForWriteRow` add paused_at.

Now service method references `current.paused_at`.

### projects.service.ts additions
Import from project-workdays:
```
import { addWorkdays, countWorkdays, isWorkday, type IsWorkday } from './project-workdays';
```
We might not need IsWorkday. use local.

Add methods and helper.

Where to insert? After `complete` or after `reopen`? We'll add after `reopen` before `listStatusLogs` maybe. Use `private normalizeStatusReason` near other normalize helpers. Add `private beijingDate` helper. Add `private buildWorkdayCalendar`. Also `CalendarDayRow`? not needed.

In service class:
- `pause`, `resume`, `cancel`.
- `private normalizeStatusReason`, `private beijingDate`, `private loadCalendarMap(q: Queryable): Promise<Map<string, 'work'|'rest'|'adjust_work'>>`.

`loadCalendarMap` can be:
```
private async loadCalendarMap(q: Queryable): Promise<Map<string, string>> {
  const rows = await this.repository.listCalendarDays(q);
  return new Map(rows.map((row) => [row.day, row.kind]));
}
```
Need import type Queryable already imported in service. Good.

`buildIsWorkday`:
```
private buildIsWorkday(calendarMap: Map<string,string>) {
  return (dateStr: string): boolean => {
    const kind = calendarMap.get(dateStr);
    if (kind) {
      return kind === 'work' || kind === 'adjust_work';
    }
    return isWorkday(dateStr);
  };
}
```

Pause code may need `getAccess` and call. Use current code style.

Resume code detail:
```
async resume(actor: Actor, projectId: number, reason?: string) {
  const access = await this.getAccess(actor.id, projectId);
  if (!access.visible) throw new AppError('NOT_FOUND','项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN','没有执行该操作的权限');
  const normalizedReason = this.normalizeStatusReason(reason);
  let shiftedTaskIds: number[] = [];
  let needsManualAdjust: number[] = [];
  let shiftWorkdays = 0;

  await this.db.tx(async (q) => {
    const current = await this.repository.findProjectForWrite(q, projectId);
    if (!current) throw new AppError('NOT_FOUND','项目不存在');
    if (current.status !== 'paused') throw new AppError('RULE_TASK_STATE_INVALID','只有已暂停的项目可以恢复');
    const now = this.clock.now();
    const pausedDate = this.beijingDate(current.paused_at!);
    const nowDate = this.beijingDate(now);
    const calendarMap = await this.loadCalendarMap(q);
    const isWorkdayWithCalendar = this.buildIsWorkday(calendarMap);
    shiftWorkdays = countWorkdays(pausedDate, nowDate, isWorkdayWithCalendar);
    await this.repository.updateProjectStatusAndPausedAt(q, projectId, 'active', null, now);
    await this.repository.insertStatusLog(q, {
      projectId,
      fromStatus: 'paused',
      toStatus: 'active',
      reason: normalizedReason,
      actorId: actor.id,
      now,
    });
    if (shiftWorkdays > 0) {
      const candidates = await this.repository.listResumeCandidateTasks(q, projectId);
      for (const task of candidates) {
        if (task.is_cross_month) {
          needsManualAdjust.push(task.id);
          continue;
        }
        const newStart = addWorkdays(task.start_date, shiftWorkdays, isWorkdayWithCalendar);
        const newDue = addWorkdays(task.due_date, shiftWorkdays, isWorkdayWithCalendar);
        const originalMonth = task.due_date.slice(0,7);
        if (newStart.slice(0,7) === originalMonth && newDue.slice(0,7) === originalMonth) {
          await this.repository.updateTaskDates(q, task.id, newStart, newDue, now);
          await this.repository.insertTaskChangeLog(q, {
            taskId: task.id,
            actorId: actor.id,
            before: { startDate: task.start_date, dueDate: task.due_date },
            after: { startDate: newStart, dueDate: newDue },
            reason: `项目恢复，按暂停 ${shiftWorkdays} 个工作日顺延`,
            now,
          });
          shiftedTaskIds.push(task.id);
        } else {
          needsManualAdjust.push(task.id);
        }
      }
    }
    await this.auditService.write({...}, q);
  });

  return {
    project: await this.get(actor, projectId),
    shifted_task_ids: shiftedTaskIds,
    needs_manual_adjust: needsManualAdjust,
    shift_workdays: shiftWorkdays,
  };
}
```
Note `current.paused_at` type Date|null. `paused_at` should not be null if status paused? It should be set; but assert perhaps:
```
if (!current.paused_at) throw new AppError('RULE_TASK_STATE_INVALID','缺少暂停时间');
```
But spec says status paused had paused_at. Safer:
```
if (!current.paused_at) { throw new AppError('RULE_TASK_STATE_INVALID', '暂停项目缺少暂停时间'); }
```
But this is extra error code same. Could ignore. Use `current.paused_at!` with comment; not ideal. Use:
```
if (current.paused_at === null) throw new AppError('RULE_TASK_STATE_INVALID', '暂停项目缺少暂停时间');
```
No issue. But spec says only error code RULE_TASK_STATE_INVALID. Fine.

Cancel:
```
async cancel(...) {
 access...
 normalizedReason...
 let cancelledTaskIds:number[]=[];
 await this.db.tx(async q => {
   current = findProjectForWrite
   if (!current) NOT_FOUND
   if (current.status !== 'active' && current.status !== 'paused') throw RULE...
   const cancelCandidates = await this.repository.listCancellableTasks(q, projectId);
   const now = this.clock.now();
   await this.repository.updateProjectStatus(q, projectId, 'cancelled', now);
   await this.repository.insertStatusLog(q,{... fromStatus: current.status, toStatus:'cancelled'});
   for (const task of cancelCandidates) { updateTaskStatusCancelled; insertTaskChangeLog; cancelledTaskIds.push(task.id); }
   await audit...
 });
 return { project: await this.get(actor, projectId), cancelled_task_ids: cancelledTaskIds };
}
```
`updateProjectStatus` now accepts all statuses.

Pause:
```
async pause(...) {
 access...
 normalized...
 await this.db.tx(async q=>{
  current find...
  if(current.status!=='active') throw...
  now...
  await updateProjectStatusAndPausedAt(q,projectId,'paused',now,now)
  await insertStatusLog(... 'active','paused')
  await audit...
 });
 return this.get(actor,projectId);
}
```

`normalizeStatusReason`:
```
private normalizeStatusReason(reason?: string): string {
  if (reason === undefined) {
    throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
  }
  const trimmed = reason.trim();
  if (trimmed.length < 2 || trimmed.length > 500) {
    throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
  }
  return trimmed;
}
```
Use httpStatus 422 specified; AppError default for RULE_REASON_REQUIRED also 422 likely. But explicit.

`beijingDate`:
```
private beijingDate(value: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(value);
}
```

Now contract yaml append.

Need consider `project_detail_schema` anchor defined earlier under `/projects/{id}` get response. Our new paths likely after that in file. At end of file append new paths. Anchors retain. We'll append after `/projects/{id}/status-logs`. That's before maybe. At very end. We need ensure we use indentation. We'll append:
```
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
        $ref: '#/components/responses/RuleTaskStateInvalid'? Maybe components response exists? Existing file uses inline custom. We can use inline 422 for each, or use generic maybe not imported. In existing file, for updateProject 422 uses inline schema. We'll follow same pattern inline because components may not have that response. But many 422. To reduce duplication, we can inline. Check existing for complete/reopen uses inline 422. We'll do same.
```
Need not use `#/components/responses/RuleTaskStateInvalid` because not sure exists. Use inline.
For `reason` trim min/max contract.

Resume response:
```
/projects/{id}/resume:
  parameters same...
  post:
    operationId: resumeProject
    ...
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, shifted_task_ids, needs_manual_adjust, shift_workdays]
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
```
Cancel similar.

We'll produce entire updated docs file? Yes task requires write docs/api/paths/projects.yaml. The existing file is huge. We need output full content with appended paths. That's long but manageable. We'll have to include entire yaml, not omit. In final answer, we'll include whole file. That's okay, but lengthy. We'll craft carefully.

Need ensure YAML guard: `schema: *project_detail_schema` is anchor reference, not `$ref`. Fine. But note the anchor was defined in same file as `schema: &project_detail_schema` in `/projects/{id}` get. Anchors are valid. If openapi-merge or redocly handles. Good.

Now test file content. We'll craft.

Let's think about potential TypeScript issues:
- `createTestApp` options only databaseUrl; no clock. fine.
- `fastify.jwt.sign` property exists? Existing tests use so yes.
- `db.pool.query` returns `QueryResult<any>`. We'll type rows.
- Need import `type TestDatabase` shape likely has url, pool, drop.
- `afterAll` app?.close, db?.drop.
- Test file path `apps/api/test/projects-status-b.spec.ts`.

Potential issue with `ProjectStatusReasonSchema` optional entire schema: In controller `@Body(new ZodValidationPipe(ProjectStatusReasonSchema)) body: ProjectStatusReasonBody`. If no body sent, body may be undefined; ZodValidationPipe will parse `undefined` with schema optional, OK. Type `ProjectStatusReasonBody` is `{ reason?: string } | undefined`. service call `body?.reason` OK.

But `ProjectStatusReasonSchema` as optional object means if body is `undefined`, zod parse returns undefined. But NestJS with Fastify may pass `body` as `{}`? Existing complete/reopen uses same pattern and works. So fine.

Potential issue in tests with body `{}`: zod parse returns `{reason:undefined}`? Maybe because object optional but if object provided `{}`, schema returns {} as reason optional. Then service gets reason undefined -> 422. Good.

Potential issue `ProjectStatusReasonSchema` `.optional()` on entire object may cause type `{reason?:string}|undefined`. Fine.

Now think about `cancel` project with no tasks: listCancellableTasks empty. Should still cancel status and return empty. OK.

Now we need produce self-contained full files.

Let's draft repository full content with modifications. We must ensure SQL strings have proper semicolons, types. Also import type `Queryable` only. We'll add methods.

When modifying `findProjectForWrite` SQL, add `paused_at`:
```
SELECT id, name, description, difficulty, priority, status, pm_id, deliverables, paused_at
```
Note existing interface `ProjectForWriteRow` add `paused_at: Date | null;`. Good.

When updateProjectStatus signature change from 'active'|'completed' to ProjectStatus. Should we update SQL constant? no.

When insertStatusLog from/to type ProjectStatus. SQL param no cast.

Now service file full. Check imports: currently service imports:
```
import { Injectable } from '@nestjs/common';
import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import { hasPermission, maxDataScope, resolveProjectAccess, type ProjectAccessResult } from './project-access';
import type { AddProjectMemberBody, ProjectCreate, ProjectListQuery, ProjectUpdate } from './projects.dto';
import { ProjectsRepository } from './projects.repository';
```
We add import from './project-workdays'. Also no conflict with shared isWorkday.

At bottom helpers: we need add `private beijingDate` before normalize? Maybe at end after isUniqueViolation. Use `Intl.DateTimeFormat` is global; no new Date in business code? We use Clock for now. `beijingDate` uses Date passed. OK.

Service methods use `this.get(actor, projectId)` after tx; get will query using db pool. Fine. But within `resume` we return object, not `get` inside tx. Good.

Could there be issue with `shiftWorkdays` variable assigned inside tx and read after await? fine.

Now test file. Need exact SQL insert values. Let's write helper insertTask:

```
async function insertTask(opts: {
  projectId: number;
  ownerId: number;
  status: string;
  startDate: string;
  dueDate: string;
  isCrossMonth?: boolean;
}): Promise<number> {
  taskSeq += 1;
  const taskNo = `PRJ-TSK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, is_cross_month, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, 10, 'P2', $5, $6, $7, 1.0, 0, '[]'::jsonb, $8, $3, $9)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, opts.ownerId, opts.projectId, opts.status, opts.startDate, opts.dueDate, opts.isCrossMonth ?? false, periodId],
  );
  return result.rows[0]!.id;
}
```
Need `periodId`.

`periodId` insert:
```
INSERT INTO period (month,status) VALUES ('2025-01','active') RETURNING id
```
Check `period` table might have other required columns? Existing tests use same simple insert. Good.

`org_unit` not needed.

Project insert: for paused projects, include paused_at:
```
INSERT INTO project (code,name,description,difficulty,priority,status,pm_id,created_by,deliverables,paused_at)
VALUES ($1,$2,'','M','P2',$3,$4,$4,'[]'::jsonb,$5)
RETURNING id
```
But for active/cancelled omit paused_at or null. We'll write dynamic SQL per project or separate.

Maybe define `insertProject(code,status,pmId,pausedAt?)`.

```
async function insertProject(code: string, status: string, pmId: number, pausedAt?: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES ($1, $2, '', 'M', 'P2', $3, $4, $4, '[]'::jsonb, $5)
     RETURNING id`,
    [code, code, status, pmId, pausedAt ?? null],
  );
  return result.rows[0]!.id;
}
```
Name maybe code. Fine.

But project code must fit varchar. OK.

Roles and permissions:
```
for (const code of ['*','project.view']) insert permission...
const engineerRole = await seedRole('engineer','self'); grant engineerRole project.view.
```
We also need maybe boss? not used. skip.

Users:
- eAId = insertUser(EA, engineerRole)
- eBId = insertUser(EB, engineerRole)

Need maybe eD? not used. skip. But permission matrix maybe ensure eB member can_manage false; we test case 10. OK.

`seedRole` SQL same as read.

`grant` same.

`insertUser` same.

`cookie` same.

Now date helpers in test. We'll write:

```
function formatDateUtc(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateUtc(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function subtractWorkdays(dateStr: string, n: number): string {
  let cursor = parseDateUtc(dateStr);
  while (n > 0) {
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
    if (isWorkday(formatDateUtc(cursor))) {
      n -= 1;
    }
  }
  return formatDateUtc(cursor);
}

function todayBeijing(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map = new Map(parts.map((part) => [part.type, part.value]));
  return `${map.get('year')}-${map.get('month')}-${map.get('day')}`;
}
```

Then in beforeAll:
```
const pausedDate = subtractWorkdays(todayBeijing(), 3);
const pausedAt = `${pausedDate}T12:00:00+08:00`;
```
Maybe `` format needed. Fine.

Pure test #3 and #6 define calendarMap local maybe outer function.

Now integration tests handle JSON parsing. `res.json<{status:string}>()` works.

Test 11 assert:
```
const body = res.json<{ shifted_task_ids:number[]; needs_manual_adjust:number[]; shift_workdays:number }>();
expect(body.shift_workdays).toBe(3);
expect(body.shifted_task_ids).toContain(tShiftId);
expect(body.needs_manual_adjust).not.toContain(tShiftId);
```
Note if `shift_workdays` exactly 3. We'll compute `expectedShift = 3` maybe constant. We can use `const EXPECTED_SHIFT=3`.
Query task:
```
const taskRes = await db.pool.query(`SELECT start_date, due_date FROM task WHERE id=$1`,[tShiftId]);
const row = taskRes.rows[0] as { start_date: string; due_date: string };
expect(String(row.start_date).slice(0,10)).toBe('2025-01-09');
expect(String(row.due_date).slice(0,10)).toBe('2025-01-23');
```
But start_date default from `insertTask` was '2025-01-06'; addWorkdays('2025-01-06',3) -> '2025-01-09'. good.

Test 12 query unchanged.

Now one issue: `task_change_log` insert with reason string containing `'` no issue. Not.

Potential issue with `task_change_log` table type column default status_change and no check. Good.

Now `ProjectStatusReasonSchema` in dto; ensure import z. Already.

Let's start producing final answer. We need first JSON meta then files. We'll include only changed files.

Need write entire docs yaml huge. We'll ensure no omitted. Might take time. We'll craft complete yaml with existing + appended. Must be careful with indentation and not accidentally use `$ref` to paths. In existing file, there are some `$ref: '#/paths/~1projects~1{id}/parameters'` in complete/reopen/status-logs. The instruction says docs/api/paths/projects.yaml 里禁止用 $ref 指向 '#/paths/...'. Existing file already has some! We cannot modify those existing? We are allowed to write whole file; we should also fix those `$ref` to paths to inline parameters, because hard requirement. Indeed file currently has:
- `/projects/{id}/complete` parameters: `- $ref: '#/paths/~1projects~1{id}/parameters'`
- reopen same.
- status-logs same.
This violates instruction. We must update to inline parameters, because we output file and need compliance. That's allowed because we're rewriting docs path. We need fix all path-`$ref`. In existing file at complete/reopen/status-logs, replace parameters block with inline id parameter. Do that. Also for new endpoints, inline. Great. Must scan entire file for `#/paths/`. We'll replace those three occurrences. No other.

We'll craft full yaml accordingly.

Now let's compose final answer. Ensure no commentary outside JSON and file blocks. The final answer begins with ```json.

Let's write metadata:
```
{"status":"DONE","files":["apps/api/src/modules/projects/projects.controller.ts",...], "needs":[],"concerns":["Test DB uses actual Clock because helpers do not support clock override; tests set paused_at relative to current Beijing date to keep shift=3, but if test crosses midnight shift may differ."],"self_review":"对照 DoD ..."}
```
Always status DONE.

Now we produce each file. Let's do controller first.

Need ensure file content exact. We'll copy existing and add routes. Let's craft controller:

At imports add `type ProjectStatusReasonBody`. Add methods after `complete`? We'll insert after `reopen` and before update maybe. But any order okay. We'll add after `reopen`:
```
  @Post(':id/pause')
...
```
Need `@HttpCode(200)`. Good.

Now service full. Let's assemble. It is long; ensure imports and methods.

Potential TypeScript issue: In resume method, `const now = this.clock.now();` and `current.paused_at` property type Date|null. Need no direct `new Date`. OK.
`this.loadCalendarMap(q)` private method uses repository listCalendarDays. Good.
`shiftWorkdays` variable outside tx. `countWorkdays` imported.

Now repository full with new methods. Let's assemble carefully. Existing file with SQL constants. We'll add new constants. We'll extend.

Let's write full repository now.

Double-check type parser with `status` in repository `ProjectForWriteRow` changed to ProjectStatus. Existing service update uses `current.status === 'completed' || 'cancelled'` etc. Fine.

`insertStatusLog` now accepts `fromStatus: ProjectStatus`, `toStatus: ProjectStatus`. Existing calls with 'active'/'completed' are valid. New calls with 'paused'/'cancelled' valid.

Now test file. We'll craft.

Before writing, consider `fastify.jwt.sign` type may need `@fastify/jwt` module augmentation. Existing tests use same. fine.

Now full yaml. Need careful.

Let's start output.

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","apps/api/src/modules/projects/project-workdays.ts","docs/api/paths/projects.yaml","apps/api/test/projects-status-b.spec.ts"],"needs":[],"concerns":["测试夹具无法覆盖 Clock provider，因此按规格第 10 节用 SQL 将 paused_at 设为测试运行时的北京日期往前推 3 个工作日；若测试恰好在午夜前后运行，shift 可能偏离 3，属既有 helpers 限制。"],"self_review":"已按 PRJ-03B 规格追加 pause/resume/cancel 三个接口，复用 getAccess 权限判定，原因校验走 RULE_REASON_REQUIRED 422；工作日计算使用 project-workdays.ts 纯函数并在 resume 中叠加 calendar_day 调休；事务内完成状态更新、状态日志、任务变更与审计。契约新增三个路径，并修正已有路径中指向 #/paths 的 $ref。测试覆盖 14 个规格用例及权限越界与边界。"}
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
  AddProjectMemberBodySchema,
  ProjectCompleteBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectReopenBodySchema,
  ProjectStatusReasonSchema,
  ProjectUpdateSchema,
  type AddProjectMemberBody,
  type ProjectCompleteBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectReopenBody,
  type ProjectStatusReasonBody,
  type ProjectUpdate,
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

  @Get('member-options')
  @RequirePerm('project.view')
  async memberOptions() {
    return this.projectsService.listMemberOptions();
  }

  @Get('options')
  @RequirePerm('project.view')
  async options(@Req() request: AuthedRequest) {
    return this.projectsService.listProjectOptions(request.user);
  }

  @Get(':id/status-logs')
  async statusLogs(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listStatusLogs(request.user, id);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }

  @Post()
  @HttpCode(201)
  @RequirePerm('project.create')
  async create(
    @Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.create(request.user, body);
  }

  @Post(':id/complete')
  @HttpCode(200)
  async complete(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectCompleteBodySchema))
    body: ProjectCompleteBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.complete(request.user, id, body?.reason);
  }

  @Post(':id/reopen')
  @HttpCode(200)
  async reopen(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectReopenBodySchema))
    body: ProjectReopenBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.reopen(request.user, id, body?.reason);
  }

  @Post(':id/pause')
  @HttpCode(200)
  async pause(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.pause(request.user, id, body?.reason);
  }

  @Post(':id/resume')
  @HttpCode(200)
  async resume(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.resume(request.user, id, body?.reason);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.cancel(request.user, id, body?.reason);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema)) body: ProjectUpdate,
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
  ): Promise<void> {
    await this.projectsService.remove(request.user, id);
  }

  @Post(':id/members')
  @HttpCode(201)
  async addMember(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AddProjectMemberBodySchema))
    body: AddProjectMemberBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.addMember(request.user, id, body);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(
    @Param(new ZodValidationPipe(ProjectMemberPathParamsSchema))
    params: ProjectMemberPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeMember(
      request.user,
      params.id,
      params.userId,
    );
  }

  @Get(':id/tasks')
  async projectTasks(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectTasks(request.user, id);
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

export const ProjectStatusReasonSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectStatusReasonBody = z.infer<
  typeof ProjectStatusReasonSchema
>;
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/project-workdays.ts">>>
export type IsWorkday = (dateStr: string) => boolean;

function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 判断某日期字符串（'YYYY-MM-DD'）是否为工作日。默认周六周日为休息日。 */
export function isWorkday(dateStr: string): boolean {
  const day = parseDate(dateStr).getUTCDay();
  return day !== 0 && day !== 6;
}

/**
 * 从 fromInclusive（'YYYY-MM-DD'，含）到 toExclusive（'YYYY-MM-DD'，不含）
 * 之间的工作日个数。
 */
export function countWorkdays(
  fromInclusive: string,
  toExclusive: string,
  isWorkdayFn: IsWorkday = isWorkday,
): number {
  let count = 0;
  let cursor = parseDate(fromInclusive);
  const end = parseDate(toExclusive);

  while (cursor < end) {
    if (isWorkdayFn(formatDate(cursor))) {
      count += 1;
    }
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
  }

  return count;
}

/**
 * 从 dateStr（'YYYY-MM-DD'）开始，顺延 n 个工作日（跳过非工作日），
 * 返回顺延后的日期字符串（'YYYY-MM-DD'）。n=0 时返回原日期。
 */
export function addWorkdays(
  dateStr: string,
  n: number,
  isWorkdayFn: IsWorkday = isWorkday,
): string {
  if (n === 0) {
    return dateStr;
  }

  let cursor = parseDate(dateStr);
  let added = 0;

  while (added < n) {
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
    if (isWorkdayFn(formatDate(cursor))) {
      added += 1;
    }
  }

  return formatDate(cursor);
}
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

const NEXT_PROJECT_CODE_SQL = `
  SELECT code
    FROM project
   WHERE code ~ '^PRJ-[0-9]+$'
`;

const PROJECT_CODE_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project
     WHERE code = $1
  ) AS exists
`;

const INSERT_PROJECT_SQL = `
  INSERT INTO project
    (code, name, description, difficulty, priority, status, pm_id, deliverables, created_by, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
  RETURNING id
`;

const INSERT_PROJECT_MEMBERS_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  SELECT $1, member_id, 'member', $2
    FROM unnest($3::bigint[]) AS member_id
`;

const UPSERT_PROJECT_MEMBER_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (project_id, user_id) DO UPDATE
    SET member_role = EXCLUDED.member_role
`;

const FIND_PROJECT_FOR_WRITE_SQL = `
  SELECT id, name, description, difficulty, priority, status, pm_id, deliverables, paused_at
    FROM project
   WHERE id = $1
   FOR UPDATE
`;

const UPDATE_PROJECT_SQL = `
  UPDATE project
     SET name = $2,
         description = $3,
         difficulty = $4,
         priority = $5,
         deliverables = $6::jsonb,
         pm_id = $7,
         updated_at = $8
   WHERE id = $1
`;

const COUNT_NON_CANCELLED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
`;

const SOFT_DELETE_PROJECT_SQL = `
  UPDATE project
     SET deleted_at = $2,
         updated_at = $2
   WHERE id = $1
     AND deleted_at IS NULL
`;

const ACTIVE_USER_SQL = `
  SELECT status = 'active' AS active
    FROM app_user
   WHERE id = $1
`;

const ACTIVE_USERS_SQL = `
  SELECT id, display_name
    FROM app_user
   WHERE status = 'active'
   ORDER BY display_name ASC, id ASC
`;

const PROJECT_OPTIONS_SQL = `
  SELECT p.id, p.code, p.name
    FROM project p
   WHERE p.deleted_at IS NULL
     AND p.status = 'active'
     AND (
       $2
       OR p.pm_id = $1
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id = $1
            AND pm.member_role = 'member'
       )
     )
   ORDER BY p.code ASC, p.id ASC
`;

const PROJECT_MEMBER_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project_member
     WHERE project_id = $1
       AND user_id = $2
  ) AS exists
`;

const INSERT_PROJECT_MEMBER_DETAIL_SQL = `
  WITH ins AS (
    INSERT INTO project_member (project_id, user_id, member_role, joined_at)
    VALUES ($1, $2, $3, $4)
    RETURNING project_id, user_id, member_role, joined_at
  )
  SELECT ins.project_id,
         ins.user_id,
         u.display_name,
         ins.member_role,
         ins.joined_at
    FROM ins
    JOIN app_user u ON u.id = ins.user_id
`;

const DELETE_PROJECT_MEMBER_SQL = `
  DELETE FROM project_member
   WHERE project_id = $1
     AND user_id = $2
`;

const COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND owner_id = $2
     AND status NOT IN ('cancelled', 'accepted', 'closed')
`;

const LIST_PROJECT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.category,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.plan_days,
         CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END AS fixed_points,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
   ORDER BY t.start_date ASC, t.id ASC
`;

const COUNT_UNACCEPTED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
     AND status NOT IN ('accepted', 'closed')
`;

const UPDATE_PROJECT_STATUS_SQL = `
  UPDATE project
     SET status = $2,
         updated_at = $3
   WHERE id = $1
     AND deleted_at IS NULL
`;

const UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL = `
  UPDATE project
     SET status = $2,
         paused_at = $3,
         updated_at = $4
   WHERE id = $1
     AND deleted_at IS NULL
`;

const LIST_CALENDAR_DAYS_SQL = `
  SELECT day, kind
    FROM calendar_day
   ORDER BY day ASC
`;

const LIST_RESUME_CANDIDATE_TASKS_SQL = `
  SELECT id, start_date, due_date, is_cross_month, status
    FROM task
   WHERE project_id = $1
     AND status IN ('draft', 'todo', 'active', 'blocked')
   ORDER BY id ASC
`;

const UPDATE_TASK_DATES_SQL = `
  UPDATE task
     SET start_date = $2,
         due_date = $3,
         updated_at = $4
   WHERE id = $1
`;

const INSERT_TASK_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'system_adjust', $3::jsonb, $4::jsonb, $5, $6)
`;

const LIST_CANCELLABLE_TASKS_SQL = `
  SELECT id, status
    FROM task
   WHERE project_id = $1
     AND status NOT IN ('accepted', 'closed', 'cancelled')
   ORDER BY id ASC
`;

const UPDATE_TASK_STATUS_CANCELLED_SQL = `
  UPDATE task
     SET status = 'cancelled',
         updated_at = $2
   WHERE id = $1
`;

const INSERT_PROJECT_STATUS_LOG_SQL = `
  INSERT INTO project_status_log
    (project_id, from_status, to_status, reason, actor_id, created_at)
  VALUES
    ($1, $2, $3, $4, $5, $6)
`;

const LIST_PROJECT_STATUS_LOGS_SQL = `
  SELECT psl.id,
         psl.from_status,
         psl.to_status,
         psl.reason,
         psl.actor_id,
         u.display_name AS actor_name,
         psl.created_at
    FROM project_status_log psl
    JOIN app_user u ON u.id = psl.actor_id
   WHERE psl.project_id = $1
   ORDER BY psl.created_at DESC, psl.id DESC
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

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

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

export interface ProjectForWriteRow {
  id: number;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
}

export interface ActiveUserRow {
  id: number;
  display_name: string;
}

export interface ProjectOptionRow {
  id: number;
  code: string;
  name: string;
}

export interface ProjectMemberDetailRow {
  project_id: number;
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  joined_at: Date;
}

export interface ProjectTaskRow {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLogRow {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: Date;
}

export interface ResumeCandidateTaskRow {
  id: number;
  start_date: string;
  due_date: string;
  is_cross_month: boolean;
  status: string;
}

export interface CancellableTaskRow {
  id: number;
  status: string;
}

export interface CalendarDayRow {
  day: string;
  kind: string;
}

export interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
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

  async listActiveUsersWithProjectView(q: Queryable): Promise<ActiveUserRow[]> {
    const result = await q.query<ActiveUserRow>(ACTIVE_USERS_SQL);
    return result.rows;
  }

  async listProjectOptions(
    q: Queryable,
    userId: number,
    hasProjectEdit: boolean,
  ): Promise<ProjectOptionRow[]> {
    const result = await q.query<ProjectOptionRow>(PROJECT_OPTIONS_SQL, [
      userId,
      hasProjectEdit,
    ]);
    return result.rows;
  }

  async projectMemberExists(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_MEMBER_EXISTS_SQL, [
      projectId,
      userId,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async insertMember(
    q: Queryable,
    input: {
      projectId: number;
      userId: number;
      role: 'member' | 'observer';
      now: Date;
    },
  ): Promise<ProjectMemberDetailRow> {
    const result = await q.query<ProjectMemberDetailRow>(
      INSERT_PROJECT_MEMBER_DETAIL_SQL,
      [input.projectId, input.userId, input.role, input.now],
    );
    return result.rows[0]!;
  }

  async deleteMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<void> {
    await q.query(DELETE_PROJECT_MEMBER_SQL, [projectId, userId]);
  }

  async countActiveTasksForMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL,
      [projectId, userId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async listProjectTasks(
    q: Queryable,
    projectId: number,
    showPoints: boolean,
  ): Promise<ProjectTaskRow[]> {
    const result = await q.query<ProjectTaskRow>(LIST_PROJECT_TASKS_SQL, [
      projectId,
      showPoints,
    ]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      category: row.category,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      plan_days: this.toNumber(row.plan_days),
      fixed_points: row.fixed_points === null ? null : this.toNumber(row.fixed_points),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }

  async countUnacceptedTasks(
    q: Queryable,
    projectId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_UNACCEPTED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async updateProjectStatus(
    q: Queryable,
    projectId: number,
    status: ProjectStatus,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_STATUS_SQL, [projectId, status, now]);
  }

  async updateProjectStatusAndPausedAt(
    q: Queryable,
    projectId: number,
    status: ProjectStatus,
    pausedAt: Date | null,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL, [
      projectId,
      status,
      pausedAt,
      now,
    ]);
  }

  async listCalendarDays(
    q: Queryable,
  ): Promise<CalendarDayRow[]> {
    const result = await q.query<CalendarDayRow>(LIST_CALENDAR_DAYS_SQL);
    return result.rows;
  }

  async listResumeCandidateTasks(
    q: Queryable,
    projectId: number,
  ): Promise<ResumeCandidateTaskRow[]> {
    const result = await q.query<ResumeCandidateTaskRow>(
      LIST_RESUME_CANDIDATE_TASKS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async updateTaskDates(
    q: Queryable,
    taskId: number,
    startDate: string,
    dueDate: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_DATES_SQL, [taskId, startDate, dueDate, now]);
  }

  async insertTaskChangeLog(
    q: Queryable,
    input: {
      taskId: number;
      actorId: number;
      before: unknown;
      after: unknown;
      reason: string;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_TASK_CHANGE_LOG_SQL, [
      input.taskId,
      input.actorId,
      JSON.stringify(input.before),
      JSON.stringify(input.after),
      input.reason,
      input.now,
    ]);
  }

  async listCancellableTasks(
    q: Queryable,
    projectId: number,
  ): Promise<CancellableTaskRow[]> {
    const result = await q.query<CancellableTaskRow>(
      LIST_CANCELLABLE_TASKS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async updateTaskStatusCancelled(
    q: Queryable,
    taskId: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_STATUS_CANCELLED_SQL, [taskId, now]);
  }

  async insertStatusLog(
    q: Queryable,
    input: {
      projectId: number;
      fromStatus: ProjectStatus;
      toStatus: ProjectStatus;
      reason: string;
      actorId: number;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_PROJECT_STATUS_LOG_SQL, [
      input.projectId,
      input.fromStatus,
      input.toStatus,
      input.reason,
      input.actorId,
      input.now,
    ]);
  }

  async listStatusLogs(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectStatusLogRow[]> {
    const result = await q.query<ProjectStatusLogRow>(
      LIST_PROJECT_STATUS_LOGS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async projectCodeExists(q: Queryable, code: string): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_CODE_EXISTS_SQL, [
      code,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async nextProjectNumber(q: Queryable): Promise<number> {
    const result = await q.query<{ code: string }>(NEXT_PROJECT_CODE_SQL);
    let max = 0;
    for (const row of result.rows) {
      const suffix = Number(row.code.slice(4));
      if (Number.isFinite(suffix) && suffix > max) {
        max = suffix;
      }
    }
    return max + 1;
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
  ): Promise<{ id: number; code: string }> {
    const result = await q.query<{ id: number; code: string }>(
      INSERT_PROJECT_SQL,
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
    return result.rows[0]!;
  }

  async insertProjectMembers(
    q: Queryable,
    projectId: number,
    userIds: number[],
    now: Date,
  ): Promise<void> {
    await q.query(INSERT_PROJECT_MEMBERS_SQL, [projectId, now, userIds]);
  }

  async upsertProjectMember(
    q: Queryable,
    projectId: number,
    userId: number,
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    await q.query(UPSERT_PROJECT_MEMBER_SQL, [
      projectId,
      userId,
      role,
      now,
    ]);
  }

  async findProjectForWrite(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectForWriteRow | null> {
    const result = await q.query<ProjectForWriteRow>(FIND_PROJECT_FOR_WRITE_SQL, [
      projectId,
    ]);
    return result.rows[0] ?? null;
  }

  async updateProject(
    q: Queryable,
    projectId: number,
    data: {
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      deliverables: Array<{ text: string; done: boolean }>;
      pmId: number;
    },
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_SQL, [
      projectId,
      data.name,
      data.description,
      data.difficulty,
      data.priority,
      JSON.stringify(data.deliverables),
      data.pmId,
      now,
    ]);
  }

  async countNonCancelledTasks(q: Queryable, projectId: number): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_NON_CANCELLED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async softDeleteProject(
    q: Queryable,
    projectId: number,
    now: Date,
  ): Promise<void> {
    await q.query(SOFT_DELETE_PROJECT_SQL, [projectId, now]);
  }

  async isActiveUser(q: Queryable, userId: number): Promise<boolean> {
    const result = await q.query<{ active: boolean }>(ACTIVE_USER_SQL, [userId]);
    return result.rows[0]?.active ?? false;
  }

  private formatDate(value: string | Date | null): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }
    return value.toISOString().slice(0, 10);
  }

  private toNumber(value: number | string | null): number {
    if (value === null || value === undefined) {
      return 0;
    }
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
}
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import { addWorkdays, countWorkdays, isWorkday } from './project-workdays';
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from './projects.dto';
import { ProjectsRepository } from './projects.repository';

export interface Actor {
  id: number;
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

  async listMemberOptions(): Promise<{
    items: Array<{ id: number; display_name: string }>;
  }> {
    const candidates =
      await this.repository.listActiveUsersWithProjectView(this.db);
    const items: Array<{ id: number; display_name: string }> = [];

    for (const candidate of candidates) {
      const context = await this.permissionService.getCurrentUserContext(
        candidate.id,
      );
      if (hasPermission(context.permissions, 'project.view')) {
        items.push({
          id: candidate.id,
          display_name: candidate.display_name,
        });
      }
    }

    return { items };
  }

  async listProjectOptions(actor: Actor): Promise<{
    items: Array<{ id: number; code: string; name: string }>;
  }> {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalEdit = hasPermission(context.permissions, 'project.edit');
    const items = await this.repository.listProjectOptions(
      this.db,
      actor.id,
      globalEdit,
    );

    return { items };
  }

  async addMember(
    actor: Actor,
    projectId: number,
    dto: AddProjectMemberBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      await this.assertEligibleMembers(q, [dto.user_id]);

      if (await this.repository.projectMemberExists(q, projectId, dto.user_id)) {
        throw new AppError('CONFLICT_DUPLICATE', '已经是项目成员');
      }

      const now = this.clock.now();
      await this.repository.insertMember(q, {
        projectId,
        userId: dto.user_id,
        role: dto.member_role,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_add',
          targetType: 'project_member',
          targetId: String(projectId),
          after: {
            project_id: projectId,
            user_id: dto.user_id,
            member_role: dto.member_role,
          },
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async removeMember(actor: Actor, projectId: number, userId: number): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.pm_id === userId) {
        throw new AppError('RULE_TASK_STATE_INVALID', '请先转交 PM');
      }

      if (!(await this.repository.projectMemberExists(q, projectId, userId))) {
        throw new AppError('NOT_FOUND', '成员不存在');
      }

      const activeTaskCount = await this.repository.countActiveTasksForMember(
        q,
        projectId,
        userId,
      );
      if (activeTaskCount > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '该成员还有未完成的项目任务',
        );
      }

      await this.repository.deleteMember(q, projectId, userId);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_remove',
          targetType: 'project_member',
          targetId: String(projectId),
          before: {
            project_id: projectId,
            user_id: userId,
          },
        },
        q,
      );
    });
  }

  async listProjectTasks(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectTasks(
      this.db,
      projectId,
      access.show_points,
    );

    return { items };
  }

  async complete(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeCompleteReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '只有进行中的项目可以完成');
      }

      const nonCancelled = await this.repository.countNonCancelledTasks(
        q,
        projectId,
      );
      if (nonCancelled === 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目没有任务，不能完成，只能取消',
        );
      }

      const unaccepted = await this.repository.countUnacceptedTasks(
        q,
        projectId,
      );
      if (unaccepted > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `还有 ${unaccepted} 个任务未验收`,
        );
      }

      const undone = (current.deliverables ?? []).filter(
        (item) => !item.done,
      ).length;
      if (undone > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `交付 DoD 还有 ${undone} 项未勾选`,
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'completed', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'completed',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'completed' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async reopen(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeReopenReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'completed') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已完成的项目可以重开',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'active', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'completed',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'completed' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async pause(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有进行中的项目可以暂停',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'paused',
        now,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'paused',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.pause',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'paused' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async resume(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    let shiftedTaskIds: number[] = [];
    let needsManualAdjust: number[] = [];
    let shiftWorkdays = 0;

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'paused') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已暂停的项目可以恢复',
        );
      }

      if (current.paused_at === null) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '暂停项目缺少暂停时间',
        );
      }

      const now = this.clock.now();
      const pausedDate = this.beijingDate(current.paused_at);
      const nowDate = this.beijingDate(now);
      const calendarMap = await this.loadCalendarMap(q);
      const isWorkdayWithCalendar = this.buildIsWorkday(calendarMap);

      shiftWorkdays = countWorkdays(
        pausedDate,
        nowDate,
        isWorkdayWithCalendar,
      );

      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'active',
        null,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'paused',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      if (shiftWorkdays > 0) {
        const candidates = await this.repository.listResumeCandidateTasks(
          q,
          projectId,
        );

        for (const task of candidates) {
          if (task.is_cross_month) {
            needsManualAdjust.push(task.id);
            continue;
          }

          const newStart = addWorkdays(
            task.start_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const newDue = addWorkdays(
            task.due_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const originalMonth = task.due_date.slice(0, 7);

          if (
            newStart.slice(0, 7) === originalMonth &&
            newDue.slice(0, 7) === originalMonth
          ) {
            await this.repository.updateTaskDates(
              q,
              task.id,
              newStart,
              newDue,
              now,
            );
            await this.repository.insertTaskChangeLog(q, {
              taskId: task.id,
              actorId: actor.id,
              before: { startDate: task.start_date, dueDate: task.due_date },
              after: { startDate: newStart, dueDate: newDue },
              reason: `项目恢复，按暂停 ${shiftWorkdays} 个工作日顺延`,
              now,
            });
            shiftedTaskIds.push(task.id);
          } else {
            needsManualAdjust.push(task.id);
          }
        }
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.resume',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'paused' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      shifted_task_ids: shiftedTaskIds,
      needs_manual_adjust: needsManualAdjust,
      shift_workdays: shiftWorkdays,
    };
  }

  async cancel(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    let cancelledTaskIds: number[] = [];

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active' && current.status !== 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束');
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(
        q,
        projectId,
        'cancelled',
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: current.status,
        toStatus: 'cancelled',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      const cancellableTasks = await this.repository.listCancellableTasks(
        q,
        projectId,
      );
      for (const task of cancellableTasks) {
        await this.repository.updateTaskStatusCancelled(q, task.id, now);
        await this.repository.insertTaskChangeLog(q, {
          taskId: task.id,
          actorId: actor.id,
          before: { status: task.status },
          after: { status: 'cancelled' },
          reason: `项目取消：${normalizedReason}`,
          now,
        });
        cancelledTaskIds.push(task.id);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.cancel',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: current.status },
          after: { status: 'cancelled' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      cancelled_task_ids: cancelledTaskIds,
    };
  }

  async listStatusLogs(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listStatusLogs(this.db, projectId);
    return { items };
  }

  async create(actor: Actor, dto: ProjectCreate) {
    const now = this.clock.now();
    const deliverables = this.normalizeCreateDeliverables(dto.deliverables ?? []);
    const memberIds = Array.from(
      new Set([dto.pm_id, ...(dto.member_ids ?? [])]),
    );

    const project = await this.db.tx(async (q) => {
      await this.assertEligibleMembers(q, memberIds);

      if (dto.code) {
        const code = dto.code.trim();
        if (await this.repository.projectCodeExists(q, code)) {
          throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
        }

        const inserted = await this.repository.insertProject(q, {
          code,
          name: dto.name.trim(),
          description: dto.description ?? '',
          difficulty: dto.difficulty ?? 'M',
          priority: dto.priority ?? 'P2',
          pmId: dto.pm_id,
          deliverables,
          createdBy: actor.id,
          now,
        });

        await this.repository.insertProjectMembers(
          q,
          inserted.id,
          memberIds,
          now,
        );

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.create',
            targetType: 'project',
            targetId: String(inserted.id),
            after: {
              code: inserted.code,
              name: dto.name.trim(),
              pm_id: dto.pm_id,
              members: memberIds,
            },
          },
          q,
        );

        return inserted;
      }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const nextNumber = await this.repository.nextProjectNumber(q);
        const candidate = `PRJ-${String(nextNumber).padStart(3, '0')}`;
        try {
          const inserted = await this.repository.insertProject(q, {
            code: candidate,
            name: dto.name.trim(),
            description: dto.description ?? '',
            difficulty: dto.difficulty ?? 'M',
            priority: dto.priority ?? 'P2',
            pmId: dto.pm_id,
            deliverables,
            createdBy: actor.id,
            now,
          });

          await this.repository.insertProjectMembers(
            q,
            inserted.id,
            memberIds,
            now,
          );

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'project.create',
              targetType: 'project',
              targetId: String(inserted.id),
              after: {
                code: candidate,
                name: dto.name.trim(),
                pm_id: dto.pm_id,
                members: memberIds,
              },
            },
            q,
          );

          return inserted;
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            continue;
          }
          throw error;
        }
      }

      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    });

    return this.get(actor, project.id);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdate) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const now = this.clock.now();
      const before = {
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      let pmChanged = false;
      let newPmId = current.pm_id;
      if (dto.pm_id !== undefined && dto.pm_id !== current.pm_id) {
        pmChanged = true;
        newPmId = dto.pm_id;
        await this.assertEligibleMembers(q, [newPmId]);
        await this.repository.upsertProjectMember(q, id, newPmId, 'member', now);
        await this.repository.upsertProjectMember(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const updated = {
        name: dto.name !== undefined ? dto.name.trim() : current.name,
        description:
          dto.description !== undefined ? dto.description : current.description,
        difficulty:
          dto.difficulty !== undefined ? dto.difficulty : current.difficulty,
        priority: dto.priority !== undefined ? dto.priority : current.priority,
        deliverables:
          dto.deliverables !== undefined ? dto.deliverables : current.deliverables,
        pmId: newPmId,
      };

      await this.repository.updateProject(q, id, updated, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after: { ...updated, pm_id: newPmId },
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
            after: { pm_id: newPmId },
          },
          q,
        );
      }
    });

    return this.get(actor, id);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const nonCancelledTasks = await this.repository.countNonCancelledTasks(
        q,
        id,
      );
      if (nonCancelledTasks > 0) {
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
          before: { status: current.status },
          after: { deleted_at: now },
        },
        q,
      );
    });
  }

  private normalizeCompleteReason(reason?: string): string {
    if (reason === undefined) {
      return '项目完成';
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeReopenReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeStatusReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2 || trimmed.length > 500) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    return trimmed;
  }

  private normalizeCreateDeliverables(
    inputs: string[],
  ): Array<{ text: string; done: boolean }> {
    return inputs
      .map((text) => text.trim())
      .filter((text) => text.length > 0)
      .map((text) => ({ text, done: false }));
  }

  private async assertEligibleMembers(
    q: Queryable,
    userIds: number[],
  ): Promise<void> {
    for (const userId of userIds) {
      const active = await this.repository.isActiveUser(q, userId);
      if (!active) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context = await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private beijingDate(value: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(value);
  }

  private async loadCalendarMap(
    q: Queryable,
  ): Promise<Map<string, string>> {
    const rows = await this.repository.listCalendarDays(q);
    return new Map(rows.map((row) => [row.day, row.kind]));
  }

  private buildIsWorkday(calendarMap: Map<string, string>) {
    return (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind !== undefined) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === '23505'
    );
  }
}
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
<<<END>>>
<<<FILE path="apps/api/test/projects-status-b.spec.ts">>>
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import {
  addWorkdays,
  countWorkdays,
  isWorkday,
} from '../src/modules/projects/project-workdays';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let eAId!: number;
let eBId!: number;

let pActivePauseId!: number;
let pActiveCancelId!: number;
let pPausedShiftId!: number;
let pPausedManualId!: number;
let pPaused422Id!: number;
let pCancelledId!: number;

let tShiftId!: number;
let tManualId!: number;
let tActiveId!: number;
let tAcceptedId!: number;
let periodId!: number;

const EA = 'proj_status_ea';
const EB = 'proj_status_eb';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function injectPost(
  userId: number,
  username: string,
  url: string,
  payload: unknown,
) {
  return fastify.inject({
    method: 'POST',
    url,
    headers: {
      cookie: cookie(userId, username),
      'x-requested-with': 'rdw',
      'content-type': 'application/json',
    },
    payload: JSON.stringify(payload),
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

async function insertTask(opts: {
  projectId: number;
  ownerId: number;
  status: string;
  startDate: string;
  dueDate: string;
  isCrossMonth?: boolean;
}): Promise<number> {
  taskSeq += 1;
  const taskNo = `PRJ-TSK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, is_cross_month, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, 10, 'P2', $5, $6, $7, 1.0, 0, '[]'::jsonb, $8, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      opts.ownerId,
      opts.projectId,
      opts.status,
      opts.startDate,
      opts.dueDate,
      opts.isCrossMonth ?? false,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

function formatDateUtc(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateUtc(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function subtractWorkdays(dateStr: string, n: number): string {
  let cursor = parseDateUtc(dateStr);
  while (n > 0) {
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
    if (isWorkday(formatDateUtc(cursor))) {
      n -= 1;
    }
  }
  return formatDateUtc(cursor);
}

function todayBeijing(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const map = new Map(parts.map((part) => [part.type, part.value]));
  return `${map.get('year')}-${map.get('month')}-${map.get('day')}`;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of ['*', 'project.view']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const pausedDate = subtractWorkdays(todayBeijing(), 3);
  const pausedAt = `${pausedDate}T12:00:00+08:00`;

  const p1 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-PAUSE', '暂停成功项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pActivePauseId = p1.rows[0]!.id;

  const p2 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-CANCEL', '取消活动项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pActiveCancelId = p2.rows[0]!.id;

  const p3 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-SHIFT', '恢复顺延项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPausedShiftId = p3.rows[0]!.id;

  const p4 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-MANUAL', '恢复手动项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPausedManualId = p4.rows[0]!.id;

  const p5 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-P422', '暂停非法项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPaused422Id = p5.rows[0]!.id;

  const p6 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-CANCELLED', '已取消项目', '', 'M', 'P2', 'cancelled', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pCancelledId = p6.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [pActivePauseId, eBId],
  );

  tShiftId = await insertTask({
    projectId: pPausedShiftId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-06',
    dueDate: '2025-01-20',
    isCrossMonth: false,
  });

  tManualId = await insertTask({
    projectId: pPausedManualId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-28',
    dueDate: '2025-01-31',
    isCrossMonth: false,
  });

  tActiveId = await insertTask({
    projectId: pActiveCancelId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-02',
    dueDate: '2025-01-10',
    isCrossMonth: false,
  });

  tAcceptedId = await insertTask({
    projectId: pActiveCancelId,
    ownerId: eAId,
    status: 'accepted',
    startDate: '2025-01-02',
    dueDate: '2025-01-10',
    isCrossMonth: false,
  });
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects status b', () => {
  it('addWorkdays 跨周末顺延', () => {
    expect(addWorkdays('2025-01-10', 3)).toBe('2025-01-15');
  });

  it('addWorkdays n=0 返回原日期', () => {
    expect(addWorkdays('2025-01-06', 0)).toBe('2025-01-06');
  });

  it('addWorkdays 含 calendar 调休', () => {
    const calendarMap = new Map<string, string>([
      ['2025-01-11', 'adjust_work'],
      ['2025-01-13', 'rest'],
    ]);
    const isWorkdayWithCalendar = (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };

    expect(addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)).toBe(
      '2025-01-15',
    );
  });

  it('countWorkdays 跨周末', () => {
    expect(countWorkdays('2025-01-10', '2025-01-14')).toBe(2);
  });

  it('countWorkdays 起止相同为 0', () => {
    expect(countWorkdays('2025-01-06', '2025-01-06')).toBe(0);
  });

  it('countWorkdays 含 calendar 调休', () => {
    const calendarMap = new Map<string, string>([
      ['2025-01-11', 'adjust_work'],
      ['2025-01-13', 'rest'],
    ]);
    const isWorkdayWithCalendar = (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };

    expect(countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)).toBe(
      2,
    );
  });

  it('pause 无 reason 返回 422', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActivePauseId}/pause`,
      {},
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');
  });

  it('pause 成功 status 变为 paused', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActivePauseId}/pause`,
      { reason: '客户项目暂停，等待硬件到位' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string; paused_at: unknown }>();
    expect(body.status).toBe('paused');
    expect(body.paused_at).not.toBeNull();

    const log = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM project_status_log
        WHERE project_id = $1`,
      [pActivePauseId],
    );
    expect(log.rows[0]?.count).toBe(1);
  });

  it('非 active 项目 pause 返回 422', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPaused422Id}/pause`,
      { reason: '暂停非法项目' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('eB 普通成员 pause 返回 403', async () => {
    const res = await injectPost(
      eBId,
      EB,
      `/api/projects/${pActivePauseId}/pause`,
      { reason: '普通成员尝试暂停' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('resume 同月任务 due_date 顺延 3 个工作日', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPausedShiftId}/resume`,
      { reason: '硬件已到位，恢复项目' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      shift_workdays: number;
      shifted_task_ids: number[];
      needs_manual_adjust: number[];
    }>();
    expect(body.shift_workdays).toBe(3);
    expect(body.shifted_task_ids).toContain(tShiftId);
    expect(body.needs_manual_adjust).not.toContain(tShiftId);

    const task = await db.pool.query<{ start_date: string; due_date: string }>(
      `SELECT start_date, due_date
         FROM task
        WHERE id = $1`,
      [tShiftId],
    );
    expect(String(task.rows[0]!.start_date).slice(0, 10)).toBe('2025-01-09');
    expect(String(task.rows[0]!.due_date).slice(0, 10)).toBe('2025-01-23');

    const log = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM task_change_log
        WHERE task_id = $1
          AND type = 'system_adjust'`,
      [tShiftId],
    );
    expect(log.rows[0]?.count).toBe(1);
  });

  it('resume 跨月任务进入 needs_manual_adjust 且日期不变', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPausedManualId}/resume`,
      { reason: '恢复项目但存在跨月任务' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      shift_workdays: number;
      shifted_task_ids: number[];
      needs_manual_adjust: number[];
    }>();
    expect(body.shift_workdays).toBe(3);
    expect(body.needs_manual_adjust).toContain(tManualId);
    expect(body.shifted_task_ids).not.toContain(tManualId);

    const task = await db.pool.query<{ start_date: string; due_date: string }>(
      `SELECT start_date, due_date
         FROM task
        WHERE id = $1`,
      [tManualId],
    );
    expect(String(task.rows[0]!.start_date).slice(0, 10)).toBe('2025-01-28');
    expect(String(task.rows[0]!.due_date).slice(0, 10)).toBe('2025-01-31');
  });

  it('cancel active 任务变 cancelled、accepted 任务不变', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActiveCancelId}/cancel`,
      { reason: '项目终止' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{ cancelled_task_ids: number[] }>();
    expect(body.cancelled_task_ids).toContain(tActiveId);
    expect(body.cancelled_task_ids).not.toContain(tAcceptedId);

    const activeTask = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [tActiveId],
    );
    expect(activeTask.rows[0]!.status).toBe('cancelled');

    const acceptedTask = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [tAcceptedId],
    );
    expect(acceptedTask.rows[0]!.status).toBe('accepted');
  });

  it('已 cancelled 项目再 cancel 返回 422', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pCancelledId}/cancel`,
      { reason: '重复取消' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});
<<<END>>>