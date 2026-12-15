# PRJ-05D 第 1 轮 product 原始回复（2026-12-16 02:18:16 北京时间）

# PRJ-05D 前端项目写操作规格（模板版，按 05D1/05D2 拆分）

## 1 目标与范围

本任务在项目列表页与详情页加上写操作，按总管拆分执行：

- **05D1**：`ProjectFormDialog.vue`（新建/编辑弹窗）+ `ProjectFormDialog.spec.ts` + `ProjectListView.vue`（只加「新建项目」按钮与弹窗挂载）+ `ProjectListView.spec.ts`（只追加）+ `api/projects.ts`（追加 `createProject`、`updateProject`、`listMemberOptions` 及类型）。
- **05D2**：`ProjectStatusDialog.vue`（状态操作弹窗）+ `ProjectStatusDialog.spec.ts` + `ProjectDetailView.vue`（头部操作、成员管理、交付物勾选、弹窗挂载）+ `ProjectDetailView.spec.ts`（只追加）+ `api/projects.ts`（追加 `deleteProject`、`addProjectMember`、`removeProjectMember`、`completeProject`、`reopenProject`、`pauseProject`、`resumeProject`、`cancelProject` 及类型）。

**05D2 复用 05D1 已有的 `updateProject`、`listMemberOptions`，不重复定义。**

**不在本任务内**：后端接口、路由 `rdw.ts`、布局 `layout/**`、`client.ts`、其他页面。

**口径（不得改）**：
- 页面渲染在模板布局 `apps/web/src/layout` 内，页面本身不做外壳。
- 风格与 `SupportDetailView.vue`、`TaskDetailView.vue`、`TeamPlanView.vue` 一致：中性灰底、白卡片 `plane-card` + 1px 细边框、圆角、无阴影、主色靛蓝（`--accent`）；颜色、间距只用 CSS 变量。
- 按钮：每个区域只有一个主按钮（`type="primary"`）；次要操作放 `el-dropdown`「更多」菜单；危险操作红色并二次确认；无权限按钮用 `v-if` 隐藏。
- 确认弹窗统一用 `apps/web/src/utils/confirm.ts` 的 `confirmDanger` / `confirmAction`；需要填内容的用 `el-dialog` + `el-form`。禁止 `window.prompt` / `window.confirm` / `window.alert` / `ElMessageBox.prompt`。
- 所有 HTTP 只经 `apps/web/src/api/*.ts`（`client.ts` 的 `get/post/patch/put/del`）。后端字段 snake_case，前端项目模块 `api/projects.ts` 直接用 snake_case 字段名，数字字段 `Number()` 归一化。
- 销售没有 `project.view`，菜单不显示项目，直接访问 `/projects` 进 403；销售任何页面不出现个人分数。
- 测试：vitest + @vue/test-utils + jsdom，mount 时 `global.plugins` 加 ElementPlus；`el-dialog` 会 teleport 到 body，用 `attachTo: document.body` 并从 `document.body` 查元素；不得 stub Teleport，不得 skip/only/todo；已有用例名不得删除。
- 不要用 `any` / `@ts-ignore` / `v-html`。

---

## 2 要改/新建的文件清单

### 05D1

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 修改（只追加） | 追加 `createProject`、`updateProject`、`listMemberOptions` 及类型定义 |
| `apps/web/src/views/projects/ProjectFormDialog.vue` | 新建 | 新建/编辑项目弹窗，支持 create/edit 两种模式，可独立测试 edit 模式 |
| `apps/web/src/views/projects/ProjectFormDialog.spec.ts` | 新建 | 弹窗组件测试 |
| `apps/web/src/views/projects/ProjectListView.vue` | 修改（只加） | 加「新建项目」按钮（该页唯一主按钮）与弹窗挂载、成功后跳转 |
| `apps/web/src/views/projects/ProjectListView.spec.ts` | 修改（只追加） | 追加新建按钮权限与弹窗用例 |

### 05D2

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 修改（只追加） | 追加 `deleteProject`、`addProjectMember`、`removeProjectMember`、`completeProject`、`reopenProject`、`pauseProject`、`resumeProject`、`cancelProject` 及类型定义；复用 05D1 的 `updateProject`、`listMemberOptions` |
| `apps/web/src/views/projects/ProjectStatusDialog.vue` | 新建 | 状态操作弹窗 |
| `apps/web/src/views/projects/ProjectStatusDialog.spec.ts` | 新建 | 状态弹窗测试 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 修改（只加） | 头部操作按钮、成员页签添加/移除、交付物勾选、弹窗挂载、成功后刷新 |
| `apps/web/src/views/projects/ProjectDetailView.spec.ts` | 修改（只追加） | 追加 can_manage=false 不显示操作按钮等用例 |

