# PRJ-06B 第 1 轮 product 原始回复（2026-12-16 02:18:08 北京时间）

# PRJ-06B 前端规格：甘特图 FS 前置设置与手动拖动调整周期

## 1 目标与范围

本任务在 PRJ-06A 已完成的只读甘特图基础上，开放两类交互：

1. **设置/清除 FS 前置与延期**：调用 PRJ-04B 已建好的 `PUT /projects/:id/tasks/:taskId/predecessor` 接口。`can_manage` 且项目 `active` 时，在甘特图下方提供「任务前置关系」列表，每行有「设置前置」链接按钮，用 `el-dialog + el-select` 选前置任务（同项目未取消任务、不含自身），延期 0～5。
2. **手动拖动调整周期**：复用现有周期变更接口，不新增后端接口。拖动后按任务状态三选一：
   - a) 任务处于 `draft` 状态 → 直接 `PATCH /tasks/:id`；
   - b) 否则若 `hasPermission('cycle.adjust')` → 弹「调整周期」弹窗 → `POST /cycle-change/direct-adjust`；
   - c) 否则 → 弹「申请周期变更」弹窗 → `createCycleChangeRequest`。

**不在本任务内**：frappe-gantt 以外的拖线连前置；关键路径；资源平衡；后端接口改动。

**口径（不得改）**：
- 拖拽复用现有周期变更接口，不新增后端接口。
- 可拖拽条件：`props.canManage === true` 且项目 `status === 'active'`；否则 `readonly`。
- 已验收/已取消的任务条不可拖（`custom_class` 加 `gantt-locked`，`on_date_change` 里直接回滚）。
- 防抖：同一任务一次只处理一个拖拽（处理中忽略新的 `on_date_change` 并回滚）。
- 取消弹窗或任一请求失败 → `ElMessage.error(后端 message)` 并重新拉取甘特数据回滚条位置。
- 成功 → `ElMessage.success` 并重新拉取。
- 周期变更原因 trim 后少于 20 字时确认按钮禁用并提示还需 N 字（路径 b/c 的弹窗）；直接 PATCH 的路径 a 不需要原因。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/views/projects/ProjectGantt.vue` | 修改 | 接入拖拽回调、锁定样式、弹窗挂载、甘特图下方「任务前置关系」列表 |
| `apps/web/src/views/projects/ProjectGantt.spec.ts` | 修改 | 追加拖拽与前置列表相关用例 |
| `apps/web/src/views/projects/GanttAdjustDialog.vue` | 新建 | 周期调整/申请弹窗（b/c 两条路径共用） |
| `apps/web/src/views/projects/GanttAdjustDialog.spec.ts` | 新建 | 弹窗组件测试 |
| `apps/web/src/views/projects/GanttPredecessorDialog.vue` | 新建 | FS 前置设置弹窗 |
| `apps/web/src/views/projects/GanttPredecessorDialog.spec.ts` | 新建 | 前置弹窗组件测试 |
| `apps/web/src/views/projects/gantt-mapping.ts` | 修改 | 只追加纯函数（日期转换、锁定判断） |
| `apps/web/src/views/projects/gantt-mapping.spec.ts` | 修改 | 只追加用例 |
| `apps/web/src/api/projects.ts` | 修改 | 只追加 `setTaskPredecessor` / `clearTaskPredecessor` |
| `apps/web/src/api/cycle-change.ts` | 修改 | 只追加 `directAdjustCycle` 函数，不改已有 |
| `apps/web/src/api/tasks.ts` | 修改 | 只追加 `updateTaskDates`（已有函数中无可用者） |

**明确不准动**：后端所有文件、`apps/web/src/router/modules/rdw.ts`、`apps/web/src/views/projects/ProjectDetailView.vue`、`apps/web/src/views/projects/ProjectListView.vue`、`apps/web/src/api/client.ts`、`apps/web/src/utils/confirm.ts`。

## 3 现有代码原文摘录

### 3.1 周期变更接口（后端控制器原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.controller.ts`

```typescript
@Controller('cycle-change')
export class CycleChangeController {
  constructor(private readonly cycleChangeService: CycleChangeService) {}

  @Post('requests')
  @RequirePerm('task.create')
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateCycleChangeSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.createRequest(request.user, body);
  }

  @Post('direct-adjust')
  @RequirePerm('cycle.adjust')
  @HttpCode(200)
  directAdjust(
    @Body(new ZodValidationPipe(DirectAdjustSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.directAdjust(request.user, body);
  }
}
```

### 3.2 周期变更 DTO（后端原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.dto.ts`

```typescript
export const CreateCycleChangeSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});

export const DirectAdjustSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});
```

### 3.3 前端 cycle-change API（原文）

出处：`apps/web/src/api/cycle-change.ts`

