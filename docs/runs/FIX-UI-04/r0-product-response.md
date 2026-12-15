# FIX-UI-04 第 0 轮 product 原始回复（2026-12-16 02:17:07 北京时间）

# FIX-UI-04 销售首页「内容需求」列表状态显示中文

## 1 目标与范围

销售首页 `SalesHomeCard.vue` 的「内容需求」列表里，状态列现在会显示英文 `CLAIMED`、`EXECUTING` 等大写值。原因是后端 `content_demand.status` 存的是大写值（迁移 0017），而组件里 `CONTENT_STATUS_LABEL` 的键是小写，直接查表查不到就原样显示了英文。

本次只做一件事：**让销售首页内容需求列表的状态永远显示中文**。

范围：
- 只改 `apps/web/src/components/dashboard/SalesHomeCard.vue`
- 只追加测试到 `apps/web/src/components/dashboard/SalesHomeCard.spec.ts`
- 不改 API、不改 `ContentDemandView.vue`、不改其他卡片、不改后端

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/components/dashboard/SalesHomeCard.vue`（修改）

改两处：

1. **查表前把状态转小写**：模板里现在写的是
   ```
   {{ CONTENT_STATUS_LABEL[demand.status] ?? demand.status }}
   ```
   改成先 `demand.status.toLowerCase()` 再查表，查不到显示「未知状态」。

2. **补齐 `CONTENT_STATUS_LABEL` 映射表**：把后端迁移 0017 里可能出现的所有状态都映射成中文。迁移 0017 的取值是：
   `DRAFT, SUBMITTED, UNDER_REVIEW, APPROVED, POOLED, ASSIGNED, CLAIMED, IN_PROGRESS, EXECUTING, PENDING_REVIEW, DONE, PUBLISHED, CONFIRMED, WITHDRAWN, REJECTED`

   转小写后是：`draft, submitted, under_review, approved, pooled, assigned, claimed, in_progress, executing, pending_review, done, published, confirmed, withdrawn, rejected`

   现有 `CONTENT_STATUS_LABEL` 已有：`draft, submitted, pooled, rejected, withdrawn, claimed, executing, pending_review, published, confirmed`（10 个）。

   需要**新增** 5 个：`under_review, approved, assigned, in_progress, done`。

   完整映射表（键全部小写）：

   | 键（小写） | 中文 |
   |---|---|
   | draft | 草稿 |
   | submitted | 已提交 |
   | under_review | 评估中 |
   | approved | 已通过 |
   | pooled | 已入池 |
   | assigned | 已指派 |
   | claimed | 已认领 |
   | in_progress | 进行中 |
   | executing | 执行中 |
   | pending_review | 待审核 |
   | done | 已完成 |
   | published | 已发布 |
   | confirmed | 已确认 |
   | withdrawn | 已撤回 |
   | rejected | 已驳回 |

   注意：`submitted` 在 `ContentDemandView.vue` 的 `STATUS_META` 里中文是「待评估」，但 `SalesHomeCard.vue` 现有 `CONTENT_STATUS_LABEL` 里是「已提交」。**本次不改这个文案**，保持 `SalesHomeCard.vue` 现有「已提交」，避免扩大改动范围。如果产品后续要求统一文案，另开任务。

3. **未知状态显示「未知状态」**：查表查不到时，不再显示 `demand.status` 原值，而是显示固定中文「未知状态」。

### 2.2 `apps/web/src/components/dashboard/SalesHomeCard.spec.ts`（追加测试）

在现有 `describe('sales home card', ...)` 块内**追加** 4 个 `it` 用例，不改动任何已有用例。

## 3 现有代码原文摘录

### 3.1 `SalesHomeCard.vue` 中要改的映射表（出处：`apps/web/src/components/dashboard/SalesHomeCard.vue` 第 27–38 行）

```ts
const CONTENT_STATUS_LABEL: Record<ContentDemandStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
  pooled: '已入池',
  rejected: '已驳回',
  withdrawn: '已撤回',
  claimed: '已认领',
  executing: '执行中',
  pending_review: '待审核',
  published: '已发布',
  confirmed: '已确认',
};
```

### 3.2 `SalesHomeCard.vue` 中要改的模板行（出处：`apps/web/src/components/dashboard/SalesHomeCard.vue` 第 253 行）

```html
<span class="sales-row-meta">
  {{ CONTENT_STATUS_LABEL[demand.status] ?? demand.status }} ·
  {{ formatCreatedAt(demand.createdAt) }}