**明确不准动的文件**：
- `apps/api/` 下所有文件
- `apps/web/src/router/` 下所有文件（含 `rdw.ts`）
- `apps/web/src/layout/` 下所有文件
- `apps/web/src/api/client.ts`
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/stores/` 下所有文件
- `apps/web/src/composables/` 下所有文件
- `packages/shared/` 下所有文件
- 已有测试文件中已有用例（不得删除、不得修改）

---

## 3 现有代码原文摘录

### 3.1 路由条目写法（出处：`apps/web/src/router/modules/rdw.ts`）

项目路由已存在（本任务不改路由），照抄现有详情页路由写法供参考：

```typescript
    {
      path: "/tasks/:id",
      name: "task-detail",
      component: () => import("@/views/TaskDetailView.vue"),
      meta: {
        title: "任务详情",
        roles: ["mywork.view"],
        showLink: false
      }
    },
```

### 3.2 详情页头部「更多」下拉写法（出处：`apps/web/src/views/TaskDetailView.vue` 第 546–552 行）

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

### 3.3 详情页左正文 + 右侧属性面板布局（出处：`apps/web/src/views/support/SupportDetailView.vue`）

```vue
      <div class="support-detail-grid">
        <div class="support-detail-main">
          <section class="plane-card">
            <h2>基本信息</h2>
            <dl class="support-fields">
              <div>
                <dt>客户</dt>
                <dd>{{ ticket.customer }}</dd>
              </div>
            </dl>
          </section>
        </div>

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
      </div>
```

对应样式（出处：`apps/web/src/views/support/SupportDetailView.vue`）：

```css
.support-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.support-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}
```

### 3.4 确认弹窗工具函数（出处：`apps/web/src/utils/confirm.ts`）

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

其中 `ConfirmOptions`：

```typescript
interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
}
```

### 3.5 HTTP 客户端函数签名（出处：`apps/web/src/api/client.ts`）

```typescript
export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}

export function post<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('POST', path, options);
}

export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}

export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}

export function del<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('DELETE', path, options);
}
```

`RequestOptions`：

```typescript
export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}
```

`ApiError`：

```typescript
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;
  readonly requestId: string | undefined;
}
```

### 3.6 权限判断写法（出处：`apps/web/src/views/support/SupportDetailView.vue`）

```typescript
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('support.view'));
```

### 3.7 错误消息提取写法（出处：`apps/web/src/views/support/SupportDetailView.vue`）

```typescript
function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}
```

### 3.8 操作执行与刷新写法（出处：`apps/web/src/views/support/SupportDetailView.vue`）

```typescript
async function run(
  action: () => Promise<unknown>,
  successMessage?: string,
): Promise<void> {
  if (actionLoading.value) return;
  actionLoading.value = true;
  try {
    await action();
    if (successMessage) ElMessage.success(successMessage);
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    actionLoading.value = false;
  }
}
```

### 3.9 弹窗表单写法（出处：`apps/web/src/components/support/SupportActions.vue`）

```vue
    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="480px"
      destroy-on-close
    >
      <ElForm label-position="top" @submit.prevent>
        <ElFormItem v-if="dialogType === 'evaluate'" label="档位">
          <ElSelect v-model="selectedTier" placeholder="请选择档位">
            <ElOption
              v-for="tier in TIER_OPTIONS"
              :key="tier"
              :label="tier"
              :value="tier"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem
          v-else-if="dialogType === 'reject'"
          label="驳回原因"
          required
        >
          <ElInput
            v-model="rejectReason"
            type="textarea"
            :rows="4"
            placeholder="请输入驳回原因"
          />
        </ElFormItem>
      </ElForm>

      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton
          :type="dialogConfirmType"
          :disabled="dialogConfirmDisabled"
          @click="handleDialogConfirm"
        >
          确定
        </ElButton>
      </template>
    </ElDialog>
```

### 3.10 日期选择器写法（出处：`apps/web/src/views/TaskDetailView.vue`）

```vue
            <el-date-picker
              v-model="blockFollowUp"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              style="width: 100%"
            />
```

### 3.11 月份选择器写法（出处：`apps/web/src/views/TeamPlanView.vue`）

```vue
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          format="YYYY-MM"
          :clearable="false"
          @change="handleMonthChange"
        />