```typescript
export function createCycleChangeRequest(
  taskId: string,
  payload: {
    reason: string;
    newStartDate?: string;
    newDueDate?: string;
    newPlanDays?: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/requests', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      ...(payload.newStartDate ? { newStartDate: payload.newStartDate } : {}),
      ...(payload.newDueDate ? { newDueDate: payload.newDueDate } : {}),
      ...(payload.newPlanDays !== undefined
        ? { newPlanDays: payload.newPlanDays }
        : {}),
    },
  }).then(toRequest);
}
```

### 3.4 任务更新接口（后端原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
private assertLockedFields(existing: TaskRecord, dto: UpdateTaskDto): void {
  if (existing.status === 'draft') {
    return;
  }

  const lockedFields = [
    'start_date',
    'due_date',
    'plan_days',
    'is_cross_month',
    'month_allocs',
  ] as const;

  const hasLockedField = lockedFields.some(
    (field) => dto[field] !== undefined,
  );
  if (hasLockedField) {
    throw new AppError(
      'RULE_TASK_STATE_INVALID',
      '任务生效后开发周期字段已锁定，请通过周期变更调整',
    );
  }
}
```

**关键结论**：`PATCH /tasks/:id` 允许修改 `start_date` / `due_date` 的唯一状态是 **`draft`**。路径 a) 的判定条件是 **`task.status === 'draft'`**。

### 3.5 任务更新 DTO（后端原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.dto.ts`

```typescript
export const UpdateTaskDtoSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    progress: z.number().int().min(0).max(100).optional(),
    dod: z.array(dodItemSchema).optional(),
    project_id: z.number().int().positive().nullable().optional(),
    owner_id: z.number().int().positive().optional(),
    start_date: dateStringSchema.optional(),
    due_date: dateStringSchema.optional(),
    plan_days: planDaysSchema.optional(),
    is_cross_month: z.boolean().optional(),
    month_allocs: z.array(monthAllocItemSchema).optional(),
  })
```

### 3.6 前端 client 的 patch 函数（原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}
```

### 3.7 前端 client 的 put 函数（原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}
```

### 3.8 前端 tasks API 现有函数（原文）

出处：`apps/web/src/api/tasks.ts`

```typescript
export async function getTaskDetail(id: string): Promise<TaskDetail> {
  const row = await get<TaskDetailApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTaskDetail(row);
}
```

**注意**：`apps/web/src/api/tasks.ts` 中**没有**现成的 `updateTaskDates` 函数。需要新增。

### 3.9 确认弹窗工具（原文）

出处：`apps/web/src/utils/confirm.ts`

```typescript
export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, false);
}
```

### 3.10 「更多」下拉菜单写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 546–552 行

```vue
<el-dropdown
  v-if="hasMoreActions"
  trigger="click"
  @command="handleCommand"
>
  <el-button size="small" :icon="MoreFilled">更多</el-button>
  <template #dropdown>
    <el-dropdown-menu>
      <el-dropdown-item v-if="canProgress" command="progress">
        更新进度
      </el-dropdown-item>
      <el-dropdown-item v-if="canBlock" command="block">
        标记阻塞
      </el-dropdown-item>
      <el-dropdown-item v-if="canCancel" command="cancel" divided>
        <span class="td-danger-item">取消任务</span>
      </el-dropdown-item>
    </el-dropdown-menu>
  </template>
</el-dropdown>
```

### 3.11 右侧属性面板写法（原文）

出处：`apps/web/src/views/support/SupportDetailView.vue`

```vue
<aside class="support-detail-aside">
  <section class="plane-card">
    <h2>属性</h2>
    <dl class="property-list">
      <div>
        <dt>状态</dt>
        <dd>
          <ElTag :type="statusMeta.type" effect="light">
            {{ statusMeta.label }}
          </ElTag>
        </dd>
      </div>
    </dl>
  </section>
</aside>
```

### 3.12 详情页布局写法（原文）

出处：`apps/web/src/views/support/SupportDetailView.vue`

```vue
<div class="support-detail-grid">
  <div class="support-detail-main">
    <!-- 左正文 -->
  </div>
  <aside class="support-detail-aside">
    <!-- 右侧属性 -->
  </aside>
</div>
```

### 3.13 el-dialog + el-form 写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```vue
<el-dialog
  v-model="cancelModalVisible"
  title="取消任务"
  width="420px"
  append-to-body
>
  <el-form class="td-dialog-form" label-position="top">
    <el-form-item label="取消原因（选填）">
      <el-input
        v-model="cancelReason"
        type="textarea"
        :rows="3"
        placeholder="可填写取消原因"
      />
    </el-form-item>
  </el-form>
  <template #footer>
    <el-button size="small" @click="cancelModalVisible = false">
      返回
    </el-button>
    <el-button
      size="small"
      type="danger"
      :loading="cancelSubmitting"
      @click="confirmCancel"
    >
      取消任务
    </el-button>
  </template>