</span>
```

### 3.3 `ContentDemandView.vue` 的状态归一化写法（出处：`apps/web/src/views/ContentDemandView.vue` 第 98–104 行）

```ts
function normalizedStatus(status: string): string {
  return status.toLowerCase();
}

function statusMeta(status: string) {
  const key = normalizedStatus(status);
  return STATUS_META[key] ?? { label: status, color: 'default' as const };
}
```

### 3.4 `ContentDemandView.vue` 的 STATUS_META（出处：`apps/web/src/views/ContentDemandView.vue` 第 63–74 行）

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
```

### 3.5 迁移 0017 的状态取值（出处：`apps/api/migrations/0017_content_flow.sql` 第 4–8 行）

```sql
alter table content_demand
  add constraint content_demand_status_check
  check (status in (
    'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'POOLED',
    'ASSIGNED', 'CLAIMED', 'IN_PROGRESS', 'EXECUTING', 'PENDING_REVIEW', 'DONE',
    'PUBLISHED', 'CONFIRMED', 'WITHDRAWN', 'REJECTED'
  ));
```

### 3.6 `api/content.ts` 的 ContentDemandStatus 类型（出处：`apps/web/src/api/content.ts` 第 3–13 行）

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
```

### 3.7 `SalesHomeCard.spec.ts` 现有测试结构（出处：`apps/web/src/components/dashboard/SalesHomeCard.spec.ts` 第 1–190 行）

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('../../api/support', () => ({
  listSupportTickets: vi.fn(),
}));

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
}));

import SalesHomeCard from './SalesHomeCard.vue';
import { listSupportTickets } from '../../api/support';
import { listContentDemands } from '../../api/content';
import type { SupportTicketListResponse } from '../../api/support';
import type { ContentDemandListResponse } from '../../api/content';

const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);

const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = {
  id: '1',
  ticketNo: 'S-001',
  title: '支持单标题',
  customer: '客户A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P2',
  tier: 'S1',
  status: 'pending_evaluation',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

const CONTENT_ITEM: ContentDemandListResponse['items'][number] = {
  id: 1,
  demandNo: 'C-001',
  title: '内容需求标题',
  audience: '行业用户',
  expectedAt: '2026-12-25',
  kind: 'ARTICLE',
  refs: [],
  format: '公众号文章',
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

function mountCard() {
  return mount(SalesHomeCard, {
    global: {
      plugins: [ElementPlus],
    },
  });
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  pushMock.mockReset();
  mockedSupport.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedContent.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('sales home card', () => {
  // ... 已有 6 个 it 用例，见参考资料原文
});
```

## 4 接口与数据定义

本次**不新增、不修改任何接口**。前端组件继续调用现有 `listContentDemands`：

```ts
export async function listContentDemands(
  params: ContentDemandListParams = {},
): Promise<ContentDemandListResponse>
```

响应示例（`ContentDemandListResponse`）：

```json
{
  "items": [
    {
      "id": 1,
      "demandNo": "C-001",
      "title": "内容需求标题",
      "audience": "行业用户",
      "expectedAt": "2026-12-25",
      "kind": "ARTICLE",
      "refs": [],
      "format": "公众号文章",
      "submitterId": 1,
      "status": "CLAIMED",
      "reviewerId": null,
      "claimerId": null,
      "taskId": null,
      "reviewResult": null,
      "reviewReason": null,
      "createdAt": "2026-12-12T08:00:00.000Z",
      "updatedAt": "2026-12-12T08:00:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 5,
  "total": 1
}
```

注意：后端实际返回的 `status` 是大写值（如 `"CLAIMED"`），但前端类型 `ContentDemandStatus` 声明的是小写。**本次不改类型**，只在组件里做 `toLowerCase()` 归一化。

### 前端新增函数签名

在 `SalesHomeCard.vue` 的 `<script setup>` 里新增一个纯函数（放在 `CONTENT_STATUS_LABEL` 定义之后）：

```ts
function contentStatusLabel(status: string): string {
  return CONTENT_STATUS_LABEL[status.toLowerCase()] ?? '未知状态';
}
```

