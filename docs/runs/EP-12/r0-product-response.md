# EP-12 第 0 轮 product 原始回复（2026-12-16 00:15:03 北京时间）

# 内容需求页迁移到 Element Plus 详细规格

## 1 目标与范围

把内容需求页从手写组件迁移到 Element Plus，保持现有权限、接口、数据流不变。只改前端展示与交互，不改后端接口、请求参数、返回字段。

**范围**：
- 迁移 `apps/web/src/views/ContentDemandView.vue`
- 迁移 `apps/web/src/components/content/ContentDemandActions.vue`
- 迁移 `apps/web/src/components/content/ContentDemandAssignDialog.vue`
- 迁移 `apps/web/src/components/content/ContentDemandForm.vue`
- 迁移 `apps/web/src/components/content/ContentDemandReviewDialog.vue`
- 更新 `apps/web/src/components/content/content-demand.spec.ts`

**不做**：
- 不改 `apps/web/src/api/content.ts`
- 不改 router、stores
- 不改其他页面
- 不删 `components/base`、`components/form` 下的手写组件（其他页面还在用）

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/ContentDemandView.vue`（重写）

**改动内容**：
1. 移除所有手写组件 import（BaseButton、BaseEmpty、BaseError、BaseLoading、BaseModal、BaseTag、BaseToast、Pagination）。
2. 移除 `ContentDemandActions` 的 import，行内操作直接写在 el-table 的操作列里（见 2.2 说明）。
3. 新增 import：
   ```ts
   import { ElMessage } from 'element-plus';
   import { confirmDanger } from '../utils/confirm';
   ```
4. 移除 `toastVisible`、`toastMessage`、`notify` 函数，改用 `ElMessage.success(...)`。
5. 移除 `BaseToast` 模板。
6. 列表用 `<el-table>`，筛选用 `<el-select>` + `<el-input>`，分页用 `<el-pagination>`。
7. 弹窗用 `<el-dialog>`。
8. 状态列用「小圆点 + 中文文字」。
9. 行内操作：主要操作直接显示，其余放「更多」下拉菜单。
10. 危险操作（删除）用红色并调用 `confirmDanger` 二次确认。
11. 保留 `STATUS_META`、`KIND_LABEL`、`statusMeta`、`messageOf`、`load`、`runAction`、`submitCreate`、`openReview`、`openAssign`、`submitReview`、`submitAssign`、`claim`、`withdraw`、`confirmPublish`、`remove`、`handlePageChange` 等函数逻辑，只改 UI 相关部分。
12. 新增 `handleClaim`、`handleWithdraw`、`handleConfirmPublish`、`handleDelete` 函数，内部调用 `confirmDanger` 或 `confirmAction` 后再执行原操作。
13. 新增 `primaryAction` 计算属性，返回每行唯一的主要操作。
14. 新增 `secondaryActions` 计算属性，返回每行「更多」菜单里的操作列表。
15. 新增 `statusDotClass` 函数，返回状态圆点的 CSS 类名。

### 2.2 `apps/web/src/components/content/ContentDemandActions.vue`（删除引用，文件保留）

**改动内容**：
- 本文件不再被 `ContentDemandView.vue` 引用。
- 文件本身不删除（其他页面可能还在用，或后续任务会处理）。
- 本任务不修改此文件内容。

### 2.3 `apps/web/src/components/content/ContentDemandAssignDialog.vue`（重写）

**改动内容**：
1. 移除 `BaseButton`、`BaseModal`、`FormInput` import。
2. 用 `<el-dialog>` + `<el-form>` + `<el-input>` 重写。
3. 保留 props（`visible`、`submitting`）和 emit（`submit`、`cancel`）签名不变。
4. 保留 `assignee`、`assigneeId`、`invalid`、`submit` 逻辑。
5. 新增 `handleClose` 函数，关闭时 emit cancel。

### 2.4 `apps/web/src/components/content/ContentDemandForm.vue`（重写）

**改动内容**：
1. 移除 `BaseButton`、`FormInput`、`FormTextarea` import。
2. 用 `<el-form>` + `<el-form-item>` + `<el-input>` + `<el-date-picker>` + `<el-select>` 重写。
3. 保留 props（`initial`、`submitting`）和 emit（`submit`、`cancel`）签名不变。
4. 保留 `form`、`errors`、`invalid`、`submit` 逻辑。
5. 类型下拉选项补全：现有代码只有 ARTICLE、VIDEO、TUTORIAL、OTHER，但 `ContentDemandKind` 类型还有 CASE_STUDY、WHITEPAPER。**补全所有 6 个选项**（CASE_STUDY=案例、WHITEPAPER=白皮书）。
6. 期望时间用 `<el-date-picker type="date" value-format="YYYY-MM-DD">`。

### 2.5 `apps/web/src/components/content/ContentDemandReviewDialog.vue`（重写）

**改动内容**：
1. 移除 `BaseButton`、`BaseModal`、`FormTextarea` import。
2. 用 `<el-dialog>` + `<el-form>` + `<el-select>` + `<el-input type="textarea">` 重写。
3. 保留 props（`visible`、`submitting`）和 emit（`submit`、`cancel`）签名不变。
4. 保留 `result`、`reason`、`reasonMissing`、`submit` 逻辑。
5. 新增 `handleClose` 函数，关闭时 emit cancel。

### 2.6 `apps/web/src/components/content/content-demand.spec.ts`（更新）

**改动内容**：
1. 移除 `TeleportStub`，改用 `attachTo: document.body`。
2. mount 时 `global.plugins` 加 `ElementPlus`。
3. 新增 `vi.mock('../../utils/confirm')` 或 `vi.mock('@/utils/confirm')`。
4. 保留所有现有用例名与断言意图。
5. 更新按钮查找方式（Element Plus 按钮渲染为 `<button>`，但「更多」菜单里的按钮在 dropdown 里，需要先打开菜单）。
6. 新增用例覆盖「更多」菜单、危险操作二次确认、状态中文显示。

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（出处：`apps/web/src/api/content.ts`）

```ts
export type ContentDemandStatus =
  | 'draft'
  | 'submitted'
  | 'pooled'
  | 'rejected'
  | 'withdrawn'
  | 'claimed'
  | 'executing'
  | 'pending_review'
  | 'published'
  | 'confirmed';