</el-dialog>
```

### 3.14 权限判断写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue` 第 23 行

```typescript
const { hasPermission } = usePermission();
```

出处：`apps/web/src/views/support/SupportDetailView.vue`

```typescript
import { usePermission } from '../../composables/usePermission';

const { hasPermission } = usePermission();
```

**注意**：本任务统一使用 `usePermission()` 返回的 `hasPermission`，不用 `sessionStore.hasPermission`。

### 3.15 错误消息提取写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```typescript
function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}
```

### 3.16 甘特数据接口响应（PRJ-04B 原文）

出处：`docs/specs/PRJ-04B.md` 第 4.2 节

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active"
  },
  "can_manage": true,
  "tasks": [
    {
      "id": 100,
      "task_no": "T-001",
      "title": "实现登录接口",
      "owner_id": 10,
      "owner_name": "张三",
      "status": "active",
      "progress": 50,
      "start_date": "2025-01-01",
      "due_date": "2025-01-15",
      "predecessor_task_id": null,
      "predecessor_lag_days": 0
    }
  ]
}
```

### 3.17 前置设置接口（PRJ-04B 原文）

出处：`docs/specs/PRJ-04B.md` 第 4.1 节

- **路径**：`/api/projects/:id/tasks/:taskId/predecessor`
- **方法**：PUT
- **请求体**：

```json
{
  "predecessor_task_id": 100,
  "lag_days": 2
}
```

- **响应 200**：

```json
{
  "task_id": 101,
  "predecessor_task_id": 100,
  "predecessor_lag_days": 2
}
```

### 3.18 前端周期变更原因字数规则（原文）

出处：`apps/web/AGENTS.md` 第 4 节

```
证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
```

**本任务执行口径**：路径 b/c 的弹窗中，原因 `trim()` 后少于 20 字时确认按钮禁用，并在输入框下方显示「还需 N 字」（N = 20 - 当前 trim 后字数）。路径 a 直接 PATCH 不需要原因。

## 4 接口与数据定义

### 4.1 前端 API 函数签名（新增）

#### 4.1.1 `apps/web/src/api/tasks.ts` 追加

```typescript
export function updateTaskDates(
  id: string,
  payload: { startDate: string; dueDate: string },
): Promise<Task> {
  return patch<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`, {
    body: {
      start_date: payload.startDate,
      due_date: payload.dueDate,
    },
  }).then(toTask);
}
```

#### 4.1.2 `apps/web/src/api/cycle-change.ts` 追加

```typescript
export function directAdjustCycle(
  taskId: string,
  payload: {
    reason: string;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/direct-adjust', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      newStartDate: payload.newStartDate,
      newDueDate: payload.newDueDate,
      newPlanDays: payload.newPlanDays,
    },
  }).then(toRequest);
}
```

#### 4.1.3 `apps/web/src/api/projects.ts` 追加

```typescript
export interface SetPredecessorResult {
  taskId: number;
  predecessorTaskId: number | null;
  predecessorLagDays: number;
}