模板里把：

```html
{{ CONTENT_STATUS_LABEL[demand.status] ?? demand.status }}
```

改成：

```html
{{ contentStatusLabel(demand.status) }}
```

## 5 页面结构与交互

### 5.1 页面位置

销售首页工作台 → 「内容需求」卡片 → 每条需求行右侧的状态文字。

### 5.2 交互示例

| 用户操作 | 界面结果 |
|---|---|
| 打开销售首页，内容需求列表返回 `status: "CLAIMED"` | 该行状态显示「已认领」 |
| 打开销售首页，内容需求列表返回 `status: "EXECUTING"` | 该行状态显示「执行中」 |
| 打开销售首页，内容需求列表返回 `status: "claimed"`（小写） | 该行状态显示「已认领」 |
| 打开销售首页，内容需求列表返回 `status: "UNDER_REVIEW"` | 该行状态显示「评估中」 |
| 打开销售首页，内容需求列表返回 `status: "SOME_NEW_STATUS"`（未知值） | 该行状态显示「未知状态」，不显示英文原值 |
| 打开销售首页，内容需求列表返回 `status: null` 或空字符串 | 该行状态显示「未知状态」（`toLowerCase()` 对空字符串返回空字符串，查不到） |

### 5.3 视觉不变

状态文字仍放在 `.sales-row-meta` 里，样式、字号、颜色都不变。只改文字内容。

## 6 边界情况和权限矩阵

### 6.1 边界情况

| 情况 | 处理 |
|---|---|
| `status` 是大写 | `toLowerCase()` 后查表，正常显示中文 |
| `status` 是小写 | `toLowerCase()` 后查表，正常显示中文 |
| `status` 是混合大小写（如 `Claimed`） | `toLowerCase()` 后查表，正常显示中文 |
| `status` 是后端迁移里有的值但映射表漏了 | 本次已补齐全部 15 个值，不会漏 |
| `status` 是未知值 | 显示「未知状态」 |
| `status` 是 `null` / `undefined` / 空字符串 | 显示「未知状态」（`String.prototype.toLowerCase` 对空字符串安全；若为 `null`/`undefined`，`contentStatusLabel` 的参数类型是 `string`，但运行时可能收到非字符串，建议函数内做防御：`(status ?? '').toLowerCase()`） |

**防御性写法建议**（避免运行时 `null` 报错）：

```ts
function contentStatusLabel(status: string): string {
  const key = (status ?? '').toLowerCase();
  return CONTENT_STATUS_LABEL[key] ?? '未知状态';
}
```

### 6.2 权限矩阵

本次改动不涉及权限变化。销售首页只有销售角色可见，其他角色（工程师、组长、经理、BOSS、本项目 PM）不访问此卡片。无新增按钮、无新增接口调用。

| 角色 | 是否可见此卡片 | 是否发请求 | 备注 |
|---|---|---|---|
| 销售 | 是 | 是 | 本次修复的目标用户 |
| 工程师 | 否 | 否 | 无变化 |
| 组长 | 否 | 否 | 无变化 |
| 经理 | 否 | 否 | 无变化 |
| BOSS | 否 | 否 | 无变化 |
| 本项目 PM | 否 | 否 | 无变化 |

## 7 必须新增的测试用例清单

在 `apps/web/src/components/dashboard/SalesHomeCard.spec.ts` 的 `describe('sales home card', ...)` 块内**追加**以下 4 个用例。已有 6 个用例不得修改、不得删除。

### 7.1 用例 1：大写 CLAIMED 显示「已认领」

```ts
it('内容需求状态为大写 CLAIMED 时显示「已认领」', async () => {
  mockedContent.mockResolvedValue({
    items: [{ ...CONTENT_ITEM, status: 'CLAIMED' as never }],
    page: 1,
    pageSize: 5,
    total: 1,
  });

  const wrapper = mountCard();
  await settle();

  expect(wrapper.text()).toContain('已认领');
  expect(wrapper.text()).not.toContain('CLAIMED');
});
```

### 7.2 用例 2：大写 EXECUTING 显示「执行中」