export type ContentDemandKind =
  | 'ARTICLE'
  | 'VIDEO'
  | 'TUTORIAL'
  | 'CASE_STUDY'
  | 'WHITEPAPER'
  | 'OTHER';

export interface ContentDemand {
  id: number;
  demandNo: string;
  title: string;
  audience: string | null;
  expectedAt: string | null;
  kind: ContentDemandKind;
  refs: string[];
  format: string | null;
  submitterId: number;
  status: ContentDemandStatus;
  reviewerId: number | null;
  claimerId: number | null;
  taskId: number | null;
  reviewResult: string | null;
  reviewReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentDemandListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  keyword?: string;
}

export interface ContentDemandListResponse {
  items: ContentDemand[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ContentDemandInput {
  title: string;
  audience: string;
  expectedAt: string;
  kind: ContentDemandKind;
  refs: string[];
  format: string;
}

export interface ContentReviewInput {
  result: 'approve' | 'reject';
  reason: string;
}

export async function listContentDemands(
  params: ContentDemandListParams = {},
): Promise<ContentDemandListResponse>

export function getContentDemand(id: number): Promise<ContentDemand>

export function createContentDemand(
  data: ContentDemandInput,
): Promise<ContentDemand>

export function updateContentDemand(
  id: number,
  data: Partial<ContentDemandInput>,
): Promise<ContentDemand>

export function withdrawContentDemand(id: number): Promise<ContentDemand>

export function reviewContentDemand(
  id: number,
  data: ContentReviewInput,
): Promise<ContentDemand>

export function assignContentDemand(
  id: number,
  assigneeId: number,
): Promise<ContentDemand>

export function claimContentDemand(id: number): Promise<ContentDemand>

export function confirmPublishContentDemand(id: number): Promise<ContentDemand>

export function deleteContentDemand(id: number): Promise<void>
```

### 3.2 现有状态映射（出处：`apps/web/src/views/ContentDemandView.vue`）

```ts
const STATUS_META: Record<
  string,
  { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  draft: { label: '草稿', color: 'default' },
  submitted: { label: '待评估', color: 'warning' },
  pooled: { label: '已入池', color: 'info' },
  rejected: { label: '已驳回', color: 'danger' },
  withdrawn: { label: '已撤回', color: 'default' },
  claimed: { label: '已认领', color: 'primary' },
  executing: { label: '执行中', color: 'primary' },
  pending_review: { label: '待审核', color: 'warning' },
  published: { label: '已发布', color: 'success' },
  confirmed: { label: '已确认', color: 'success' },
};

const KIND_LABEL: Record<string, string> = {
  ARTICLE: '文档',
  VIDEO: '视频',
  TUTORIAL: '课程',
  CASE_STUDY: '案例',
  WHITEPAPER: '白皮书',
  OTHER: '其他',
};
```

### 3.3 现有操作权限规则（出处：`apps/web/src/components/content/ContentDemandActions.vue`）

```ts
const has = (code: string): boolean => props.permissions.includes(code);
const isSubmitter = computed(
  () => props.demand.submitterId === props.currentUserId,
);

const canReview = computed(
  () =>
    has('content.request.review') &&
    !isSubmitter.value &&
    props.demand.status === 'submitted',
);
const canAssign = computed(
  () => has('content.request.assign') && props.demand.status === 'pooled',
);
const canClaim = computed(
  () => has('content.request.claim') && props.demand.status === 'pooled',
);
const canWithdraw = computed(
  () => isSubmitter.value && props.demand.status === 'submitted',
);
const canConfirmPublish = computed(
  () => isSubmitter.value && props.demand.status === 'published',
);
const canDelete = computed(
  () =>
    has('content.request.delete') &&
    (props.demand.status === 'submitted' ||
      props.demand.status === 'withdrawn'),
);
```

### 3.4 现有 props/emit 签名

**ContentDemandAssignDialog**（出处：`apps/web/src/components/content/ContentDemandAssignDialog.vue`）：
```ts
const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [assigneeId: number];
  cancel: [];
}>();
```

**ContentDemandForm**（出处：`apps/web/src/components/content/ContentDemandForm.vue`）：
```ts
const props = withDefaults(
  defineProps<{
    initial?: Partial<ContentDemandInput>;
    submitting?: boolean;
  }>(),
  { initial: () => ({}), submitting: false },
);

const emit = defineEmits<{
  submit: [input: ContentDemandInput];
  cancel: [];
}>();
```

**ContentDemandReviewDialog**（出处：`apps/web/src/components/content/ContentDemandReviewDialog.vue`）：
```ts
const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [input: { result: 'approve' | 'reject'; reason: string }];
  cancel: [];
}>();
```

### 3.5 confirm 工具函数（出处：`apps/web/src/utils/confirm.ts`）

```ts
export async function confirmDanger(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>   // 主色确认按钮，其余同上
```

### 3.6 现有状态→操作规则（出处：`apps/web/src/views/ContentDemandView.vue`）

```ts
async function runAction(action: () => Promise<unknown>, success: string): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await action();
    notify(success);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}