interface SetPredecessorApiRow {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export function setTaskPredecessor(
  projectId: string,
  taskId: string,
  predecessorTaskId: number,
  lagDays: number,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: predecessorTaskId,
        lag_days: lagDays,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export function clearTaskPredecessor(
  projectId: string,
  taskId: string,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: null,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}
```

### 4.2 错误码与中文文案

| 错误码 | HTTP 状态 | 中文文案 | 触发场景 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | 日期格式不对、lag_days 不在 0～5、reason 为空 |
| `VALIDATION_FAILED` | 400 | 不能把自己设为前置 | `predecessor_task_id === taskId` |
| `VALIDATION_FAILED` | 400 | 前置任务必须是本项目未取消的任务 | 前置任务不存在/不属于本项目/已取消 |
| `VALIDATION_FAILED` | 400 | 前置关系不能成环 | 沿前置链遇到当前任务 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 无 `cycle.adjust` 权限调 direct-adjust；无 `project.view` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在/已软删/不可见 |
| `NOT_FOUND` | 404 | 任务不存在 | 任务不存在或不属于该项目 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目不是进行中 | 项目 status 不是 active |
| `RULE_TASK_STATE_INVALID` | 422 | 任务生效后开发周期字段已锁定，请通过周期变更调整 | 非 draft 任务直接 PATCH 日期 |

### 4.3 日期转换（frappe-gantt 1.4.0 语义）

frappe-gantt 1.4.0 的 `on_date_change(task, start, end)` 回调中：
- `start` 是 `Date` 对象，表示任务条的新开始日期（**包含日**）。
- `end` 是 `Date` 对象，表示任务条的新结束日期（**排他日**，即实际截止日 = `end - 1 天`）。

**转换规则**：
- `newStartDate = formatGanttDate(start)`（`YYYY-MM-DD`）
- `newDueDate = ganttEndToDueDate(end)`（`YYYY-MM-DD`）

**算例 1**：
- 输入：`start = new Date('2025-03-01T00:00:00+08:00')`，`end = new Date('2025-03-11T00:00:00+08:00')`
- 输出：`newStartDate = '2025-03-01'`，`newDueDate = '2025-03-10'`

**算例 2**：
- 输入：`start = new Date('2025-01-16T00:00:00+08:00')`，`end = new Date('2025-01-21T00:00:00+08:00')`
- 输出：`newStartDate = '2025-01-16'`，`newDueDate = '2025-01-20'`

### 4.4 纯函数（gantt-mapping.ts 追加）

```typescript
/** 把 Date 转成 YYYY-MM-DD（按本地时区 Asia/Shanghai）。 */
export function formatGanttDate(date: Date): string;

/** 把 frappe-gantt 的排他 end 转成包含日 dueDate。 */
export function ganttEndToDueDate(end: Date): string;

/** 判断任务条是否锁定（已验收/已取消）。 */
export function isGanttTaskLocked(status: string): boolean;

/** 判断任务是否可直接 PATCH 日期（仅 draft）。 */
export function canDirectPatchDates(status: string): boolean;
```

## 5 页面结构与交互

### 5.1 ProjectGantt.vue 页面结构

```
<section class="project-gantt">
  <header class="project-gantt-head">
    <div>
      <h1>{{ project.name }} · 甘特图</h1>
      <p class="project-gantt-subtitle">{{ project.code }} · {{ statusLabel }}</p>
    </div>
  </header>

  <el-skeleton v-if="loading" :rows="6" animated />
  <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
    <template #extra>
      <el-button type="primary" @click="load">重试</el-button>
    </template>
  </el-result>
  <el-empty v-else-if="tasks.length === 0" description="暂无任务数据" />

  <template v-else>
    <div class="project-gantt-grid">
      <div class="project-gantt-main">
        <div ref="ganttContainer" class="gantt-container"></div>

        <!-- 任务前置关系列表（甘特图下方） -->
        <section class="plane-card project-gantt-predecessors">
          <h2>任务前置关系</h2>
          <el-table :data="tasks" size="small">
            <el-table-column prop="taskNo" label="任务" min-width="120" />
            <el-table-column label="前置任务" min-width="160">
              <template #default="{ row }">
                {{ predecessorLabel(row) }}
              </template>
            </el-table-column>
            <el-table-column label="前置延期" min-width="90">
              <template #default="{ row }">
                {{ row.predecessorLagDays ?? 0 }} 天
              </template>
            </el-table-column>
            <el-table-column label="操作" width="110">
              <template #default="{ row }">
                <el-button
                  v-if="canManagePredecessor"
                  link
                  type="primary"
                  size="small"
                  @click="openPredecessorDialog(row)"
                >
                  设置前置
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </section>
      </div>

      <aside class="project-gantt-aside">
        <section class="plane-card">
          <h2>属性</h2>
          <dl class="property-list">
            <div>
              <dt>项目状态</dt>
              <dd><el-tag :type="statusTagType">{{ statusLabel }}</el-tag></dd>
            </div>
            <div>
              <dt>任务数</dt>
              <dd>{{ tasks.length }}</dd>
            </div>
            <div>
              <dt>可拖拽</dt>
              <dd>{{ canDrag ? '是' : '否' }}</dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  </template>

  <GanttAdjustDialog
    v-model="adjustDialogVisible"
    :task="adjustTask"
    :mode="adjustMode"
    :new-start-date="adjustNewStartDate"
    :new-due-date="adjustNewDueDate"
    @confirm="handleAdjustConfirm"
    @cancel="handleAdjustCancel"
  />

  <GanttPredecessorDialog
    v-model="predecessorDialogVisible"
    :project-id="projectId"
    :task="predecessorTask"
    :tasks="tasks"
    @saved="handlePredecessorSaved"
  />
</section>
```

### 5.2 拖拽交互流程

**输入输出示例 1（路径 a：draft 任务直接 PATCH）**：
- 用户操作：拖动一个 `status === 'draft'` 的任务条，从 2025-03-01～2025-03-10 拖到 2025-03-05～2025-03-14。
- 界面结果：`on_date_change` 触发 → 转换日期 → 调用 `updateTaskDates(taskId, { startDate: '2025-03-05', dueDate: '2025-03-14' })` → 成功 → `ElMessage.success('周期已更新')` → 重新拉取甘特数据。

**输入输出示例 2（路径 b：有 cycle.adjust 权限弹调整弹窗）**：
- 用户操作：拖动一个 `status === 'active'` 的任务条。
- 界面结果：`on_date_change` 触发 → 弹 `GanttAdjustDialog`，标题「调整周期」，显示任务名、原周期→新周期、原因输入框 → 用户填原因（trim 后 ≥20 字）→ 点「确认调整」→ 调用 `directAdjustCycle` → 成功 → `ElMessage.success('周期已调整')` → 重新拉取。

**输入输出示例 3（路径 c：无 cycle.adjust 权限弹申请弹窗）**：
- 用户操作：拖动一个 `status === 'active'` 的任务条。
- 界面结果：`on_date_change` 触发 → 弹 `GanttAdjustDialog`，标题「申请周期变更」，显示任务名、原周期→新周期、原因输入框 → 用户填原因（trim 后 ≥20 字）→ 点「提交申请」→ 调用 `createCycleChangeRequest` → 成功 → `ElMessage.success('已提交周期变更申请，审批通过后生效')` → 重新拉取。

**输入输出示例 4（取消弹窗回滚）**：
- 用户操作：拖动任务条 → 弹窗出现 → 点「取消」或关闭弹窗。
- 界面结果：弹窗关闭 → 重新拉取甘特数据 → 任务条回到原位置。

**输入输出示例 5（请求失败回滚）**：
- 用户操作：拖动任务条 → 弹窗出现 → 填原因 → 点确认 → 后端返回 422。
- 界面结果：`ElMessage.error(后端 message)` → 重新拉取甘特数据 → 任务条回到原位置。

**输入输出示例 6（已验收任务拖动回滚）**：
- 用户操作：尝试拖动 `status === 'accepted'` 的任务条。
- 界面结果：任务条有 `gantt-locked` class，拖动后 `on_date_change` 触发 → 检测到锁定 → 直接重新拉取甘特数据回滚 → 不发任何请求。

**输入输出示例 7（防抖）**：
- 用户操作：快速连续拖动同一任务两次。
- 界面结果：第一次拖动进入处理中状态 → 第二次 `on_date_change` 触发 → 检测到该任务正在处理中 → 忽略并回滚 → 只有第一次的请求发出。

### 5.3 前置设置交互流程

**入口**：甘特图下方「任务前置关系」列表，每行「设置前置」链接按钮。`canManage && project.status === 'active'` 时显示。

**输入输出示例 8（设置前置）**：
- 用户操作：点击任务行「设置前置」→ 弹 `GanttPredecessorDialog` → 在 `el-select` 中选择前置任务（同项目未取消任务、不含自身）→ 选择延期天数（0～5）→ 点「保存」。
- 界面结果：调用 `setTaskPredecessor` → 成功 → `ElMessage.success('前置已设置')` → 关闭弹窗 → 重新拉取甘特数据。

**输入输出示例 9（清除前置）**：
- 用户操作：点击任务行「设置前置」→ 弹窗中前置任务已选中 → 点「清除前置」。
- 界面结果：调用 `clearTaskPredecessor` → 成功 → `ElMessage.success('前置已清除')` → 关闭弹窗 → 重新拉取甘特数据。

**输入输出示例 10（前置设置失败）**：
- 用户操作：选择了一个会成环的前置任务 → 点「保存」。
- 界面结果：`ElMessage.error('前置关系不能成环')` → 弹窗保持打开 → 不重新拉取。

### 5.4 GanttAdjustDialog.vue 结构

```vue
<el-dialog
  :model-value="modelValue"
  :title="mode === 'adjust' ? '调整周期' : '申请周期变更'"
  width="480px"
  append-to-body
  @update:model-value="handleClose"
>
  <div class="gantt-adjust-info">
    <p><strong>任务：</strong>{{ task?.title }}</p>
    <p><strong>原周期：</strong>{{ task?.startDate }} ~ {{ task?.dueDate }}</p>
    <p><strong>新周期：</strong>{{ newStartDate }} ~ {{ newDueDate }}</p>
  </div>
  <el-form label-position="top">
    <el-form-item label="原因">
      <el-input
        v-model="reason"
        type="textarea"
        :rows="3"
        maxlength="2000"
        placeholder="请填写调整原因（至少 20 字）"
      />
    </el-form-item>
  </el-form>
  <p v-if="reasonRemaining > 0" class="gantt-dialog-hint">
    还需 {{ reasonRemaining }} 字
  </p>
  <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
  <template #footer>
    <el-button size="small" @click="handleClose">取消</el-button>
    <el-button
      size="small"
      type="primary"
      :loading="submitting"
      :disabled="reasonRemaining > 0"
      @click="handleConfirm"
    >
      {{ mode === 'adjust' ? '确认调整' : '提交申请' }}
    </el-button>
  </template>
</el-dialog>
```

**原因字数逻辑**：
- `reasonRemaining = Math.max(0, 20 - reason.trim().length)`
- `reasonRemaining > 0` 时确认按钮禁用，显示「还需 N 字」。
- `reasonRemaining === 0` 时确认按钮可用。

### 5.5 GanttPredecessorDialog.vue 结构

```vue
<el-dialog
  :model-value="modelValue"
  title="设置前置任务"
  width="480px"
  append-to-body
  @update:model-value="handleClose"
>
  <el-form label-position="top">
    <el-form-item label="前置任务">
      <el-select
        v-model="predecessorTaskId"
        placeholder="选择前置任务（可选）"
        clearable
        style="width: 100%"
      >
        <el-option
          v-for="option in availableTasks"
          :key="option.id"
          :label="`${option.taskNo} · ${option.title}`"
          :value="option.id"
        />
      </el-select>
    </el-form-item>
    <el-form-item v-if="predecessorTaskId" label="延期天数（0-5）">
      <el-input-number
        v-model="lagDays"
        :min="0"
        :max="5"
        :step="1"
        step-strictly
      />
    </el-form-item>
  </el-form>
  <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
  <template #footer>
    <el-button
      v-if="task?.predecessorTaskId"
      size="small"
      type="danger"
      @click="handleClear"
    >
      清除前置
    </el-button>
    <el-button size="small" @click="handleClose">取消</el-button>
    <el-button
      size="small"
      type="primary"
      :loading="submitting"
      :disabled="!predecessorTaskId"
      @click="handleSave"
    >
      保存
    </el-button>
  </template>
</el-dialog>
```

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | project.view | can_manage | 可拖拽 | 路径 a（draft 直接 PATCH） | 路径 b（direct-adjust） | 路径 c（申请） | 设置前置 |
|---|---|---|---|---|---|---|---|
| 销售 | 无 | — | 否（403 页） | 否 | 否 | 否 | 否 |
| 工程师 eA（P1 PM） | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| 工程师 eB（P1 member） | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 工程师 eB（P1 observer） | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 工程师 eD（非成员） | 有 | false | 否（404） | 否 | 否 | 否 | 否 |
| 组长 | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 经理 | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| BOSS | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| 本项目 PM | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |

**说明**：
- `canDrag = props.canManage && project.status === 'active'`。
- 路径 a 的判定：`task.status === 'draft'`（后端 `assertLockedFields` 只放行 draft）。
- 路径 b 的判定：`hasPermission('cycle.adjust')`（来自 `usePermission()`）。
- 路径 c 的判定：无 `cycle.adjust` 权限。
- 设置前置入口显示条件：`canManage && project.status === 'active'`。

### 6.2 边界情况

| 场景 | 处理 |
|---|---|
| 项目 status 不是 active | `readonly = true`，不触发拖拽 |
| 任务 status 是 accepted/cancelled | `custom_class` 加 `gantt-locked`，`on_date_change` 直接回滚不发请求 |
| 拖动后日期与原值相同 | 忽略，不弹窗不发请求 |
| 同一任务处理中再次拖动 | 忽略并回滚 |
| 弹窗取消/关闭 | 重新拉取甘特数据回滚 |
| 请求失败 | `ElMessage.error(后端 message)` + 重新拉取 |
| 前置任务列表为空 | `el-select` 显示空，保存按钮禁用 |
| 前置任务选择自身 | 前端过滤掉自身，不显示在选项中 |
| 前置任务已取消 | 前端过滤掉 cancelled 任务 |
| 清除前置 | 调用 `clearTaskPredecessor`，`predecessor_task_id: null` |
| 原因 trim 后少于 20 字 | 确认按钮禁用，显示「还需 N 字」 |
| 原因超过 2000 字 | `maxlength="2000"` 限制 |

## 7 必须新增的测试用例清单

### 7.1 `apps/web/src/views/projects/gantt-mapping.spec.ts` 追加

```typescript
describe('formatGanttDate', () => {
  it('把 Date 转成 YYYY-MM-DD', () => {
    // 输入 new Date('2025-03-01T00:00:00+08:00')
    // 断言 '2025-03-01'
  });
});

describe('ganttEndToDueDate', () => {
  it('把排他 end 转成包含日 dueDate', () => {
    // 输入 new Date('2025-03-11T00:00:00+08:00')
    // 断言 '2025-03-10'
  });
});

describe('isGanttTaskLocked', () => {
  it('accepted 返回 true', () => {
    // 断言 isGanttTaskLocked('accepted') === true
  });
  it('cancelled 返回 true', () => {
    // 断言 isGanttTaskLocked('cancelled') === true
  });
  it('active 返回 false', () => {
    // 断言 isGanttTaskLocked('active') === false
  });
});

describe('canDirectPatchDates', () => {
  it('draft 返回 true', () => {
    // 断言 canDirectPatchDates('draft') === true
  });
  it('todo 返回 false', () => {
    // 断言 canDirectPatchDates('todo') === false
  });
  it('active 返回 false', () => {
    // 断言 canDirectPatchDates('active') === false
  });
});
```

### 7.2 `apps/web/src/views/projects/ProjectGantt.spec.ts` 追加

```typescript
describe('ProjectGantt 拖拽', () => {
  it('draft 任务拖动直接 PATCH 日期', async () => {
    // mock frappe-gantt 捕获 on_date_change 回调
    // 前置数据：canManage=true, project.status='active', task.status='draft'
    // 触发 on_date_change(task, new Date('2025-03-05'), new Date('2025-03-15'))
    // 断言 updateTaskDates 被调用，参数 { startDate: '2025-03-05', dueDate: '2025-03-14' }
    // 断言 ElMessage.success 被调用
    // 断言 load 被调用（重新拉取）
  });

  it('active 任务拖动且有 cycle.adjust 权限弹调整弹窗', async () => {
    // mock usePermission 的 hasPermission 返回 true（cycle.adjust）
    // 前置数据：canManage=true, project.status='active', task.status='active'
    // 触发 on_date_change
    // 断言 GanttAdjustDialog 显示，mode='adjust'
  });

  it('active 任务拖动且无 cycle.adjust 权限弹申请弹窗', async () => {
    // mock usePermission 的 hasPermission 返回 false（cycle.adjust）
    // 前置数据：canManage=true, project.status='active', task.status='active'
    // 触发 on_date_change
    // 断言 GanttAdjustDialog 显示，mode='request'
  });

  it('取消弹窗回滚（重新拉取被调用）', async () => {
    // 触发 on_date_change → 弹窗出现 → 触发 cancel 事件
    // 断言 load 被调用
    // 断言没有发任何 PATCH/POST 请求
  });

  it('请求失败回滚', async () => {
    // mock updateTaskDates 抛 ApiError
    // 触发 on_date_change → 弹窗确认
    // 断言 ElMessage.error 被调用
    // 断言 load 被调用
  });

  it('无权限时 readonly true', async () => {
    // 前置数据：canManage=false
    // 断言 frappe-gantt 初始化参数 readonly === true
  });

  it('已验收任务拖动回滚不发请求', async () => {
    // 前置数据：task.status='accepted'
    // 断言 custom_class 包含 gantt-locked
    // 触发 on_date_change
    // 断言 load 被调用
    // 断言没有发任何 PATCH/POST 请求
  });

  it('同一任务处理中忽略新拖拽', async () => {
    // 触发第一次 on_date_change（进入处理中）
    // 立即触发第二次 on_date_change
    // 断言只有第一次的请求发出
  });
});

describe('ProjectGantt 前置设置', () => {
  it('canManage 且 active 时显示设置前置按钮', async () => {
    // 前置数据：canManage=true, project.status='active'
    // 断言「任务前置关系」表格中每行有「设置前置」按钮
  });

  it('canManage=false 时不显示设置前置按钮', async () => {
    // 前置数据：canManage=false
    // 断言「任务前置关系」表格中无「设置前置」按钮
  });

  it('项目非 active 时不显示设置前置按钮', async () => {
    // 前置数据：canManage=true, project.status='paused'
    // 断言「任务前置关系」表格中无「设置前置」按钮
  });
});
```

### 7.3 `apps/web/src/views/projects/GanttAdjustDialog.spec.ts` 新建

```typescript
describe('GanttAdjustDialog', () => {
  it('mode=adjust 时标题为调整周期', () => {
    // mount 组件，props: mode='adjust'
    // 断言标题文本为「调整周期」
  });

  it('mode=request 时标题为申请周期变更', () => {
    // mount 组件，props: mode='request'
    // 断言标题文本为「申请周期变更」
  });

  it('原因少于 20 字时确认按钮禁用并显示还需 N 字', () => {
    // mount 组件，reason='测试原因'
    // 断言确认按钮 disabled
    // 断言显示「还需 16 字」
  });

  it('原因达到 20 字时确认按钮可用', () => {
    // mount 组件，reason='这是一段足够长的周期变更原因说明文字'
    // 断言确认按钮非 disabled
  });

  it('点击确认触发 confirm 事件', async () => {
    // mount 组件，填 20 字以上原因，点击确认
    // 断言 emit('confirm', { reason: '...' })
  });

  it('点击取消触发 cancel 事件', async () => {
    // mount 组件，点击取消
    // 断言 emit('cancel')
  });
});
```

### 7.4 `apps/web/src/views/projects/GanttPredecessorDialog.spec.ts` 新建

```typescript
describe('GanttPredecessorDialog', () => {
  it('前置任务列表不含自身', () => {
    // mount 组件，task.id=1，tasks=[{id:1}, {id:2}]
    // 断言 el-select 选项中只有 id=2
  });

  it('前置任务列表不含已取消任务', () => {
    // mount 组件，tasks=[{id:2, status:'cancelled'}, {id:3, status:'active'}]
    // 断言 el-select 选项中只有 id=3
  });

  it('未选前置任务时保存按钮禁用', () => {
    // mount 组件，predecessorTaskId=null
    // 断言保存按钮 disabled
  });

  it('选择前置任务后保存按钮可用', async () => {
    // mount 组件，选择前置任务
    // 断言保存按钮非 disabled
  });

  it('点击保存触发 saved 事件', async () => {
    // mount 组件，选择前置任务，点击保存
    // 断言 emit('saved', { predecessorTaskId: 2, lagDays: 0 })
  });

  it('已有前置时显示清除按钮', () => {
    // mount 组件，task.predecessorTaskId=2
    // 断言清除按钮存在
  });

  it('点击清除触发 cleared 事件', async () => {
    // mount 组件，task.predecessorTaskId=2，点击清除
    // 断言 emit('cleared')
  });
});
```

## 8 明确不准动的地方

1. **后端所有文件**：`apps/api/` 下所有文件，包括 `cycle-change.controller.ts`、`cycle-change.dto.ts`、`tasks-crud.service.ts`、`tasks-crud.dto.ts`、`projects.controller.ts`、`projects.service.ts` 等。
2. **`apps/web/src/router/modules/rdw.ts`**：不新增、不修改路由。
3. **`apps/web/src/views/projects/ProjectDetailView.vue`**：不修改。
4. **`apps/web/src/views/projects/ProjectListView.vue`**：不修改。
5. **`apps/web/src/api/client.ts`**：不修改。
6. **`apps/web/src/utils/confirm.ts`**：不修改。
7. **`apps/web/src/api/cycle-change.ts` 已有函数**：`createCycleChangeRequest`、`getCycleChangeRequests` 不得修改，只追加 `directAdjustCycle`。
8. **`apps/web/src/api/tasks.ts` 已有函数**：不得修改，只追加 `updateTaskDates`。
9. **`apps/web/src/views/projects/gantt-mapping.ts` 已有函数**：不得修改，只追加新纯函数。
10. **`apps/web/src/views/projects/gantt-mapping.spec.ts` 已有用例**：不得删除、不得修改，只追加新用例。
11. **`apps/web/src/views/projects/ProjectGantt.spec.ts` 已有用例**：不得删除、不得修改，只追加新用例。
12. **frappe-gantt 版本**：固定 1.4.0，不升级。
13. **不做**：关键路径、资源平衡、拖线连前置。

## 9 DoD

1. `apps/web/src/views/projects/ProjectGantt.vue` 中：
   - `on_date_change` 回调已接入，按任务状态三选一处理。
   - `readonly` 条件为 `!(props.canManage && project.status === 'active')`。
   - 已验收/已取消任务条 `custom_class` 包含 `gantt-locked`。
   - 防抖逻辑存在：同一任务处理中忽略新拖拽并回滚。
   - 取消弹窗或请求失败 → `ElMessage.error` + 重新拉取。
   - 成功 → `ElMessage.success` + 重新拉取。
   - 甘特图下方有「任务前置关系」`el-table`，列：任务、前置任务、前置延期、操作。
   - 「设置前置」按钮在 `canManage && active` 时显示。
2. `apps/web/src/views/projects/GanttAdjustDialog.vue` 存在：
   - 标题根据 mode 显示「调整周期」或「申请周期变更」。
   - 显示任务名、原周期→新周期、原因输入框。
   - 原因 trim 后少于 20 字时确认按钮禁用并显示「还需 N 字」。
   - 确认按钮文案根据 mode 显示「确认调整」或「提交申请」。
3. `apps/web/src/views/projects/GanttPredecessorDialog.vue` 存在：
   - `el-select` 选前置任务（同项目未取消任务、不含自身）。
   - 延期 0～5（`el-input-number`）。
   - 已有前置时显示「清除前置」按钮。
   - 未选前置时保存按钮禁用。
4. `apps/web/src/views/projects/gantt-mapping.ts` 追加 4 个纯函数：`formatGanttDate`、`ganttEndToDueDate`、`isGanttTaskLocked`、`canDirectPatchDates`。
5. `apps/web/src/api/projects.ts` 追加 `setTaskPredecessor`、`clearTaskPredecessor`。
6. `apps/web/src/api/cycle-change.ts` 追加 `directAdjustCycle`，已有函数未修改。
7. `apps/web/src/api/tasks.ts` 追加 `updateTaskDates`，已有函数未修改。
8. 第 7 节列出的所有测试用例存在且通过。
9. 没有修改第 8 节列出的任何不准动的文件。
10. 没有使用 `any`、`@ts-ignore`、`v-html`。
11. 没有使用 `window.prompt`、`window.confirm`、`window.alert`、`ElMessageBox.prompt`。
12. 所有 HTTP 请求只经过 `apps/web/src/api/*.ts` 的 `get/post/patch/put/del`。
13. 颜色、间距只用 CSS 变量，不写硬编码色值。
14. 权限判断使用 `usePermission()` 返回的 `hasPermission`，不使用 `sessionStore.hasPermission`。