```

---

## 4 接口与数据定义

### 4.1 后端接口汇总（以 PRJ-02B/02C/03A/03B 规格为准）

| 接口 | 方法 | 路径 | 权限 |
|---|---|---|---|
| 新建项目 | POST | `/projects` | `project.create` |
| 编辑项目 | PATCH | `/projects/:id` | `can_manage` |
| 删除项目 | DELETE | `/projects/:id` | `project.delete` + `can_manage` |
| 成员选项 | GET | `/projects/member-options` | `project.view` |
| 添加成员 | POST | `/projects/:id/members` | `can_manage` |
| 移除成员 | DELETE | `/projects/:id/members/:userId` | `can_manage` |
| 完成项目 | POST | `/projects/:id/complete` | `can_manage` |
| 重开项目 | POST | `/projects/:id/reopen` | `can_manage` |
| 暂停项目 | POST | `/projects/:id/pause` | `can_manage` |
| 恢复项目 | POST | `/projects/:id/resume` | `can_manage` |
| 取消项目 | POST | `/projects/:id/cancel` | `can_manage` |

### 4.2 请求/响应示例

#### POST /projects（新建）

请求：

```json
{
  "name": "研发工作台",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "pm_id": 10,
  "member_ids": [11, 12],
  "deliverables": ["需求文档", "接口文档"]
}
```

响应 201：同 `GET /projects/:id` 详情结构（见 PRJ-02A 4.2）。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 |
| `CONFLICT_DUPLICATE` | 409 | 项目编号已存在 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |

#### PATCH /projects/:id（编辑）

请求：

```json
{
  "name": "研发工作台二期",
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "pm_id": 12
}
```

响应 200：同 `GET /projects/:id` 详情结构。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束，不能修改 |

#### DELETE /projects/:id（删除）

响应 204：无 body。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目还有未取消的任务，不能删除 |

#### GET /projects/member-options（成员选项）

响应 200：

```json
{
  "items": [
    { "id": 10, "display_name": "张三" },
    { "id": 11, "display_name": "李四" }
  ]
}
```

#### POST /projects/:id/members（添加成员）

请求：

```json
{
  "user_id": 11,
  "member_role": "member"
}
```

响应 201：同 `GET /projects/:id` 详情结构（PRJ-02C 第 10 节修正：返回项目详情，members 中含新成员）。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `CONFLICT_DUPLICATE` | 409 | 已经是项目成员 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束，不能修改 |

#### DELETE /projects/:id/members/:userId（移除成员）

响应 204：无 body。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `NOT_FOUND` | 404 | 成员不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 请先转交 PM |
| `RULE_TASK_STATE_INVALID` | 422 | 该成员还有未完成的项目任务 |

#### POST /projects/:id/complete（完成）

请求：

```json
{
  "reason": "所有任务已验收，交付物已确认"
}
```

响应 200：同 `GET /projects/:id` 详情结构，`status` 为 `completed`。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以完成 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目没有任务，不能完成，只能取消 |
| `RULE_TASK_STATE_INVALID` | 422 | 还有 N 个任务未验收 |
| `RULE_TASK_STATE_INVALID` | 422 | 交付 DoD 还有 N 项未勾选 |

#### POST /projects/:id/reopen（重开）

请求：

```json
{
  "reason": "有任务被申诉推翻，需要重新处理"
}
```

响应 200：同 `GET /projects/:id` 详情结构，`status` 为 `active`。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已完成的项目可以重开 |

#### POST /projects/:id/pause（暂停）

请求：

```json
{
  "reason": "客户项目暂停，等待硬件到位"
}
```

响应 200：同 `GET /projects/:id` 详情结构，`status` 为 `paused`。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以暂停 |

#### POST /projects/:id/resume（恢复）

请求：

```json
{
  "reason": "硬件已到位，恢复项目"
}
```

响应 200：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active",
    "paused_at": null,
    "can_manage": true
  },
  "shifted_task_ids": [100, 101],
  "needs_manual_adjust": [102],
  "shift_workdays": 3
}
```

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已暂停的项目可以恢复 |

#### POST /projects/:id/cancel（取消）

请求：

```json
{
  "reason": "项目终止"
}
```

响应 200：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "cancelled",
    "can_manage": true
  },
  "cancelled_task_ids": [100, 101, 102]
}
```

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束 |

### 4.3 前端函数签名（`apps/web/src/api/projects.ts` 追加）

#### 05D1 追加

```typescript
// ===== 类型定义 =====

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: 'S' | 'M' | 'L' | 'XL';
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  status: 'active' | 'paused' | 'completed' | 'cancelled';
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

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: ProjectDeliverable[];
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

export interface MemberOption {
  id: number;
  display_name: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  difficulty?: 'S' | 'M' | 'L' | 'XL';
  priority?: 'P0' | 'P1' | 'P2' | 'P3';
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  difficulty?: 'S' | 'M' | 'L' | 'XL';
  priority?: 'P0' | 'P1' | 'P2' | 'P3';
  deliverables?: ProjectDeliverable[];
  pm_id?: number;
}

// ===== 函数 =====

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<ProjectDetail>;

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<ProjectDetail>;

export async function listMemberOptions(): Promise<MemberOption[]>;
```

#### 05D2 追加

```typescript
// ===== 类型定义 =====

export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export interface ProjectStatusResult {
  project: ProjectDetail;
  shifted_task_ids?: number[];
  needs_manual_adjust?: number[];
  shift_workdays?: number;
  cancelled_task_ids?: number[];
}

// ===== 函数 =====

export async function deleteProject(id: number): Promise<void>;

export async function addProjectMember(
  id: number,
  payload: AddProjectMemberPayload,
): Promise<ProjectDetail>;

export async function removeProjectMember(
  id: number,
  userId: number,
): Promise<void>;

export async function completeProject(
  id: number,
  reason?: string,
): Promise<ProjectDetail>;

export async function reopenProject(
  id: number,
  reason: string,
): Promise<ProjectDetail>;