```

迁移后 `notify(success)` 改为 `ElMessage.success(success)`。

---

## 4 页面与交互定义

### 4.1 页面整体布局

```
┌─────────────────────────────────────────────────────┐
│ 内容需求                     [新建内容需求]（主按钮）  │
│ 销售内容需求提交、评估、指派与认领                      │
├─────────────────────────────────────────────────────┤
│ [搜索需求编号或标题]  [全部状态 ▾]                     │
├─────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────┐ │
│ │ 需求编号 │ 标题 │ 类型 │ 期望时间 │ 提交人 │ 状态 │ 操作 │ │
│ ├─────────────────────────────────────────────────┤ │
│ │ CD-...  │ ...  │ ...  │ ...     │ ...   │ ●待评估│ [评估] [更多▾] │ │
│ │ CD-...  │ ...  │ ...  │ ...     │ ...   │ ●已入池│ [认领] [更多▾] │ │
│ └─────────────────────────────────────────────────┘ │
│                        [← 1 2 3 →] 共 45 条          │
└─────────────────────────────────────────────────────┘
```

### 4.2 页面数据四态

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 加载中 | `loading === true` | `<el-skeleton :rows="6" animated />` |
| 错误 | `loading === false && error !== ''` | `<el-alert type="error" :title="error" />` + `<el-button size="small" @click="load">重试</el-button>` |
| 空 | `loading === false && error === '' && items.length === 0` | `<el-empty description="暂无内容需求" />` |
| 有数据 | `loading === false && error === '' && items.length > 0` | `<el-table>` + `<el-pagination>` |

**判断顺序**：先判断 `loading`，再判断 `error`，再判断 `items.length === 0`，最后显示表格。

### 4.3 筛选区

| 控件 | 类型 | 绑定 | 行为 |
|---|---|---|---|
| 搜索框 | `<el-input>` | `keyword` | placeholder="搜索需求编号或标题"，`clearable`，`@keyup.enter="load"`，`@clear="load"` |
| 状态筛选 | `<el-select>` | `statusFilter` | placeholder="全部状态"，`clearable`，`@change="load"` |

状态筛选选项（按现有代码顺序）：
```ts
const STATUS_OPTIONS = [
  { label: '待评估', value: 'submitted' },
  { label: '已入池', value: 'pooled' },
  { label: '已认领', value: 'claimed' },
  { label: '执行中', value: 'executing' },
  { label: '待审核', value: 'pending_review' },
  { label: '已发布', value: 'published' },
  { label: '已确认', value: 'confirmed' },
  { label: '已撤回', value: 'withdrawn' },
  { label: '已驳回', value: 'rejected' },
];
```

### 4.4 表格列定义

| 列 | 宽度 | 内容 |
|---|---|---|
| 需求编号 | 150px | `demand.demandNo`，等宽字体，灰色 |
| 标题 | min-width 200px | `demand.title`，`show-overflow-tooltip` |
| 类型 | 90px | `KIND_LABEL[demand.kind] ?? demand.kind` |
| 期望时间 | 120px | `demand.expectedAt ?? '—'` |
| 提交人 | 90px | `demand.submitterId` |
| 状态 | 110px | 小圆点 + 中文标签 |
| 操作 | 160px，fixed="right" | 主要操作按钮 + 「更多」下拉菜单 |

### 4.5 状态列显示

状态列用「小圆点 + 文字」：

```html
<el-table-column label="状态" width="110">
  <template #default="{ row }">
    <span class="status-cell">
      <span :class="['status-dot', statusDotClass(row.status)]"></span>
      <span>{{ statusMeta(row.status).label }}</span>
    </span>
  </template>
