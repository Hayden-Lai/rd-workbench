# EP-05 第 0 轮 product 原始回复（2026-12-15 16:33:40 北京时间）

# EP-05 支持单详情迁移到 Element Plus 规格

## 1 目标与范围

把支持单详情页从手写基础组件迁移到 Element Plus，按 Plane/Zammad 风格重做布局：左侧正文与时间线，右侧属性栏。后端接口、请求参数、返回字段一律不变。

**范围**：
- 改 3 个文件：`SupportDetailView.vue`、`SupportTimeline.vue`、`SupportActions.vue`
- 不动后端、api、router、stores、其他页面

**不做**：
- 不新增后端能力
- 不改 SupportListView、SupportNewView、标签组件
- 不做看板拖拽

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/support/SupportDetailView.vue`（重写）

**改动**：
- 移除所有 `components/base/*` 导入（BaseCard、BaseEmpty、BaseError、BaseLoading）
- 移除 `SupportStatusTag`、`SupportPriorityTag`、`SupportTierTag` 导入，改用 Element Plus 的 `el-tag`
- 布局改为两栏：左侧正文（基本信息 + 时间线），右侧属性栏（状态、优先级、档位、提交人、处理人、创建/更新时间）
- 内部评估区块改为琥珀色卡片，带「仅内部可见」徽标，销售不渲染
- 操作区移到页面顶部（标题右侧），主按钮一个，次要操作放「更多」el-dropdown
- 需要填写的操作（回复内容、分级原因）用 el-dialog + el-form
- 危险操作（关闭、驳回）红色 + confirmDanger
- 窄屏（< 1024px）右栏折到下面

**保留**：
- 所有 script 里的状态、computed、方法逻辑不变
- `load()`、`run()`、`handleEvaluate`、`handleApprove`、`handleTransition`、`handleClaim`、`handleProcess`、`handleAccept`、`handleClose`、`handleSubmitEvidence`、`handleConfirm`、`handleReopen` 方法签名不变
- `internalFields`、`assigneeLabel`、`internalNote`、`linkedTask`、`submitterLabel` computed 不变
- `loadSubmitterName`、`loadUserNames`、`messageOf` 方法不变

### 2.2 `apps/web/src/components/support/SupportTimeline.vue`（重写）

**改动**：
- 移除 `BaseEmpty`、`BaseTag` 导入
- 改用 Element Plus 的 `el-empty`、`el-tag`
- 时间线样式改为 Plane 风格：系统事件灰色单行，备注用气泡
- 内部备注（note 以「内部备注：」开头）用琥珀色气泡 + 「仅内部可见」徽标
- 销售角色不渲染内部备注气泡（通过 prop 传入 `isSales`）

**新增 prop**：
```typescript
const props = defineProps<{
  events: SupportEvent[];
  userNames?: Record<number, string>;
  isSales?: boolean;
}>();
```

**保留**：
- `operatorLabel`、`EVENT_LABEL`、`STATUS_LABEL`、`statusLabel`、`formatTime` 函数不变

### 2.3 `apps/web/src/components/support/SupportActions.vue`（重写）

**改动**：
- 移除 `BaseButton` 导入
- 改用 Element Plus 的 `el-button`、`el-dropdown`、`el-dialog`、`el-form`、`el-select`
- 主按钮只有一个（按状态与角色），次要操作放「更多」el-dropdown
- 危险操作（关闭、驳回）红色 + confirmDanger
- 需要填写的操作（提交证据、分级原因）用 el-dialog + el-form
- 无权限 v-if 隐藏

**保留**：
- 所有 props、emit、computed 逻辑不变
- `TIER_OPTIONS`、`SelectableTier`、`SupportEvidencePayload` 类型不变
- `canEvaluate`、`canApprove`、`canClaim`、`canProcess`、`canSubmitEvidence`、`canAccept`、`canClose`、`canConfirm`、`canReopen` computed 不变
- `evidence`、`selectedTier` 状态不变

**新增**：
- `confirmDanger` 导入（从 `@/utils/confirm`）
- `ElMessage` 导入（从 `element-plus`）
- 对话框状态：`dialogVisible`、`dialogType`（'evidence' | 'reject' | 'evaluate'）

## 3 现有代码原文摘录

### 3.1 API 函数签名（来源：`apps/web/src/api/support.ts`）

```typescript
export type SupportTicketStatus =
  | 'pending_evaluation'
  | 'claimed'
  | 'processing'
  | 'pending_rd_acceptance'
  | 'pending_review'
  | 'closed'
  | 'cancelled';

export type SupportTicketPriority = 'P0' | 'P1' | 'P2' | 'P3';
export type SupportTicketTier = 'S1' | 'S2' | 'S2L' | 'PROJECT';

export interface SupportTicket {
  id: string;
  ticketNo: string;
  title: string;
  customer: string;
  model: string | null;
  fwVersion: string | null;
  issue: string;
  repro: string | null;
  expectedAt: string | null;
  contact: string | null;
  priority: SupportTicketPriority;
  tier: SupportTicketTier;
  status: SupportTicketStatus;
  tierStatus?: string | null;
  submitterId?: number;
  assigneeId?: number | null;
  rootCause?: string | null;
  action?: string | null;
  verification?: string | null;
  isInternal?: boolean;
  isDuplicate?: boolean;
  confirmedAt?: string | null;
  submitterName: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportEvent {
  id: number;
  ticketId: number;
  eventType: string;
  fromStatus: string | null;
  toStatus: string;
  operatorId: number;
  note: string | null;
  createdAt: string;
}

export async function getSupportTicket(id: string): Promise<SupportTicket>
export async function getSupportEvents(id: string): Promise<SupportEvent[]>
export async function listSupportTickets(params: SupportTicketListParams = {}): Promise<SupportTicketListResponse>
export function transitionTicket(id: string, to: SupportTransitionTarget, note?: string): Promise<unknown>
export function claimSupportTicket(id: string): Promise<unknown>
export function startSupportTicket(id: string): Promise<unknown>
export function submitSupportAcceptance(id: string, evidence: { rootCause: string; action: string; verification: string }): Promise<unknown>
export function approveTier(id: string, approve: boolean, reason?: string): Promise<unknown>
export function confirmSupportTicket(id: string): Promise<unknown>
export function reopenSupportTicket(id: string, reason: string): Promise<unknown>
export function evaluateTier(id: string, tier?: 'S1' | 'S2' | 'S2L'): Promise<unknown>
```

### 3.2 现有 props/emit（来源：`apps/web/src/components/support/SupportActions.vue`）

```typescript
const props = withDefaults(
  defineProps<{
    ticket: SupportTicket;
    currentUser: {
      id: number;
      roles: RoleCode[];
      permissions: string[];
    };
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  evaluate: [tier: SelectableTier];
  approve: [approve: boolean];
  claim: [];
  process: [];
  submitEvidence: [evidence: SupportEvidencePayload];
  accept: [];
  close: [];
  confirm: [];
  reopen: [];
}>();
```

### 3.3 现有状态→操作规则（来源：`apps/web/src/components/support/SupportActions.vue`）

```typescript
const canEvaluate = computed(
  () =>
    !isSales.value &&
    props.ticket.status === 'pending_evaluation' &&
    hasPerm('support.evaluate'),
);

const canApprove = computed(
  () =>
    props.ticket.tier === 'S2' &&
    props.ticket.tierStatus === 'pending' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClaim = computed(
  () =>
    props.ticket.status === 'pending_evaluation' &&
    props.ticket.assigneeId == null &&
    hasPerm('support.claim'),
);

const canProcess = computed(
  () =>
    props.ticket.status === 'claimed' &&
    props.ticket.assigneeId === props.currentUser.id &&
    (hasPerm('support.claim') || hasPerm('support.assign')),
);

const canSubmitEvidence = computed(
  () =>
    props.ticket.status === 'processing' &&
    props.ticket.assigneeId === props.currentUser.id &&
    hasPerm('support.claim'),
);

const canAccept = computed(
  () =>
    props.ticket.status === 'pending_rd_acceptance' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClose = computed(
  () =>
    props.ticket.status === 'pending_review' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canConfirm = computed(
  () =>
    isSales.value &&
    props.ticket.status === 'closed' &&
    props.ticket.confirmedAt == null &&
    props.ticket.submitterId === props.currentUser.id,
);

const canReopen = computed(
  () =>
    isSales.value &&
    isOwnSubmitter.value &&
    props.ticket.status === 'closed' &&
    withinReopenWindow.value,
);
```

### 3.4 确认弹窗函数（来源：`apps/web/src/utils/confirm.ts`）

```typescript
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 主色确认按钮，其余同上
```

### 3.5 权限判断（来源：`apps/web/src/composables/usePermission.ts`）

```typescript
export function usePermission() {
  const sessionStore = useSessionStore();
  const permissions = computed(() => sessionStore.permissions);

  function hasPermission(code: string): boolean {
    return sessionStore.hasPermission(code);
  }

  return { hasPermission, permissions };
}
```

### 3.6 角色判断（来源：`apps/web/src/stores/session.ts`）

```typescript
const ROLE_CODES: readonly string[] = ['boss', 'manager', 'group_leader', 'engineer', 'sales_ops'];
```

## 4 页面与交互定义

### 4.1 整体布局

```
┌─────────────────────────────────────────────────────────┐
│ 标题 + 单号                    [状态标签] [主按钮] [更多▼] │
├──────────────────────────────┬──────────────────────────┤
│ 左侧（flex: 1）              │ 右侧属性栏（280px）       │
│ ┌────────────────────────┐  │ ┌──────────────────────┐ │
│ │ 基本信息卡片            │  │ │ 属性卡片              │ │
│ │ 客户/型号/固件/问题描述  │  │ │ 状态                  │ │
│ │ 期望时间/联系人         │  │ │ 优先级                │ │
│ └────────────────────────┘  │ │ 档位                  │ │
│ ┌────────────────────────┐  │ │ 提交人                │ │
│ │ 内部评估（琥珀色卡片）   │  │ │ 处理人                │ │
│ │ 仅内部可见              │  │ │ 创建时间              │ │
│ └────────────────────────┘  │ │ 更新时间              │ │
│ ┌────────────────────────┐  │ └──────────────────────┘ │
│ │ 事件时间线              │  │                          │
│ └────────────────────────┘  │                          │
└──────────────────────────────┴──────────────────────────┘
```

窄屏（< 1024px）：右栏折到左侧下方，宽度 100%。

### 4.2 四态判断

**页面整体**：
- 加载中：`loading === true` → 显示 `el-skeleton`（3 行）
- 错误：`!canView` → 显示 `el-empty`，描述「无权限查看支持单（403）」
- 错误：`error !== ''` → 显示 `el-result`（error），带「重试」按钮
- 空：`!ticket` → 显示 `el-empty`，描述「暂无支持单数据」
- 有数据：渲染完整页面

**时间线**：
- 加载中：`loading === true` → 显示 `el-skeleton`（2 行）
- 错误：`error !== ''` → 不渲染时间线（页面整体已显示错误）
- 空：`events.length === 0` → 显示 `el-empty`，描述「暂无事件记录」
- 有数据：渲染时间线列表

**内部评估**：
- 销售：不渲染（`v-if="!isSales"`）
- 非销售 + 有数据：渲染琥珀色卡片
- 非销售 + 无数据：渲染琥珀色卡片，显示「尚未评估」

### 4.3 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 主按钮 | 页面顶部右侧 | 按状态变化（见下表） | 按状态与角色（见下表） | 执行对应操作 | ElMessage.success | ElMessage.error |
| 更多菜单 | 页面顶部右侧 | 「更多」 | 有次要操作时 | 展开下拉菜单 | - | - |
| 关闭 | 更多菜单 | 「关闭」 | `canClose` | confirmDanger → emit('close') | 「已关闭」 | 「关闭失败」 |
| 驳回 | 更多菜单 | 「驳回」 | `canApprove` | 打开驳回对话框 | - | - |
| 重开 | 更多菜单 | 「重开」 | `canReopen` | confirmAction → emit('reopen') | 「已申请重开」 | 「重开失败」 |

**主按钮文案与行为**：

| 状态 | 角色 | 主按钮文案 | 点击后行为 |
|---|---|---|---|
| pending_evaluation | 非销售 + 有 support.evaluate 权限 | 「评估档位」 | 打开评估对话框（选择 S1/S2/S2L） |
| pending_evaluation | 非销售 + 有 support.claim 权限 + 未分配 | 「认领」 | emit('claim') |
| claimed | 处理人本人 | 「开始处理」 | emit('process') |
| processing | 处理人本人 | 「提交处理证据」 | 打开证据对话框（根因/动作/验证） |
| pending_rd_acceptance | 经理/BOSS | 「研发验收」 | emit('accept') |
| pending_review | 经理/BOSS | 「关闭」 | confirmDanger → emit('close') |
| closed | 销售 + 未确认 + 本人提交 | 「销售确认」 | emit('confirm') |
| closed | 销售 + 本人提交 + 7 天内 | 「重开」 | confirmAction → emit('reopen') |
| S2 + tierStatus=pending | 经理/BOSS | 「审批通过」 | emit('approve', true) |

**主按钮优先级**（多个条件同时满足时，按此顺序取第一个）：
1. canApprove（审批通过）
2. canEvaluate（评估档位）
3. canClaim（认领）
4. canProcess（开始处理）
5. canSubmitEvidence（提交处理证据）
6. canAccept（研发验收）
7. canClose（关闭）
8. canConfirm（销售确认）
9. canReopen（重开）

### 4.4 对话框定义

**评估对话框**（`dialogType === 'evaluate'`）：
- 标题：「评估档位」
- 表单：档位（el-select，选项 S1/S2/S2L）
- 按钮：取消（secondary）、确定（primary）
- 确定后：emit('evaluate', selectedTier)，关闭对话框

**驳回对话框**（`dialogType === 'reject'`）：
- 标题：「驳回」
- 表单：驳回原因（el-input type="textarea"，必填）
- 按钮：取消（secondary）、确定（danger）
- 确定后：emit('approve', false)，关闭对话框

**证据对话框**（`dialogType === 'evidence'`）：
- 标题：「提交处理证据」
- 表单：根因（textarea，必填）、处理动作（textarea，必填）、验证结果（textarea，必填）
- 按钮：取消（secondary）、确定（primary）
- 确定后：emit('submitEvidence', evidence)，关闭对话框

### 4.5 时间线样式

- 系统事件（eventType 不是 note）：灰色单行，小圆点 + 事件类型 + 状态变更 + 时间
- 内部备注（note 以「内部备注：」开头）：琥珀色气泡，带「仅内部可见」徽标
- 其他备注：白色气泡
- 销售角色：不渲染内部备注气泡

## 5 权限矩阵

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 基本信息 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 优先级 | 隐藏 | 显示 | 显示 | 显示 | 显示 |
| 档位 | 隐藏 | 显示 | 显示 | 显示 | 显示 |
| 内部评估 | 隐藏 | 显示 | 显示 | 显示 | 显示 |
| 时间线（对客） | 显示 | 显示 | 显示 | 显示 | 显示 |
| 时间线（内部备注） | 隐藏 | 显示 | 显示 | 显示 | 显示 |
| 评估档位 | 隐藏 | 显示（有权限） | 显示（有权限） | 显示（有权限） | 显示（有权限） |
| 认领 | 隐藏 | 显示（有权限） | 显示（有权限） | 显示（有权限） | 显示（有权限） |
| 开始处理 | 隐藏 | 显示（本人） | 显示（本人） | 显示（本人） | 显示（本人） |
| 提交证据 | 隐藏 | 显示（本人） | 显示（本人） | 显示（本人） | 显示（本人） |
| 研发验收 | 隐藏 | 隐藏 | 隐藏 | 显示 | 显示 |
| 关闭 | 隐藏 | 隐藏 | 隐藏 | 显示 | 显示 |
| 审批通过/驳回 | 隐藏 | 隐藏 | 隐藏 | 显示 | 显示 |
| 销售确认 | 显示（本人） | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 重开 | 显示（本人） | 隐藏 | 隐藏 | 隐藏 | 隐藏 |

## 6 业务规则与边界情况

1. **主按钮唯一**：任何时刻页面顶部只有一个 `type="primary"` 按钮。
2. **危险操作确认**：关闭、驳回必须调用 `confirmDanger`，确认后才执行。
3. **销售看不到内部评估**：`v-if="!isSales"` 控制，不渲染 DOM。
4. **内部备注在时间线中**：note 以「内部备注：」开头的事件，销售不渲染。
5. **窄屏折行**：< 1024px 时右栏折到下方。
6. **加载中禁用**：`actionLoading === true` 时所有操作按钮禁用。
7. **错误提示**：操作失败用 `ElMessage.error(messageOf(cause))`。
8. **成功提示**：操作成功后 `ElMessage.success`，然后 `load()` 刷新。
9. **空状态**：时间线空显示「暂无事件记录」；内部评估空显示「尚未评估」。
10. **时间格式化**：使用 `SupportTimeline.vue` 中现有的 `formatTime` 函数（Asia/Shanghai 时区）。

## 7 必须新增或更新的测试用例清单

### 7.1 `SupportDetailView.spec.ts`（更新）

保留已有用例名，新增：

```typescript
describe('SupportDetailView - 销售看不到内部评估区块', () => {
  it('销售角色不渲染内部评估卡片', async () => {
    // 前置：mock session store，roles 包含 sales_ops
    // 触发：mount 组件
    // 断言：wrapper.find('[aria-label="内部评估"]').exists() === false
  });
});

describe('SupportDetailView - 主按钮只有一个', () => {
  it('页面顶部只有一个 primary 按钮', async () => {
    // 前置：mock ticket 状态为 pending_evaluation，非销售角色
    // 触发：mount 组件
    // 断言：wrapper.findAll('.el-button--primary').length === 1
  });
});
```

### 7.2 `SupportActions.spec.ts`（更新）

保留已有用例名，新增：

```typescript
describe('SupportActions - 危险操作需确认', () => {
  it('关闭操作调用 confirmDanger', async () => {
    // 前置：mock confirmDanger 返回 true，ticket 状态 pending_review，经理角色
    // 触发：点击「关闭」按钮
    // 断言：confirmDanger 被调用，emit('close') 被触发
  });

  it('驳回操作调用 confirmDanger', async () => {
    // 前置：mock confirmDanger 返回 true，ticket tier=S2 tierStatus=pending，经理角色
    // 触发：点击「驳回」按钮
    // 断言：confirmDanger 被调用，emit('approve', false) 被触发
  });
});

describe('SupportActions - 主按钮唯一', () => {
  it('任意状态下只有一个 primary 按钮', async () => {
    // 前置：mock 各种状态
    // 触发：mount 组件
    // 断言：wrapper.findAll('.el-button--primary').length === 1
  });
});
```

### 7.3 `SupportTimeline.spec.ts`（更新）

保留已有用例名，新增：

```typescript
describe('SupportTimeline - 内部备注', () => {
  it('销售角色不渲染内部备注气泡', async () => {
    // 前置：events 包含 note 以「内部备注：」开头的事件，isSales=true
    // 触发：mount 组件
    // 断言：wrapper.find('[aria-label="内部备注"]').exists() === false
  });

  it('非销售角色渲染内部备注气泡', async () => {
    // 前置：events 包含 note 以「内部备注：」开头的事件，isSales=false
    // 触发：mount 组件
    // 断言：wrapper.find('[aria-label="内部备注"]').exists() === true
  });
});
```

## 8 明确不准动的地方

- `apps/web/src/api/support.ts`（API 函数）
- `apps/web/src/api/client.ts`（HTTP 客户端）
- `apps/web/src/stores/session.ts`（会话状态）
- `apps/web/src/composables/usePermission.ts`（权限判断）
- `apps/web/src/router/`（路由）
- `apps/web/src/views/support/SupportListView.vue`（列表页）
- `apps/web/src/views/support/SupportNewView.vue`（新建页）
- `apps/web/src/components/support/SupportStatusTag.vue`（状态标签）
- `apps/web/src/components/support/SupportPriorityTag.vue`（优先级标签）
- `apps/web/src/components/support/SupportTierTag.vue`（档位标签）
- `apps/web/src/components/base/`（基础组件，其他页面还在用）
- `apps/web/src/utils/confirm.ts`（确认弹窗工具）
- 后端接口、请求参数、返回字段

## 9 DoD（每条可直接对照代码或命令判定）

1. `SupportDetailView.vue` 中不再 import `components/base/*` 的任何组件。
2. `SupportDetailView.vue` 中不再 import `SupportStatusTag`、`SupportPriorityTag`、`SupportTierTag`。
3. `SupportDetailView.vue` 使用 `el-tag` 显示状态、优先级、档位。
4. `SupportDetailView.vue` 布局为两栏（左正文右属性栏），窄屏（< 1024px）右栏折到下方。
5. `SupportDetailView.vue` 中内部评估区块有 `v-if="!isSales"`，销售不渲染。
6. `SupportDetailView.vue` 中内部评估区块使用琥珀色样式（CSS 变量 `--warn-soft`、`--warn-border`）。
7. `SupportActions.vue` 中不再 import `BaseButton`。
8. `SupportActions.vue` 使用 `el-button`、`el-dropdown`、`el-dialog`、`el-form`。
9. `SupportActions.vue` 中主按钮只有一个（`type="primary"`），按状态与角色显示。
10. `SupportActions.vue` 中危险操作（关闭、驳回）调用 `confirmDanger`。
11. `SupportActions.vue` 中需要填写的操作（证据、驳回原因）使用 `el-dialog` + `el-form`。
12. `SupportActions.vue` 中无权限的按钮用 `v-if` 隐藏，不显示灰色。
13. `SupportTimeline.vue` 中不再 import `BaseEmpty`、`BaseTag`。
14. `SupportTimeline.vue` 使用 `el-empty`、`el-tag`。
15. `SupportTimeline.vue` 中内部备注（note 以「内部备注：」开头）用琥珀色气泡 + 「仅内部可见」徽标。
16. `SupportTimeline.vue` 中销售角色不渲染内部备注气泡（通过 `isSales` prop）。
17. 所有页面不出现 `window.prompt`、`window.confirm`、`window.alert`。
18. 所有 HTTP 请求仍走 `apps/web/src/api/*.ts`，页面里不直接 fetch。
19. 已有测试用例名全部保留，新增测试用例通过。
20. 运行 `npm run test` 无失败。
21. 运行 `npm run lint` 无错误。
22. 运行 `npm run build` 成功。