export async function pauseProject(
  id: number,
  reason: string,
): Promise<ProjectDetail>;

export async function resumeProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult>;

export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult>;
```

**实现要点**：
- `listMemberOptions` 调用 `get<{ items: MemberOption[] }>('/projects/member-options')`，返回 `result.items`。
- `deleteProject` 调用 `del<void>(`/projects/${id}`)`。
- `removeProjectMember` 调用 `del<void>(`/projects/${id}/members/${userId}`)`。
- 其余函数用 `post` / `patch`，路径分别为 `/projects`、`/projects/${id}`、`/projects/${id}/members`、`/projects/${id}/complete`、`/projects/${id}/reopen`、`/projects/${id}/pause`、`/projects/${id}/resume`、`/projects/${id}/cancel`。
- 数字字段（`id`、`pm_id`、`user_id`、`member_count`、`task_total`、`task_accepted`、`progress`、`open_task_count`）用 `Number()` 归一化。
- 不得修改 `api/projects.ts` 中已有导出。

---

## 5 页面结构与交互

### 5.1 ProjectFormDialog.vue（新建/编辑弹窗，05D1）

**Props**：

```typescript
const props = withDefaults(
  defineProps<{
    mode: 'create' | 'edit';
    project?: ProjectDetail | null;
  }>(),
  { project: null },
);
```

**Emits**：

```typescript
type ProjectFormDialogEmits = {
  (e: 'saved', project: ProjectDetail): void;
  (e: 'cancel'): void;
};
```

**表单字段**：

| 字段 | 组件 | 必填 | 校验规则 | 新建时显示 | 编辑时显示 |
|---|---|---|---|---|---|
| 名称 | `ElInput` | 是 | 去首尾空格后 1–100 字 | ✅ | ✅ |
| 描述 | `ElInput` type=textarea | 否 | ≤2000 字 | ✅ | ✅ |
| 难度 | `ElSelect` | 否 | S/M/L/XL，默认 M | ✅ | ✅ |
| 优先级 | `ElSelect` | 否 | P0/P1/P2/P3，默认 P2 | ✅ | ✅ |
| PM | `ElSelect` | 是 | 选项来自 `listMemberOptions` | ✅ | ✅ |
| 成员 | `ElSelect` multiple | 否 | 同一选项源 | ✅ | ❌（编辑时成员在成员页签管理） |
| 计划开始 | `ElDatePicker` type=date | 否 | 结束不早于开始 | ✅ | ✅ |
| 计划结束 | `ElDatePicker` type=date | 否 | 结束不早于开始 | ✅ | ✅ |
| 交付物 | `ElInput` type=textarea | 否 | 一行一条 | ✅ | ✅ |

**交互流程**：

1. 打开弹窗（`mode='create'`）：所有字段为空/默认值；PM 选项从 `listMemberOptions` 加载。
2. 打开弹窗（`mode='edit'`）：从 `props.project` 回填所有字段；交付物 textarea 显示为每行一个 `text`（`done` 状态不显示在 textarea 中，编辑时提交按后端规格结构）。
3. 用户填写表单，点「确定」：
   - 前端校验：名称必填且 1–100 字；结束日期不早于开始日期（文案「结束日期不能早于开始日期」）。
   - 校验通过后 `submitting = true`，按钮 loading。
   - 新建：调用 `createProject`，payload 中 `deliverables` 为字符串数组（按行拆分，去空行）。
   - 编辑：调用 `updateProject`，payload 中 `deliverables` 为 `[{text, done}]` 数组（保留原有 `done` 状态，只更新 `text`；若 textarea 中删除了某行，则从数组中移除对应项）。
   - 成功：`ElMessage.success`（新建「项目已创建」，编辑「项目已更新」），emit `saved(project)`，关闭弹窗。
   - 失败：`ElMessage.error` 显示后端 `message`；422/409 不关闭弹窗。
4. 点「取消」：emit `cancel`，关闭弹窗。

**输入输出示例**：

| 用户操作 | 界面结果 |
|---|---|
| 新建模式打开弹窗，不填名称点确定 | 显示「请输入项目名称」，不提交 |
| 新建模式填名称「测试项目」，选 PM 张三，点确定 | 提交成功，ElMessage「项目已创建」，弹窗关闭，emit saved |
| 新建模式填名称「测试项目」，选 PM 张三，开始日期 2025-03-01，结束日期 2025-02-01，点确定 | 显示「结束日期不能早于开始日期」，不提交 |
| 编辑模式打开弹窗，修改名称为「测试项目二期」，点确定 | 提交成功，ElMessage「项目已更新」，弹窗关闭，emit saved |
| 编辑模式提交时后端返回 422「项目已结束，不能修改」 | ElMessage.error 显示该文案，弹窗不关闭 |
| 编辑模式提交时后端返回 409「项目编号已存在」 | ElMessage.error 显示该文案，弹窗不关闭 |

### 5.2 ProjectStatusDialog.vue（状态操作弹窗，05D2）

**Props**：

```typescript
const props = defineProps<{
  action: 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';
  project: ProjectDetail;
}>();
```

**Emits**：

```typescript
type ProjectStatusDialogEmits = {
  (e: 'done', result?: ProjectStatusResult): void;
  (e: 'cancel'): void;
};
```

**原因必填规则**（按 PRJ-03A/03B 规格）：

| action | 原因必填 | 最少字数 | 默认值 |
|---|---|---|---|
| `pause` | 是 | 2 | — |
| `resume` | 是 | 2 | — |
| `complete` | 否 | 2（若填） | 「项目完成」 |
| `reopen` | 是 | 2 | — |
| `cancel` | 是 | 2 | — |

**交互流程**：

1. 打开弹窗：根据 `action` 显示标题（暂停项目/恢复项目/完成项目/重新打开项目/取消项目）和原因输入框（`complete` 时原因选填，其余必填）。
2. 用户填写原因，点「确定」：
   - 必填原因校验：去首尾空格后 <2 字 → 显示「必须填写原因」，不提交。
   - 调用对应 API 函数。
   - 成功：
     - `resume` 且 `needs_manual_adjust` 非空：弹窗内显示这些任务的标题列表与提示「以下任务跨月或已到期，请手动调整周期」，不自动关闭，用户点「知道了」关闭。
     - 其他：`ElMessage.success`（暂停「项目已暂停」、恢复「项目已恢复」、完成「项目已完成」、重开「项目已重新打开」、取消「项目已取消」），emit `done(result)`，关闭弹窗。
   - 失败：`ElMessage.error` 显示后端 `message`，弹窗不关闭。
3. 点「取消」：emit `cancel`，关闭弹窗。

**输入输出示例**：

| 用户操作 | 界面结果 |
|---|---|
| 暂停弹窗打开，原因填「a」，点确定 | 显示「必须填写原因」，不提交 |
| 暂停弹窗打开，原因填「客户项目暂停」，点确定 | 提交成功，ElMessage「项目已暂停」，弹窗关闭，emit done |
| 恢复弹窗打开，原因填「硬件已到位」，点确定，后端返回 needs_manual_adjust=[102] | 弹窗内显示任务标题列表与提示，不自动关闭，点「知道了」关闭 |
| 完成弹窗打开，不填原因，点确定 | 提交成功（reason 默认「项目完成」），ElMessage「项目已完成」，弹窗关闭 |
| 取消弹窗打开，原因填「项目终止」，点确定 | 提交成功，ElMessage「项目已取消」，弹窗关闭 |

### 5.3 ProjectListView.vue（列表页，只加新建按钮与弹窗挂载，05D1）

**改动**：
- 头部区域加「新建项目」按钮，`v-if="hasPermission('project.create')"`，`type="primary"`，是该页唯一主按钮。
- 挂载 `ProjectFormDialog`，`mode="create"`。
- 保存成功后：`ElMessage.success('项目已创建')`，跳转到 `/projects/:id`（用 `router.push`）。

**输入输出示例**：

| 用户操作 | 界面结果 |
|---|---|
| 有 `project.create` 权限的用户打开列表页 | 看到「新建项目」按钮 |
| 无 `project.create` 权限的用户打开列表页 | 看不到「新建项目」按钮 |
| 点「新建项目」 | 打开 ProjectFormDialog（create 模式） |
| 弹窗保存成功 | ElMessage「项目已创建」，跳转到 `/projects/:id` |

### 5.4 ProjectDetailView.vue（详情页，头部操作、成员管理、交付物勾选，05D2）

**头部按钮**（仅 `detail.can_manage === true` 时显示）：

| 项目状态 | 主按钮 | 更多菜单 |
|---|---|---|
| `active` | 完成 | 编辑、暂停、取消、删除 |
| `paused` | 恢复 | 编辑、取消、删除 |
| `completed` | 重新打开 | 编辑、删除 |
| `cancelled` | 无 | 删除 |

- 主按钮：`type="primary"`，点击打开对应 `ProjectStatusDialog`。
- 更多菜单：`el-dropdown` trigger="click"，按钮 `size="small"` `:icon="MoreFilled"` 文案「更多」。
- 编辑：打开 `ProjectFormDialog`（`mode="edit"`）。
- 暂停/恢复/完成/重开/取消：打开 `ProjectStatusDialog`。
- 删除：`confirmDanger('确认删除该项目？删除后项目将不可见，此操作不可撤销。', { title: '删除项目', confirmText: '删除' })`，确认后调用 `deleteProject`，成功后 `ElMessage.success('项目已删除')`，跳转 `/projects`。

**成员页签**（`can_manage` 时）：
- 「添加成员」按钮：打开 `el-dialog`，内含 `ElSelect`（选人，选项来自 `listMemberOptions`，排除已是成员的用户）+ `ElSelect`（角色：成员/观察者，默认成员）。
- 确定后调用 `addProjectMember`，成功后 `ElMessage.success('成员已添加')`，刷新详情。
- 每行「移除」按钮（PM 行不显示）：`confirmDanger('确认移除成员「张三」吗？', { title: '移除成员', confirmText: '移除' })`，确认后调用 `removeProjectMember`，成功后 `ElMessage.success('成员已移除')`，刷新详情。
- 后端 422 文案（例如「该成员还有未完成的项目任务」）直接 `ElMessage.error` 显示。

**概览页交付物**（`can_manage` 且项目 `active`/`paused` 时）：
- 每条交付物前面是 `ElCheckbox`，绑定 `done` 状态。
- 勾选/取消勾选即调用 `updateProject` 提交整个 `deliverables` 数组。
- 失败回滚勾选状态并 `ElMessage.error` 提示。

**输入输出示例**：

| 用户操作 | 界面结果 |
|---|---|
| `can_manage=true` 且项目 active 的用户打开详情页 | 看到主按钮「完成」和「更多」菜单（编辑、暂停、取消、删除） |
| `can_manage=false` 的用户打开详情页 | 看不到任何操作按钮 |
| 点「完成」 | 打开 ProjectStatusDialog（complete 模式） |
| 点「更多」→「暂停」 | 打开 ProjectStatusDialog（pause 模式） |
| 点「更多」→「删除」 | 弹出 confirmDanger 确认框，确认后调用 deleteProject，成功后跳转 /projects |
| 成员页签点「添加成员」 | 打开添加成员弹窗 |
| 添加成员弹窗选人+角色，点确定 | 调用 addProjectMember，成功后 ElMessage「成员已添加」，刷新详情 |
| 成员行点「移除」 | 弹出 confirmDanger 确认框，确认后调用 removeProjectMember，成功后 ElMessage「成员已移除」，刷新详情 |
| 交付物勾选/取消勾选 | 调用 updateProject 提交整个 deliverables 数组，失败回滚勾选状态并提示 |

---

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | project.view | project.create | project.edit | project.delete | 列表页新建按钮 | 详情页操作按钮 | 成员管理 | 交付物勾选 |
|---|---|---|---|---|---|---|---|---|
| 销售 | ❌ | ❌ | ❌ | ❌ | 不显示（403） | 不显示（403） | 不显示 | 不显示 |
| 工程师（PM） | ✅ | ❌ | ❌ | ❌ | 不显示 | 显示（can_manage=true） | 显示 | 显示 |
| 工程师（member） | ✅ | ❌ | ❌ | ❌ | 不显示 | 不显示（can_manage=false） | 不显示 | 不显示 |
| 工程师（observer） | ✅ | ❌ | ❌ | ❌ | 不显示 | 不显示（can_manage=false） | 不显示 | 不显示 |
| 组长 | ✅ | ❌ | ❌ | ❌ | 不显示 | 不显示（can_manage=false，除非是 PM） | 不显示 | 不显示 |
| 经理 | ✅ | ✅ | ✅ | ✅ | 显示 | 显示（can_manage=true） | 显示 | 显示 |
| BOSS | ✅ | ✅ | ✅ | ✅ | 显示 | 显示（can_manage=true） | 显示 | 显示 |
| 本项目 PM（产品经理） | ✅ | 视配置 | 视配置 | 视配置 | 视配置 | 显示（can_manage=true） | 显示 | 显示 |

**说明**：
- 前端隐藏不等于安全，后端独立鉴权。
- `can_manage` 来自详情接口返回，前端不自行计算。
- 销售直接访问 `/projects` 进 403（路由守卫处理），页面不渲染。

### 6.2 边界情况

| 场景 | 处理 |
|---|---|
| 新建弹窗打开时 `listMemberOptions` 请求失败 | PM 下拉为空，显示空状态；用户可关闭弹窗重试 |
| 新建弹窗提交时后端返回 409（编号重复） | ElMessage.error 显示后端 message，弹窗不关闭 |
| 编辑弹窗提交时后端返回 422（项目已结束） | ElMessage.error 显示后端 message，弹窗不关闭 |
| 编辑弹窗打开时项目已 completed/cancelled | 弹窗仍可打开，但提交会失败；详情页头部按钮已按状态隐藏编辑 |
| 状态弹窗提交时后端返回 422（状态不允许） | ElMessage.error 显示后端 message，弹窗不关闭 |
| resume 返回 needs_manual_adjust 非空 | 弹窗内显示任务标题列表与提示，不自动关闭，点「知道了」关闭 |
| 删除项目时后端返回 422（还有未取消任务） | ElMessage.error 显示后端 message |
| 移除成员时后端返回 422（还有未完成任务） | ElMessage.error 显示后端 message |
| 交付物勾选提交失败 | 回滚勾选状态，ElMessage.error 提示 |
| 成员选项为空 | 添加成员弹窗下拉为空，显示空状态 |
| 添加成员时目标用户已是成员 | 后端返回 409，ElMessage.error 显示「已经是项目成员」 |
| 添加成员时项目已结束 | 后端返回 422，ElMessage.error 显示「项目已结束，不能修改」 |

---

## 7 必须新增的测试用例清单

### 7.1 ProjectFormDialog.spec.ts（新建，05D1）

`describe('ProjectFormDialog')`

前置：mock `@/api/projects` 的 `listMemberOptions`、`createProject`、`updateProject`；mock `element-plus` 的 `ElMessage`。

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `create 模式必填校验：名称为空不提交` | mode='create'，不填名称点确定 | `createProject` 未被调用；显示「请输入项目名称」 |
| 2 | `create 模式日期校验：结束早于开始不提交` | mode='create'，填名称，开始 2025-03-01，结束 2025-02-01，点确定 | `createProject` 未被调用；显示「结束日期不能早于开始日期」 |
| 3 | `create 模式提交参数正确` | mode='create'，填名称「测试项目」、PM 10、成员 [11,12]、交付物「a\nb」，点确定 | `createProject` 被调用，参数含 `name:'测试项目'`、`pm_id:10`、`member_ids:[11,12]`、`deliverables:['a','b']` |
| 4 | `create 模式后端 422 不关闭弹窗` | mode='create'，mock createProject reject ApiError(422)，点确定 | 弹窗仍可见；ElMessage.error 被调用 |
| 5 | `create 模式后端 409 不关闭弹窗` | mode='create'，mock createProject reject ApiError(409)，点确定 | 弹窗仍可见；ElMessage.error 被调用 |
| 6 | `edit 模式回填字段` | mode='edit'，project 有 name/difficulty/priority/pm_id/deliverables | 表单字段值正确回填 |
| 7 | `edit 模式提交 deliverables 结构正确` | mode='edit'，project.deliverables=[{text:'a',done:true},{text:'b',done:false}]，修改 textarea 为「a\nc」，点确定 | `updateProject` 被调用，`deliverables` 为 `[{text:'a',done:true},{text:'c',done:false}]` |
| 8 | `edit 模式后端 422 不关闭弹窗` | mode='edit'，mock updateProject reject ApiError(422)，点确定 | 弹窗仍可见；ElMessage.error 被调用 |

### 7.2 ProjectStatusDialog.spec.ts（新建，05D2）

`describe('ProjectStatusDialog')`

前置：mock `@/api/projects` 的 `pauseProject`、`resumeProject`、`completeProject`、`reopenProject`、`cancelProject`；mock `element-plus` 的 `ElMessage`。

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `pause 原因必填校验：过短不提交` | action='pause'，原因填「a」，点确定 | `pauseProject` 未被调用；显示「必须填写原因」 |
| 2 | `pause 提交参数正确` | action='pause'，原因填「客户项目暂停」，点确定 | `pauseProject` 被调用，参数含 `reason:'客户项目暂停'` |
| 3 | `complete 原因选填默认值` | action='complete'，不填原因，点确定 | `completeProject` 被调用，参数含 `reason:'项目完成'` |
| 4 | `reopen 原因必填校验：过短不提交` | action='reopen'，原因填「a」，点确定 | `reopenProject` 未被调用；显示「必须填写原因」 |
| 5 | `resume needs_manual_adjust 展示` | action='resume'，mock resumeProject resolve `{project, needs_manual_adjust:[102], shifted_task_ids:[]}`，原因填「恢复项目」，点确定 | 弹窗内显示「以下任务跨月或已到期，请手动调整周期」；弹窗不自动关闭 |
| 6 | `resume needs_manual_adjust 点知道了关闭` | 同上，点「知道了」 | 弹窗关闭；emit done 被调用 |
| 7 | `后端 422 不关闭弹窗` | action='pause'，mock pauseProject reject ApiError(422)，原因填「客户项目暂停」，点确定 | 弹窗仍可见；ElMessage.error 被调用 |

### 7.3 ProjectListView.spec.ts（只追加，05D1）

`describe('ProjectListView')` 追加：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `有 project.create 权限显示新建按钮` | mock usePermission hasPermission('project.create')=true | 页面显示「新建项目」按钮 |
| 2 | `无 project.create 权限不显示新建按钮` | mock usePermission hasPermission('project.create')=false | 页面不显示「新建项目」按钮 |
| 3 | `点新建项目打开弹窗` | 有 project.create 权限，点「新建项目」 | ProjectFormDialog 可见（mode='create'） |
| 4 | `弹窗保存成功后跳转详情页` | 有 project.create 权限，mock createProject resolve，弹窗 emit saved | router.push 被调用，路径为 `/projects/:id` |

### 7.4 ProjectDetailView.spec.ts（只追加，05D2）

`describe('ProjectDetailView')` 追加：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `can_manage=false 不显示操作按钮` | mock getProjectDetail resolve can_manage=false | 页面不显示主按钮和「更多」按钮 |
| 2 | `can_manage=true 且 active 显示完成主按钮` | mock getProjectDetail resolve can_manage=true, status='active' | 页面显示主按钮「完成」 |
| 3 | `can_manage=true 且 paused 显示恢复主按钮` | mock getProjectDetail resolve can_manage=true, status='paused' | 页面显示主按钮「恢复」 |
| 4 | `can_manage=true 且 completed 显示重新打开主按钮` | mock getProjectDetail resolve can_manage=true, status='completed' | 页面显示主按钮「重新打开」 |
| 5 | `can_manage=true 且 cancelled 无主按钮` | mock getProjectDetail resolve can_manage=true, status='cancelled' | 页面不显示主按钮 |
| 6 | `can_manage=false 不显示添加成员按钮` | mock getProjectDetail resolve can_manage=false | 成员页签不显示「添加成员」按钮 |
| 7 | `can_manage=false 不显示交付物勾选框` | mock getProjectDetail resolve can_manage=false | 交付物前无 ElCheckbox |
| 8 | `can_manage=true 且 active 显示交付物勾选框` | mock getProjectDetail resolve can_manage=true, status='active' | 交付物前有 ElCheckbox |
| 9 | `PM 行不显示移除按钮` | mock getProjectDetail resolve members 含 is_pm=true 的行 | PM 行无「移除」按钮 |

---

## 8 明确不准动的地方

1. **后端**：`apps/api/` 下所有文件。
2. **路由**：`apps/web/src/router/` 下所有文件（含 `rdw.ts`）。
3. **布局**：`apps/web/src/layout/` 下所有文件。
4. **HTTP 客户端**：`apps/web/src/api/client.ts`。
5. **确认工具**：`apps/web/src/utils/confirm.ts`。
6. **状态管理**：`apps/web/src/stores/` 下所有文件。
7. **组合式函数**：`apps/web/src/composables/` 下所有文件。
8. **共享包**：`packages/shared/` 下所有文件。
9. **已有测试用例**：`ProjectListView.spec.ts`、`ProjectDetailView.spec.ts` 中已有用例不得删除、不得修改。
10. **`api/projects.ts` 已有导出**：不得修改、不得删除。

---

## 9 DoD（验收标准）

### 05D1

1. `apps/web/src/api/projects.ts` 追加了 `createProject`、`updateProject`、`listMemberOptions` 及类型定义，已有导出未改动。
2. `ProjectFormDialog.vue` 存在，支持 create/edit 两种模式，字段完整（名称、描述、难度、优先级、PM、成员（仅新建）、计划开始/结束、交付物），必填校验和日期校验正确，提交中按钮 loading，后端错误用 ElMessage.error 显示且 422/409 不关闭弹窗。
3. `ProjectListView.vue` 加了「新建项目」按钮（`v-if="hasPermission('project.create')"`，该页唯一主按钮），挂载 ProjectFormDialog，保存成功后 ElMessage「项目已创建」并跳转 `/projects/:id`。
4. `ProjectFormDialog.spec.ts` 存在且第 7.1 节列出的 8 个用例全部通过；`ProjectListView.spec.ts` 追加的 4 个用例全部通过；已有用例未删除、未修改；没有 skip/only/todo。

### 05D2

5. `apps/web/src/api/projects.ts` 追加了 `deleteProject`、`addProjectMember`、`removeProjectMember`、`completeProject`、`reopenProject`、`pauseProject`、`resumeProject`、`cancelProject` 及类型定义；复用 05D1 的 `updateProject`、`listMemberOptions`，不重复定义。
6. `ProjectStatusDialog.vue` 存在，支持 pause/resume/complete/reopen/cancel 五种 action，原因必填规则正确（pause/resume/reopen/cancel 必填 2–500 字，complete 选填默认「项目完成」），resume 返回 needs_manual_adjust 时展示任务标题列表与提示且不自动关闭。
7. `ProjectDetailView.vue` 头部按钮按状态显示（active→完成主按钮+编辑/暂停/取消/删除；paused→恢复主按钮+编辑/取消/删除；completed→重新打开主按钮+编辑/删除；cancelled→仅删除），删除用 confirmDanger 二次确认，成功后跳转 `/projects`。
8. 成员页签（can_manage 时）有「添加成员」按钮和每行「移除」按钮（PM 行不显示），添加/移除成功后刷新详情，后端 422 文案直接 ElMessage.error 显示。
9. 交付物勾选（can_manage 且 active/paused 时）每条前有 ElCheckbox，勾选即 updateProject 提交整个 deliverables 数组，失败回滚勾选状态并提示。
10. `ProjectStatusDialog.spec.ts` 存在且第 7.2 节列出的 7 个用例全部通过；`ProjectDetailView.spec.ts` 追加的 9 个用例全部通过；已有用例未删除、未修改；没有 skip/only/todo。

### 通用

11. 所有 HTTP 请求只经 `apps/web/src/api/projects.ts` 中的函数，页面不直接调用 fetch/axios。
12. 所有确认弹窗用 `confirmDanger` / `confirmAction`，没有使用 `window.prompt` / `window.confirm` / `window.alert` / `ElMessageBox.prompt`。
13. 没有使用 `any` / `@ts-ignore` / `v-html`。
14. 颜色、间距只用 CSS 变量，没有硬编码色值。
15. 没有修改第 8 节列出的任何不准动的文件。