</el-table-column>
```

**状态圆点颜色映射**（用 CSS 变量，不写硬编码色值）：

```ts
function statusDotClass(status: string): string {
  const meta = STATUS_META[status];
  if (!meta) return 'status-dot-default';
  switch (meta.color) {
    case 'success': return 'status-dot-success';
    case 'warning': return 'status-dot-warning';
    case 'danger': return 'status-dot-danger';
    case 'primary': return 'status-dot-primary';
    case 'info': return 'status-dot-info';
    default: return 'status-dot-default';
  }
}
```

CSS：
```css
.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot-default { background: var(--muted); }
.status-dot-success { background: var(--success); }
.status-dot-warning { background: var(--warn); }
.status-dot-danger { background: var(--danger); }
.status-dot-primary { background: var(--accent); }
.status-dot-info { background: var(--meta); }
```

### 4.6 行内操作按钮

**规则**：每行只显示一个主要操作按钮，其余操作放「更多」下拉菜单。

**主要操作优先级**（从高到低，第一个满足条件的作为主要操作）：

```ts
function primaryAction(demand: ContentDemand): { key: string; label: string; type: 'primary' | 'danger' | 'default' } | null {
  if (canReview(demand)) return { key: 'review', label: '评估', type: 'primary' };
  if (canAssign(demand)) return { key: 'assign', label: '指派', type: 'primary' };
  if (canClaim(demand)) return { key: 'claim', label: '认领', type: 'primary' };
  if (canConfirmPublish(demand)) return { key: 'confirmPublish', label: '确认发布', type: 'primary' };
  if (canWithdraw(demand)) return { key: 'withdraw', label: '撤回', type: 'default' };
  if (canDelete(demand)) return { key: 'delete', label: '删除', type: 'danger' };
  return null;
}
```

**次要操作列表**（除主要操作外的所有可用操作）：

```ts
function secondaryActions(demand: ContentDemand): { key: string; label: string; danger?: boolean }[] {
  const all: { key: string; label: string; danger?: boolean; visible: boolean }[] = [
    { key: 'review', label: '评估', visible: canReview(demand) },
    { key: 'assign', label: '指派', visible: canAssign(demand) },
    { key: 'claim', label: '认领', visible: canClaim(demand) },
    { key: 'confirmPublish', label: '确认发布', visible: canConfirmPublish(demand) },
    { key: 'withdraw', label: '撤回', visible: canWithdraw(demand) },
    { key: 'delete', label: '删除', danger: true, visible: canDelete(demand) },
  ];
  const primary = primaryAction(demand);
  return all.filter(a => a.visible && a.key !== primary?.key);
}
```

**操作列模板**：

```html
<el-table-column label="操作" width="160" fixed="right">
  <template #default="{ row }">
    <div class="row-actions">
      <el-button
        v-if="primaryAction(row)"
        :type="primaryAction(row)!.type === 'danger' ? 'danger' : 'primary'"
        size="small"
        @click="handlePrimaryAction(row, primaryAction(row)!.key)"
      >
        {{ primaryAction(row)!.label }}
      </el-button>
      <el-dropdown
        v-if="secondaryActions(row).length > 0"
        trigger="click"
        @command="(key: string) => handleSecondaryAction(row, key)"
      >
        <el-button size="small">
          更多
          <el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              v-for="action in secondaryActions(row)"
              :key="action.key"
              :command="action.key"
              :class="{ 'danger-item': action.danger }"
            >
              {{ action.label }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </template>
</el-table-column>
```

**注意**：`el-table` 插槽里的 `row` 类型是 `DefaultRow`，传给需要具体类型的函数时，在脚本里用接收 `unknown` 并做类型收窄的函数转换：

```ts
function asDemand(row: unknown): ContentDemand {
  return row as ContentDemand;
}
```

模板中调用：`primaryAction(asDemand(row))`。

### 4.7 操作点击行为

| 操作 | 确认方式 | 成功提示 | 失败提示 |
|---|---|---|---|
| 评估 | 打开评估弹窗 | `ElMessage.success('评估已提交')` | `error.value = messageOf(cause)` |
| 指派 | 打开指派弹窗 | `ElMessage.success('指派成功')` | `error.value = messageOf(cause)` |
| 认领 | 无二次确认，直接执行 | `ElMessage.success('认领成功')` | `error.value = messageOf(cause)` |
| 撤回 | `confirmAction('确定撤回该内容需求吗？')` | `ElMessage.success('已撤回')` | `error.value = messageOf(cause)` |
| 确认发布 | `confirmAction('确定确认发布该内容需求吗？')` | `ElMessage.success('已确认发布')` | `error.value = messageOf(cause)` |
| 删除 | `confirmDanger('删除后不可恢复，确定删除该内容需求吗？')` | `ElMessage.success('已删除')` | `error.value = messageOf(cause)` |

**处理函数**：

```ts
async function handlePrimaryAction(demand: ContentDemand, key: string): Promise<void> {
  switch (key) {
    case 'review': openReview(demand); break;
    case 'assign': openAssign(demand); break;
    case 'claim': await handleClaim(demand); break;
    case 'confirmPublish': await handleConfirmPublish(demand); break;
    case 'withdraw': await handleWithdraw(demand); break;
    case 'delete': await handleDelete(demand); break;
  }
}

async function handleSecondaryAction(demand: ContentDemand, key: string): Promise<void> {
  await handlePrimaryAction(demand, key);
}

async function handleClaim(demand: ContentDemand): Promise<void> {
  await runAction(() => claimContentDemand(demand.id), '认领成功');
}

async function handleWithdraw(demand: ContentDemand): Promise<void> {
  const ok = await confirmAction('确定撤回该内容需求吗？', {
    title: '撤回确认',
    confirmText: '撤回',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => withdrawContentDemand(demand.id), '已撤回');
}

async function handleConfirmPublish(demand: ContentDemand): Promise<void> {
  const ok = await confirmAction('确定确认发布该内容需求吗？', {
    title: '确认发布',
    confirmText: '确认发布',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => confirmPublishContentDemand(demand.id), '已确认发布');
}

async function handleDelete(demand: ContentDemand): Promise<void> {
  const ok = await confirmDanger('删除后不可恢复，确定删除该内容需求吗？', {
    title: '删除确认',
    confirmText: '删除',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => deleteContentDemand(demand.id), '已删除');
}
```

### 4.8 新建内容需求弹窗

```html
<el-dialog
  v-model="createVisible"
  title="新建内容需求"
  width="560px"
  :close-on-click-modal="false"
  @close="createVisible = false"
>
  <ContentDemandForm
    :submitting="submitting"
    @submit="submitCreate"
    @cancel="createVisible = false"
  />
</el-dialog>
```

### 4.9 评估弹窗

```html
<ContentDemandReviewDialog
  v-model:visible="reviewVisible"
  :submitting="submitting"
  @submit="submitReview"
  @cancel="reviewVisible = false"
/>
```

### 4.10 指派弹窗

```html
<ContentDemandAssignDialog
  v-model:visible="assignVisible"
  :submitting="submitting"
  @submit="submitAssign"
  @cancel="assignVisible = false"
/>
```

### 4.11 分页

```html
<el-pagination
  v-model:current-page="page"
  :page-size="pageSize"
  :total="total"
  layout="prev, pager, next, total"
  @current-change="handlePageChange"
/>
```

### 4.12 无权限状态

```html
<el-alert
  v-if="!canView"
  type="error"
  :closable="false"
  title="无权限访问内容需求（403）"
/>
```

---

## 5 权限矩阵

### 5.1 页面级权限

| 区块 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面可见 | 有 `content.request.create` 时可见 | 有 `content.request.claim` 时可见 | 有 `content.request.claim` 时可见 | 有 `content.request.review`/`assign` 时可见 | 有任意内容权限时可见 |
| 无权限提示 | 无权限时显示 403 alert | 同左 | 同左 | 同左 | 同左 |
| 新建按钮 | 有 `content.request.create` 时显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |

### 5.2 行内操作权限

| 操作 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 评估 | 隐藏（提交人自己看不到） | 隐藏 | 隐藏 | 有 `content.request.review` 且非提交人且状态=submitted 时显示 | 同经理 |
| 指派 | 隐藏 | 隐藏 | 隐藏 | 有 `content.request.assign` 且状态=pooled 时显示 | 同经理 |
| 认领 | 隐藏 | 有 `content.request.claim` 且状态=pooled 时显示 | 同工程师 | 同工程师 | 同工程师 |
| 撤回 | 提交人且状态=submitted 时显示 | 提交人且状态=submitted 时显示 | 同左 | 同左 | 同左 |
| 确认发布 | 提交人且状态=published 时显示 | 同左 | 同左 | 同左 | 同左 |
| 删除 | 隐藏 | 隐藏 | 隐藏 | 有 `content.request.delete` 且状态=submitted/withdrawn 时显示 | 同经理 |

**规则**：无权限的按钮用 `v-if` 隐藏，不显示灰色按钮，不点了才报错。

---

## 6 业务规则与边界情况

### 6.1 状态中文映射

| 英文枚举 | 中文 | 圆点颜色 |
|---|---|---|
| draft | 草稿 | 灰色（--muted） |
| submitted | 待评估 | 橙色（--warn） |
| pooled | 已入池 | 蓝色（--meta） |
| rejected | 已驳回 | 红色（--danger） |
| withdrawn | 已撤回 | 灰色（--muted） |
| claimed | 已认领 | 主色（--accent） |
| executing | 执行中 | 主色（--accent） |
| pending_review | 待审核 | 橙色（--warn） |
| published | 已发布 | 绿色（--success） |
| confirmed | 已确认 | 绿色（--success） |

### 6.2 类型中文映射

| 英文枚举 | 中文 |
|---|---|
| ARTICLE | 文档 |
| VIDEO | 视频 |
| TUTORIAL | 课程 |
| CASE_STUDY | 案例 |
| WHITEPAPER | 白皮书 |
| OTHER | 其他 |

### 6.3 边界情况

1. **未知状态**：如果后端返回了 `STATUS_META` 中没有的状态，显示原始英文值，圆点用灰色。
2. **未知类型**：如果后端返回了 `KIND_LABEL` 中没有的类型，显示原始英文值。
3. **expectedAt 为 null**：显示 `—`。
4. **submitterId 为 0**：显示 `0`（不做特殊处理）。
5. **搜索关键词**：`listContentDemands` 内部已做前端过滤（按 demandNo 和 title 小写匹配），页面只需传 `keyword` 参数。
6. **分页**：`pageSize` 固定为 20，不可修改。
7. **提交中**：`submitting === true` 时，所有操作按钮和弹窗提交按钮禁用，防止重复提交。
8. **弹窗关闭**：`el-dialog` 的 `@close` 事件在点击 X、按 ESC、点击遮罩（如果 `close-on-click-modal` 为 true）时触发。本页所有弹窗设置 `:close-on-click-modal="false"`，防止误关。
9. **删除确认**：用户取消确认时，不执行任何操作，不显示任何提示。
10. **撤回确认**：用户取消确认时，不执行任何操作，不显示任何提示。
11. **确认发布确认**：用户取消确认时，不执行任何操作，不显示任何提示。
12. **认领无确认**：认领操作直接执行，不弹确认框（与现有行为一致）。
13. **评估弹窗驳回**：选择「驳回」时理由必填，否则提交按钮禁用。
14. **指派弹窗**：用户 ID 必须是正整数，否则提交按钮禁用并显示错误提示。
15. **新建表单**：标题、目标受众、期望时间必填，否则提交按钮禁用并显示错误提示。

---

## 7 必须新增或更新的测试用例清单

### 7.1 测试环境变更

- 移除 `TeleportStub`，改用 `attachTo: document.body`。
- mount 时 `global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）。
- 新增 `vi.mock('../../utils/confirm')`，mock `confirmDanger` 和 `confirmAction` 返回 `true` 或 `false`。

### 7.2 保留的现有用例（断言意图不变）

1. **`content demand actions > 销售/经理/工程师按权限显示操作，提交人看不到评估`**
   - 断言：销售看到「新建内容需求」和「撤回」，看不到「评估」「指派」「认领」；经理看到「评估」；pooled 状态看到「指派」「认领」；工程师看到「认领」。

2. **`content demand actions > 列表加载、撤回、认领与新建提交`**
   - 断言：列表显示标题；撤回调用 `withdrawContentDemand(1)`；认领调用 `claimContentDemand(1)`；新建表单提交调用 `createContentDemand` 并包含正确字段。

3. **`content demand actions > 空态、加载与错误`**
   - 断言：空数据显示「暂无内容需求」；加载中显示「内容需求加载中」；错误显示「加载内容需求失败」。

4. **`content self review hidden > 提交人即使有评估权限也看不到评估按钮`**
   - 断言：提交人看不到「评估」按钮。

### 7.3 新增用例

1. **`content demand view > 状态列显示中文标签`**
   - 前置：`mockedList` 返回 `[demand({ status: 'executing' })]`。
   - 触发：mount 后 `flushPromises`。
   - 断言：`wrapper.text()` 包含「执行中」，不包含「EXECUTING」。

2. **`content demand view > 删除操作需要二次确认`**
   - 前置：`mockedList` 返回 `[demand({ status: 'withdrawn' })]`，用户有 `content.request.delete` 权限，`confirmDanger` mock 返回 `false`。
   - 触发：打开「更多」菜单，点击「删除」。
   - 断言：`confirmDanger` 被调用；`deleteContentDemand` 未被调用。

3. **`content demand view > 删除确认后执行删除`**
   - 前置：`mockedList` 返回 `[demand({ status: 'withdrawn' })]`，用户有 `content.request.delete` 权限，`confirmDanger` mock 返回 `true`。
   - 触发：打开「更多」菜单，点击「删除」。
   - 断言：`confirmDanger` 被调用；`deleteContentDemand` 被调用，参数为 `1`。

4. **`content demand view > 撤回操作需要确认`**
   - 前置：`mockedList` 返回 `[demand()]`（status=submitted，submitterId=9），用户是提交人，`confirmAction` mock 返回 `false`。
   - 触发：点击「撤回」按钮。
   - 断言：`confirmAction` 被调用；`withdrawContentDemand` 未被调用。

5. **`content demand view > 更多菜单包含次要操作`**
   - 前置：`mockedList` 返回 `[demand({ status: 'pooled' })]`，用户有 `content.request.assign` 和 `content.request.claim` 权限。
   - 触发：mount 后 `flushPromises`，点击「更多」按钮，等待 dropdown 渲染。
   - 断言：dropdown 菜单中包含「指派」（因为「认领」是主要操作，「指派」是次要操作）。

6. **`content demand form > 类型下拉包含全部 6 个选项`**
   - 前置：打开新建弹窗。
   - 触发：点击类型下拉框。
   - 断言：下拉框包含「文档」「视频」「课程」「案例」「白皮书」「其他」6 个选项。

### 7.4 测试注意事项

- **el-dropdown 菜单**：`el-dropdown` 设了 `trigger="click"`，菜单点击后延迟渲染。测试打开菜单后要用 `await flushPromises()` 或 `await nextTick()` 等待菜单渲染完成。
- **el-dialog**：会 teleport 到 body，测试用 `attachTo: document.body` 并从 `document.body` 查元素。
- **el-select**：在 jsdom 里需要 `attachTo: document.body` 才能正常渲染下拉选项。
- **按钮查找**：Element Plus 按钮渲染为 `<button>`，但「更多」菜单里的按钮在 dropdown 里，需要先打开菜单再查找。
- **不得使用** `skip`、`only`、`todo`。

---

## 8 明确不准动的地方

1. **`apps/web/src/api/content.ts`**：不修改任何 API 函数、类型定义、请求参数、返回字段。
2. **`apps/web/src/router/**`**：不修改路由。
3. **`apps/web/src/stores/**`**：不修改 stores。
4. **`apps/web/src/layout/**`**：不修改布局。
5. **`apps/web/src/components/base/**`**：不修改、不删除手写基础组件。
6. **`apps/web/src/components/form/**`**：不修改、不删除手写表单组件。
7. **`apps/web/src/components/content/ContentDemandActions.vue`**：本任务不修改此文件内容（只是不再被引用）。
8. **`apps/web/src/utils/confirm.ts`**：不修改。
9. **`apps/web/src/styles/tokens.css`**：不修改。
10. **`apps/api/**`**、**`packages/shared/**`**：不修改。
11. **其他页面**：不修改。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **`ContentDemandView.vue` 不再 import 任何 `components/base/` 或 `components/form/` 下的组件**：`grep -n "components/base\|components/form" apps/web/src/views/ContentDemandView.vue` 无输出。
2. **`ContentDemandView.vue` 不再 import `ContentDemandActions`**：`grep -n "ContentDemandActions" apps/web/src/views/ContentDemandView.vue` 无输出。
3. **列表使用 `<el-table>`**：`grep -n "<el-table" apps/web/src/views/ContentDemandView.vue` 有输出。
4. **筛选使用 `<el-select>` 和 `<el-input>`**：`grep -n "<el-select\|<el-input" apps/web/src/views/ContentDemandView.vue` 有输出。
5. **分页使用 `<el-pagination>`**：`grep -n "<el-pagination" apps/web/src/views/ContentDemandView.vue` 有输出。
6. **弹窗使用 `<el-dialog>`**：`grep -n "<el-dialog" apps/web/src/views/ContentDemandView.vue apps/web/src/components/content/ContentDemandAssignDialog.vue apps/web/src/components/content/ContentDemandForm.vue apps/web/src/components/content/ContentDemandReviewDialog.vue` 有输出。
7. **状态列显示中文**：`STATUS_META` 中所有状态的 `label` 均为中文；模板中状态列使用 `statusMeta(row.status).label`。
8. **危险操作（删除）使用 `confirmDanger`**：`grep -n "confirmDanger" apps/web/src/views/ContentDemandView.vue` 有输出。
9. **撤回和确认发布使用 `confirmAction`**：`grep -n "confirmAction" apps/web/src/views/ContentDemandView.vue` 有输出。
10. **提示使用 `ElMessage`**：`grep -n "ElMessage" apps/web/src/views/ContentDemandView.vue` 有输出；`grep -n "BaseToast\|toastVisible\|toastMessage" apps/web/src/views/ContentDemandView.vue` 无输出。
11. **行内操作只有一个主要按钮 + 「更多」下拉**：模板中操作列有 `primaryAction(row)` 按钮和 `secondaryActions(row).length > 0` 时的 `el-dropdown`。
12. **无权限按钮用 `v-if` 隐藏**：所有操作按钮都有 `v-if` 条件，没有 `disabled` 属性用于权限控制。
13. **`ContentDemandForm.vue` 类型下拉包含 6 个选项**：`grep -n "CASE_STUDY\|WHITEPAPER" apps/web/src/components/content/ContentDemandForm.vue` 有输出。
14. **测试全部通过**：`cd apps/web && npx vitest run src/components/content/content-demand.spec.ts` 退出码为 0。
15. **测试无 skip/only/todo**：`grep -n "\.skip\|\.only\|\.todo" apps/web/src/components/content/content-demand.spec.ts` 无输出。
16. **测试 mock 了 confirm 工具**：`grep -n "vi.mock.*confirm" apps/web/src/components/content/content-demand.spec.ts` 有输出。
17. **测试 mount 时加了 ElementPlus 插件**：`grep -n "ElementPlus" apps/web/src/components/content/content-demand.spec.ts` 有输出。
18. **测试使用 `attachTo: document.body`**：`grep -n "attachTo" apps/web/src/components/content/content-demand.spec.ts` 有输出。
19. **测试不使用 Teleport stub**：`grep -n "TeleportStub\|stubs.*Teleport" apps/web/src/components/content/content-demand.spec.ts` 无输出。
20. **`ContentDemandActions.vue` 文件未被修改**：`git diff --name-only` 不包含 `apps/web/src/components/content/ContentDemandActions.vue`。
21. **`api/content.ts` 未被修改**：`git diff --name-only` 不包含 `apps/web/src/api/content.ts`。
22. **router 和 stores 未被修改**：`git diff --name-only` 不包含 `apps/web/src/router/` 或 `apps/web/src/stores/` 下的文件。