```ts
it('内容需求状态为大写 EXECUTING 时显示「执行中」', async () => {
  mockedContent.mockResolvedValue({
    items: [{ ...CONTENT_ITEM, status: 'EXECUTING' as never }],
    page: 1,
    pageSize: 5,
    total: 1,
  });

  const wrapper = mountCard();
  await settle();

  expect(wrapper.text()).toContain('执行中');
  expect(wrapper.text()).not.toContain('EXECUTING');
});
```

### 7.3 用例 3：小写 claimed 仍显示「已认领」

```ts
it('内容需求状态为小写 claimed 时仍显示「已认领」', async () => {
  mockedContent.mockResolvedValue({
    items: [{ ...CONTENT_ITEM, status: 'claimed' }],
    page: 1,
    pageSize: 5,
    total: 1,
  });

  const wrapper = mountCard();
  await settle();

  expect(wrapper.text()).toContain('已认领');
  expect(wrapper.text()).not.toContain('claimed');
});
```

### 7.4 用例 4：未知状态不显示英文

```ts
it('内容需求状态为未知值时显示「未知状态」而非英文原值', async () => {
  mockedContent.mockResolvedValue({
    items: [{ ...CONTENT_ITEM, status: 'SOME_NEW_STATUS' as never }],
    page: 1,
    pageSize: 5,
    total: 1,
  });

  const wrapper = mountCard();
  await settle();

  expect(wrapper.text()).toContain('未知状态');
  expect(wrapper.text()).not.toContain('SOME_NEW_STATUS');
});
```

**说明**：
- 测试里 `status: 'CLAIMED' as never` 是因为 `ContentDemandStatus` 类型只声明了小写值，但后端实际返回大写。用 `as never` 绕过类型检查，模拟真实后端数据。
- 断言用 `wrapper.text()` 包含/不包含，与现有用例风格一致。
- 每个用例都复用现有 `mountCard()` 和 `settle()` 辅助函数，不需要新增 mock。

## 8 明确不准动的地方

- **不准改** `apps/web/src/api/content.ts`（包括 `ContentDemandStatus` 类型）
- **不准改** `apps/web/src/views/ContentDemandView.vue`
- **不准改** `apps/web/src/components/dashboard/` 下除 `SalesHomeCard.vue` 和 `SalesHomeCard.spec.ts` 以外的任何文件
- **不准改** 后端任何文件（包括迁移、控制器、服务）
- **不准改** `SalesHomeCard.vue` 里支持单相关的任何代码（`SUPPORT_STATUS_LABEL`、`loadSupport`、支持单模板等）
- **不准改** `SalesHomeCard.vue` 里 `submitted` 的中文文案（保持「已提交」，不改成「待评估」）
- **不准改** 已有 6 个测试用例
- **不准新增** 任何接口调用、路由、组件
- **不准用** `any`、`@ts-ignore`、`v-html`

## 9 DoD

- [ ] `SalesHomeCard.vue` 中 `CONTENT_STATUS_LABEL` 包含全部 15 个小写键（`draft, submitted, under_review, approved, pooled, assigned, claimed, in_progress, executing, pending_review, done, published, confirmed, withdrawn, rejected`），每个键都有中文值
- [ ] `SalesHomeCard.vue` 模板中状态显示改为调用 `contentStatusLabel(demand.status)`，不再直接 `CONTENT_STATUS_LABEL[demand.status] ?? demand.status`
- [ ] `contentStatusLabel` 函数对未知状态返回「未知状态」，不返回英文原值
- [ ] `contentStatusLabel` 函数对 `null`/`undefined` 安全（使用 `(status ?? '').toLowerCase()`）
- [ ] `SalesHomeCard.spec.ts` 新增 4 个用例，名称分别为：
  - `内容需求状态为大写 CLAIMED 时显示「已认领」`
  - `内容需求状态为大写 EXECUTING 时显示「执行中」`
  - `内容需求状态为小写 claimed 时仍显示「已认领」`
  - `内容需求状态为未知值时显示「未知状态」而非英文原值`
- [ ] 已有 6 个测试用例未被修改、未被删除
- [ ] 运行 `pnpm --filter @rdw/web test -t "sales home card"` 全部通过
- [ ] 代码中无 `any`、无 `@ts-ignore`、无 `v-html`
- [ ] 未改动第 8 节列出的任何禁止改动文件