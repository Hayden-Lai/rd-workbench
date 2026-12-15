# EP-19 第 0 轮 product 原始回复（2026-12-16 00:14:56 北京时间）

# EP-19 设置页迁移到 Element Plus：详细规格

## 1 目标与范围

把 `apps/web/src/views/settings/InitView.vue` 和 `AiSettingsView.vue` 两个页面从手写组件迁移到 Element Plus，并按 Plane 观感重做。后端接口、请求参数、返回字段一律不变；所有 HTTP 仍只走 `apps/web/src/api/*.ts`，页面里不得直接 fetch。

**范围**：仅这两个 `.vue` 文件及对应两个 `.spec.ts` 测试文件。

**不做**：不改 api 目录、router、stores、layout、其他设置页；不删 components/base 与 components/form 里的手写组件文件。

---

## 2 要改/新建的文件清单

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/settings/InitView.vue` | 整页重写：移除 BaseButton/BaseEmpty/BaseError/BaseLoading/BaseToast 引用；改用 el-steps/el-table/el-alert/el-button/el-empty/el-skeleton；危险操作用 confirmDanger；提示用 ElMessage |
| `apps/web/src/views/settings/AiSettingsView.vue` | 整页重写：移除 BaseButton/BaseEmpty/BaseError/BaseLoading/BaseModal/BaseTag/BaseToast/FormInput 引用；改用 el-form/el-input/el-select/el-switch/el-dialog/el-table/el-tag/el-button/el-empty/el-skeleton；密钥输入用 show-password；弹窗用 el-dialog；提示用 ElMessage |
| `apps/web/src/views/settings/InitView.spec.ts` | 更新测试：mount 时 global.plugins 加 ElementPlus；移除 TeleportStub（按 T-9 第 10 条不 stub Teleport）；按钮查找方式适配 el-button；保留全部用例名与断言意图 |
| `apps/web/src/views/settings/AiSettingsView.spec.ts` | 更新测试：mount 时 global.plugins 加 ElementPlus；移除 TeleportStub；el-dialog 用 attachTo: document.body 并从 document.body 查元素；el-switch 触发方式适配；保留全部用例名与断言意图 |

**明确不准动**：`apps/web/src/api/**`、`apps/web/src/router/**`、`apps/web/src/stores/**`、`apps/web/src/layout/**`、`apps/web/src/components/base/**`、`apps/web/src/components/form/**`、`apps/web/src/utils/confirm.ts`、其他 `views/settings/` 下的页面。

---

## 3 现有代码原文摘录

### 3.1 API 函数签名与类型（出处：`apps/web/src/api/init.ts`）

```ts
export interface InitStatus {
  initialized: boolean;
  hint?: string;
  baselineVersion?: string;
  baselineKind?: string;
  initializedAt?: string;
  initializedBy?: string;
}

export async function getInitStatus(): Promise<InitStatus>
export async function runInit(): Promise<InitStatus>
export async function resetBaseline(): Promise<InitStatus>
```

### 3.2 API 函数签名与类型（出处：`apps/web/src/api/ai.ts`）

```ts
export interface AiProvider {
  id: string;
  name: string;
  protocol: string;
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  retries: number;
  enabled: boolean;
}

export interface AiModel {
  id: string;
  providerId: string;
  modelId: string;
  capability: string;
  contextWindow: number;
  isDefault: boolean;
}

export interface AiRoute {
  feature: string;
  primaryModelId: string | null;
  fallbackModelId: string | null;
  enabled: boolean;
}

export interface AiProviderInput {
  name: string;
  protocol: string;
  baseUrl: string;
  apiKey?: string;
  timeoutMs: number;
  retries: number;
  enabled?: boolean;
}

export interface AiTestResult {
  success: boolean;
  latencyMs: number;
  message?: string;
}

export async function listProviders(): Promise<AiProvider[]>
export async function createProvider(input: AiProviderInput): Promise<AiProvider>
export async function updateProvider(id: string, input: AiProviderInput): Promise<AiProvider>
export async function testProvider(id: string): Promise<AiTestResult>
export async function listModels(): Promise<AiModel[]>
export async function listRoutes(): Promise<AiRoute[]>
export function updateRoute(feature: string, enabled: boolean): Promise<AiRoute>
```

### 3.3 确认弹窗工具（出处：`apps/web/src/utils/confirm.ts`）

```ts
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 主色确认按钮，其余同上
```

### 3.4 现有状态→操作规则（出处：`apps/web/src/views/settings/InitView.vue`）

- `isBoss = computed(() => sessionStore.roles.includes('boss'))`
- 非 BOSS：显示「仅 BOSS 可执行初始化」，不显示任何操作按钮
- `status.initialized === false`：显示初始化向导 + 「开始初始化」按钮
- `status.initialized === true`：显示基线信息（baselineVersion、initializedAt、initializedBy）+ 「恢复默认（生成新版本）」按钮
- `initialize()`：调 `runInit()`，成功后 `notify('初始化已完成')` 并 `load()`；409/CONFLICT_DUPLICATE 时 `notify('初始化已执行，无需重复操作')` 并 `load()`
- `reset()`：调 `resetBaseline()`，成功后 `notify('已恢复默认')` 并 `load()`；409/CONFLICT_DUPLICATE 时 `notify('初始化已执行，无需重复操作')` 并 `load()`
- `messageOf(cause)`：`cause instanceof ApiError ? cause.message : '加载初始化状态失败，请稍后重试'`
- `isAlreadyInitialized(cause)`：`cause instanceof ApiError && (cause.status === 409 || cause.code === 'CONFLICT_DUPLICATE')`

### 3.5 现有状态→操作规则（出处：`apps/web/src/views/settings/AiSettingsView.vue`）

- `forbidden`：`listProviders()` 返回 403 时置 true，显示「无权限访问 AI 设置（403）」
- `loading`：初始 true，`load()` 完成后 false
- `error`：非 403 错误时设置；`providers.length === 0` 时显示整页错误 + 重试；`providers.length > 0` 时在内容上方显示行内错误
- `masterEnabled`：来自 `listRoutes()` 中 `feature === 'suggestions'` 的 `enabled` 字段；`listRoutes()` 失败时置 false
- `toggleMaster(event)`：取 checkbox 的 checked 值，乐观更新 `masterEnabled`，调 `updateRoute('suggestions', next)`，成功后 `notify(next ? 'AI 总开关已开启' : 'AI 总开关已关闭')`，失败回滚并设置 error
- `openCreate()`：清空表单，`protocol='openai'`，`timeoutMs='30000'`，`retries='2'`，`formVisible=true`
- `openEdit(provider)`：填充表单，`apiKey=''`，`formVisible=true`
- `submitForm()`：校验 name、baseUrl 非空；新建时 apiKey 必填；编辑时 apiKey 为空则不传 apiKey 字段；成功后关闭弹窗、`notify('已保存')`、`load()`
- `toggleProvider(provider)`：`provider.apiKey === '****'` 时直接 return；否则调 `updateProvider` 翻转 enabled，成功后 `load()`
- `runTest(provider)`：`testing[provider.id]` 为 true 时 return；调 `testProvider(provider.id)`，成功显示 `成功，耗时 ${latencyMs} ms`，失败显示 `失败：${message ?? '连接失败'}`
- `formatContext(value)`：`value >= 1000000 ? `${value / 1000000}M` : `${value}``
- `configured = computed(() => providers.value.filter((provider) => provider.apiKey !== '****'))`

---

## 4 页面与交互定义

### 4.1 InitView.vue

#### 页面结构

```
<section class="init-view">
  <header>标题「初始化模板」+ 副标题「首次上线基线与默认数据」</header>
  [四态内容区]
</section>
```

#### 四态判断条件（按顺序判断）

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 加载中 | `loading === true` | `<el-skeleton :rows="4" animated />` |
| 加载错误 | `loading === false && error !== ''` | `<el-alert type="error" :closable="false">` + 错误文案 + `<el-button size="small" @click="load">重试</el-button>` |
| 无权限 | `loading === false && error === '' && !isBoss` | `<el-empty description="仅 BOSS 可执行初始化" />` |
| 有数据 | `loading === false && error === '' && isBoss && status !== null` | 见下方两个分支 |

#### 有数据分支 A：未初始化（`status.initialized === false`）

显示初始化向导卡片：

- 标题「初始化向导」
- 描述文字（保留原文案）：首次上线必须由 BOSS 执行初始化，预置：5 角色及权限；19 个工作类型；分值；参数；工作日历；DoD 模板；通知模板；建议规则；可选示例月度计划/结算。
- 用 `<el-steps :active="0" finish-status="success" align-center>` 展示 3 个步骤：
  - 步骤 1：确认权限
  - 步骤 2：预置数据
  - 步骤 3：生成基线
- 按钮区（右对齐）：
  - `<el-button type="primary" :loading="submitting" @click="initialize">开始初始化</el-button>`

#### 有数据分支 B：已初始化（`status.initialized === true`）

显示基线信息卡片：

- 标题「基线信息」
- 用 `<el-table :data="baselineRows" size="small">` 展示三行：
  - 基线版本：`status.baselineVersion ?? '—'`
  - 初始化时间：`status.initializedAt ?? '—'`
  - 初始化人：`status.initializedBy ?? '—'`
- 描述文字（保留原文案）：恢复默认将生成新版本基线，不影响已有业务数据。
- 按钮区（右对齐）：
  - `<el-button type="danger" :loading="submitting" @click="reset">恢复默认（生成新版本）</el-button>`

#### 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 开始初始化 | 未初始化卡片右下 | 开始初始化 | `isBoss && !status.initialized` | 调 `runInit()`，成功后 `load()` | ElMessage.success('初始化已完成') | ElMessage.error(messageOf(cause))；409 时 ElMessage.info('初始化已执行，无需重复操作') |
| 恢复默认 | 已初始化卡片右下 | 恢复默认（生成新版本） | `isBoss && status.initialized` | 先 `confirmDanger('恢复默认将生成新版本基线，确定继续？', { title: '恢复默认' })`，确认后调 `resetBaseline()`，成功后 `load()` | ElMessage.success('已恢复默认') | ElMessage.error(messageOf(cause))；409 时 ElMessage.info('初始化已执行，无需重复操作') |
| 重试 | 错误 alert 内 | 重试 | `error !== ''` | 调 `load()` | — | — |

#### 交互细节

- `initialize()` 和 `reset()` 开头检查 `!isBoss || submitting`，不满足直接 return。
- `reset()` 必须先 `await confirmDanger(...)`，返回 false 则不执行。
- 所有提示用 `ElMessage`（从 `'element-plus'` 导入），不再用 BaseToast。
- 时间字段 `initializedAt` 原样显示，不做格式化（保持与现有测试断言一致）。

---

### 4.2 AiSettingsView.vue

#### 页面结构

```
<section class="ai-settings">
  <header>
    <div>标题「AI 设置」+ 副标题「服务商、模型与功能开关」</div>
    <el-button type="primary" @click="openCreate">新增服务商</el-button>
  </header>
  [四态内容区]
  <el-dialog>表单弹窗</el-dialog>
</section>
```

#### 四态判断条件（按顺序判断）

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 无权限 | `forbidden === true` | `<el-alert type="error" :closable="false" title="无权限访问 AI 设置（403）" />` |
| 加载中 | `forbidden === false && loading === true` | `<el-skeleton :rows="5" animated />` |
| 整页错误 | `forbidden === false && loading === false && error !== '' && providers.length === 0` | `<el-alert type="error" :closable="false">` + 错误文案 + `<el-button size="small" @click="load">重试</el-button>` |
| 空状态 | `forbidden === false && loading === false && providers.length === 0` | `<el-empty description="未配置服务商，请先添加" />` |
| 有数据 | `forbidden === false && loading === false && providers.length > 0` | 见下方内容 |

#### 有数据内容

1. **AI 总开关卡片**：
   - `<el-switch v-model="masterEnabled" @change="toggleMaster" />` + 文字「AI 功能总开关（默认关闭）」
   - 行内错误（`error !== ''` 时）：`<el-alert type="error" :closable="false" :title="error" />`

2. **服务商列表**（`providers.length > 0` 时）：
   - 用 `<el-table :data="providers" size="small">` 展示，列：
     - 名称：`provider.name`
     - 状态：`<el-tag :type="provider.enabled ? 'success' : 'info'" size="small">{{ provider.enabled ? '已启用' : '未启用' }}</el-tag>`
     - 协议：`provider.protocol`
     - Base URL：`provider.baseUrl`
     - Key：`provider.apiKey`（后端已返回掩码，直接显示，不显示明文）
     - 超时：`{{ provider.timeoutMs }}ms`
     - 重试：`provider.retries`
     - 操作列：
       - 启用/停用按钮：`<el-button size="small" :disabled="provider.apiKey === '****'" @click="toggleProvider(provider)">{{ provider.enabled ? '停用' : '启用' }}</el-button>`
       - 编辑按钮：`<el-button size="small" @click="openEdit(provider)">编辑</el-button>`
       - 测试连接按钮：`<el-button size="small" type="primary" :loading="testing[provider.id] ?? false" @click="runTest(provider)">测试连接</el-button>`
   - 每行下方（展开行或表格下方）显示测试结果：`testResults[provider.id]` 非空时显示
   - `provider.apiKey === '****'` 时显示提示「未配置 Key，不可启用」（用 `<el-tag type="warning" size="small">` 或文字）

3. **模型列表**（`models.length > 0` 时）：
   - 标题「模型」
   - 用 `<el-table :data="models" size="small">` 展示，列：
     - 模型 ID：`model.modelId`
     - 上下文：`formatContext(model.contextWindow)`

4. **底部说明**：
   - `已配置服务商 {{ configured.length }} 个；总开关关闭时建议仅走规则引擎。`

#### 表单弹窗（el-dialog）

- `<el-dialog v-model="formVisible" :title="editing ? '编辑服务商' : '新增服务商'" width="480px">`
- 内部 `<el-form label-width="90px" @submit.prevent="submitForm">`：
  - 名称：`<el-input v-model="form.name" />`，必填
  - 协议：`<el-select v-model="form.protocol">`，选项：
    - `openai` → 显示「openai-compatible」
    - `anthropic` → 显示「anthropic」
  - Base URL：`<el-input v-model="form.baseUrl" />`，必填
  - API Key：`<el-input v-model="form.apiKey" type="password" show-password :placeholder="editing?.apiKey ?? ''" />`；新建时必填，编辑时选填（留空表示不修改）
  - 超时（ms）：`<el-input-number v-model="form.timeoutMs" :min="1" :step="1000" />` 或 `<el-input v-model="form.timeoutMs" type="number" />`
  - 重试次数：`<el-input-number v-model="form.retries" :min="0" :step="1" />` 或 `<el-input v-model="form.retries" type="number" />`
- 底部按钮（右对齐）：
  - `<el-button @click="formVisible = false">取消</el-button>`
  - `<el-button type="primary" :loading="saving" @click="submitForm">保存</el-button>`

#### 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 新增服务商 | 页头右侧 | 新增服务商 | 始终显示（forbidden 时也显示，但弹窗打开后提交会 403） | `openCreate()` 打开弹窗 | — | — |
| 启用/停用 | 服务商表格操作列 | 启用 / 停用 | 始终显示；`apiKey === '****'` 时 disabled | 调 `toggleProvider(provider)` | 无（静默刷新） | ElMessage.error(messageOf(cause)) |
| 编辑 | 服务商表格操作列 | 编辑 | 始终显示 | `openEdit(provider)` 打开弹窗 | — | — |
| 测试连接 | 服务商表格操作列 | 测试连接 | 始终显示 | 调 `runTest(provider)` | 行内显示「成功，耗时 X ms」 | 行内显示「失败：...」 |
| 取消 | 弹窗底部 | 取消 | 弹窗打开时 | 关闭弹窗 | — | — |
| 保存 | 弹窗底部 | 保存 | 弹窗打开时 | 校验后调 `createProvider` 或 `updateProvider`，成功后关闭弹窗并 `load()` | ElMessage.success('已保存') | ElMessage.error(messageOf(cause)) |
| 重试 | 整页错误 alert 内 | 重试 | `error !== '' && providers.length === 0` | 调 `load()` | — | — |

#### 交互细节

- `toggleMaster` 改用 `el-switch` 的 `@change` 事件，参数是布尔值（不是 Event 对象）。新函数签名：`async function toggleMaster(next: boolean): Promise<void>`。
- `submitForm` 校验逻辑不变：`!form.name.trim() || !form.baseUrl.trim() || saving` 时 return；新建时 `!form.apiKey.trim()` 时 return。
- 编辑时 `form.apiKey` 为空字符串，payload 中不包含 `apiKey` 字段（保持现有逻辑）。
- 所有提示用 `ElMessage`，不再用 BaseToast。
- 弹窗用 `el-dialog`，不再用 BaseModal。
- 协议显示中文：`openai` → 「openai-compatible」，`anthropic` → 「anthropic」（保持现有文案）。

---

## 5 权限矩阵

### InitView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面访问 | 显示无权限提示 | 显示无权限提示 | 显示无权限提示 | 显示无权限提示 | 显示完整内容 |
| 开始初始化按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 恢复默认按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 重试按钮 | 显示（错误时） | 显示（错误时） | 显示（错误时） | 显示（错误时） | 显示（错误时） |

### AiSettingsView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面访问 | 403 时显示无权限提示 | 403 时显示无权限提示 | 403 时显示无权限提示 | 403 时显示无权限提示 | 403 时显示无权限提示 |
| 新增服务商按钮 | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） |
| AI 总开关 | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） |
| 启用/停用按钮 | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） |
| 编辑按钮 | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） |
| 测试连接按钮 | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） | 显示（后端控制权限） |

**说明**：AiSettingsView 现有代码没有前端角色判断，权限完全由后端 403 控制。迁移后保持此行为，不新增前端角色判断。

---

## 6 业务规则与边界情况

### InitView.vue

1. **幂等**：`runInit()` 或 `resetBaseline()` 返回 409/CONFLICT_DUPLICATE 时，不显示错误，显示「初始化已执行，无需重复操作」并刷新状态。
2. **并发**：`submitting` 为 true 时，两个按钮都不可再点击（`:loading="submitting"` 已覆盖）。
3. **非 BOSS**：不调用任何 API，直接显示无权限提示。
4. **加载失败**：显示错误 + 重试按钮，不显示空状态。
5. **status 为 null**：`loading === false && error === '' && isBoss && status === null` 时显示空状态（理论上不会发生，但防御性处理）。
6. **恢复默认需二次确认**：用 `confirmDanger`，用户取消则不执行。
7. **时间显示**：`initializedAt` 原样显示，不做格式化（保持与现有测试断言一致）。

### AiSettingsView.vue

1. **403 处理**：`listProviders()` 返回 403 时，`forbidden=true`，显示无权限提示，不显示其他内容。
2. **models 加载失败**：静默降级为 `[]`，不阻塞页面。
3. **routes 加载失败**：静默降级为 `masterEnabled=false`，不阻塞页面。
4. **总开关乐观更新**：先改 UI，失败回滚并显示错误。
5. **未配置 Key（`apiKey === '****'`）**：启用按钮 disabled，显示提示「未配置 Key，不可启用」。
6. **编辑时 Key 留空**：payload 不包含 `apiKey` 字段，后端不修改 Key。
7. **新建时 Key 必填**：空 Key 直接 return，不调 API。
8. **测试连接并发**：`testing[provider.id]` 为 true 时忽略点击。
9. **测试结果**：每个服务商独立显示，互不影响。
10. **协议显示**：`openai` → 「openai-compatible」，`anthropic` → 「anthropic」。
11. **上下文格式化**：`>= 1000000` 显示为 `XM`，否则显示原数字。

---

## 7 必须新增或更新的测试用例清单

### InitView.spec.ts（保留全部现有用例名与断言意图）

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| init wizard | 未初始化时显示向导 | `mockedStatus.mockResolvedValue({ initialized: false })` | mount + flushPromises | 文本包含「开始初始化」「首次上线必须由 BOSS 执行初始化」「19 个工作类型」 |
| init wizard | 已初始化时显示基线与恢复默认按钮 | `mockedStatus.mockResolvedValue({ initialized: true, baselineVersion: 'v1', initializedAt: '2026-12-01T00:00:00Z', initializedBy: 'boss' })` | mount + flushPromises | 文本包含「v1」「2026-12-01T00:00:00Z」「恢复默认（生成新版本）」 |
| init wizard | 非 BOSS 显示无权限提示 | `mountView(['engineer'])` | mount + flushPromises | 文本包含「仅 BOSS 可执行初始化」；「开始初始化」按钮不存在 |
| init idempotent ui | 重复点击初始化提示幂等结果 | 默认 mock | 点击「开始初始化」→ flushPromises → mockRejectedValue(409) → 再点击 → flushPromises | 第一次后文本包含「初始化已完成」；第二次后文本包含「初始化已执行，无需重复操作」 |
| init idempotent ui | 恢复默认幂等 | `mockedStatus.mockResolvedValue({ initialized: true, ... })` | 点击「恢复默认（生成新版本）」→ flushPromises | `mockedReset` 被调用；文本包含「已恢复默认」 |

**测试环境变更**：
- mount 时 `global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）
- 移除 `TeleportStub`，不 stub Teleport
- 按钮查找：`wrapper.findAll('button').find((button) => button.text().includes(text))` 保持可用（el-button 渲染为 button 元素）
- `confirmDanger` 需要 mock：`vi.mock('@/utils/confirm', () => ({ confirmDanger: vi.fn().mockResolvedValue(true), confirmAction: vi.fn().mockResolvedValue(true) }))`
- 「恢复默认幂等」用例中，点击按钮后需要先等待 confirmDanger 的 Promise 解析，再断言 `mockedReset` 被调用

### AiSettingsView.spec.ts（保留全部现有用例名与断言意图）

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| ai settings form | 创建服务商提交正确字段 | `mocked.listProviders.mockResolvedValue([])` | 点击「新增服务商」→ flushPromises → 填表单 → 提交 | `mocked.createProvider` 被调用，参数包含 `{ name: '新服务商', protocol: 'anthropic', baseUrl: 'https://api.example.com', apiKey: 'sk-secret', timeoutMs: 15000, retries: 3 }` |
| ai settings form | 编辑时显示掩码，不修改 Key 提交不带 apiKey | 默认 mock | 点击「编辑」→ flushPromises → 提交 | Key 输入框 placeholder 为 `****abcd`，value 为空；`mocked.updateProvider` 被调用，参数不包含 `apiKey` |
| ai settings form | 预置 DeepSeek 模型展示，未配置 Key 时启用按钮禁用 | `mocked.listProviders.mockResolvedValue([provider({ apiKey: '****' })])`；`mocked.listModels.mockResolvedValue(presetModels())` | mount + flushPromises | 文本包含「deepseek-flash」「deepseek-v4-pro」「1M」「未配置 Key，不可启用」；「启用」按钮 disabled |
| ai test button | 成功显示耗时 | `mocked.testProvider.mockResolvedValue({ success: true, latencyMs: 123 })` | 点击「测试连接」→ flushPromises | `mocked.testProvider` 被调用，参数为 `'1'`；文本包含「成功，耗时 123 ms」 |
| ai test button | 失败显示后端 message | `mocked.testProvider.mockResolvedValue({ success: false, latencyMs: 20, message: '连接超时' })` | 点击「测试连接」→ flushPromises | 文本包含「失败：连接超时」 |
| ai test button | 总开关默认关闭，切换调用 updateRoute | 默认 mock | mount + flushPromises → 切换 el-switch → flushPromises | 初始 checked 为 false；`mocked.updateRoute` 被调用，参数为 `('suggestions', true)`；切换后 checked 为 true |

**测试环境变更**：
- mount 时 `global.plugins` 加 `ElementPlus`
- 移除 `TeleportStub`，不 stub Teleport
- el-dialog 内容在 `document.body` 中，mount 时加 `attachTo: document.body`，从 `document.body` 查元素
- el-switch 触发方式：`await wrapper.find('.el-switch').trigger('click')` 后 flushPromises（el-switch 内部是 div，点击切换）
- 表单输入：el-input 渲染为 `input` 元素，`setValue` 后需要 `trigger('input')` 或 `trigger('change')` 更新 v-model
- el-select 在 jsdom 中需要特殊处理：直接设置 `form.protocol` 的值，或使用 `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic')`

---

## 8 明确不准动的地方

1. **API 目录**：`apps/web/src/api/**` 全部不准动，包括 `init.ts`、`ai.ts`、`client.ts`。
2. **路由**：`apps/web/src/router/**` 不准动。
3. **Stores**：`apps/web/src/stores/**` 不准动。
4. **Layout**：`apps/web/src/layout/**` 不准动。
5. **手写组件**：`apps/web/src/components/base/**` 和 `apps/web/src/components/form/**` 不准动（文件不删，其他页面还在用）。
6. **确认工具**：`apps/web/src/utils/confirm.ts` 不准动。
7. **其他设置页**：`views/settings/` 下除 InitView 和 AiSettingsView 外的页面不准动。
8. **后端**：`apps/api/**`、`packages/shared/**` 不准动。
9. **测试**：不得使用 `skip`/`only`/`todo`；不得删除现有用例。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **组件迁移**：`InitView.vue` 和 `AiSettingsView.vue` 中不再 import 任何 `components/base/**` 或 `components/form/**` 的组件。判定：`grep -r "components/base\|components/form" apps/web/src/views/settings/InitView.vue apps/web/src/views/settings/AiSettingsView.vue` 无输出。
2. **Element Plus 使用**：两个页面使用了 `el-button`、`el-table`、`el-dialog`、`el-form`、`el-input`、`el-select`、`el-switch`、`el-alert`、`el-empty`、`el-skeleton`、`el-tag`、`el-steps` 中的至少 5 种组件。判定：grep 统计。
3. **提示用 ElMessage**：两个页面中不再使用 BaseToast，改用 `ElMessage`（从 `'element-plus'` 导入）。判定：grep `BaseToast` 无输出；grep `ElMessage` 有输出。
4. **危险操作二次确认**：InitView 的「恢复默认」按钮点击后先调用 `confirmDanger`，返回 false 时不执行 `resetBaseline`。判定：代码中 `await confirmDanger` 在 `resetBaseline` 之前，且有 `if (!confirmed) return` 或等价逻辑。
5. **密钥不明文显示**：AiSettingsView 中 API Key 输入框使用 `type="password"` 和 `show-password`；列表显示的是后端返回的掩码（`****`），不显示明文。判定：grep `show-password` 有输出；模板中 Key 列直接显示 `provider.apiKey`。
6. **唯一主按钮**：每个区域只有一个 `type="primary"` 按钮。InitView 未初始化时只有「开始初始化」；AiSettingsView 页头只有「新增服务商」，表格操作列只有「测试连接」。判定：人工检查模板。
7. **测试通过**：`pnpm test -- apps/web/src/views/settings/InitView.spec.ts apps/web/src/views/settings/AiSettingsView.spec.ts` 全部通过，无 skip/only/todo。
8. **测试不 stub Teleport**：两个 spec 文件中没有 `TeleportStub`、`stubs: { Teleport` 或 `stubs: { teleport`。判定：grep 无输出。
9. **测试挂载 ElementPlus**：两个 spec 文件的 mount 调用中 `global.plugins` 包含 `ElementPlus`。判定：grep `ElementPlus` 有输出。
10. **API 调用不变**：两个页面调用的 API 函数名和参数与迁移前完全一致（`getInitStatus`、`runInit`、`resetBaseline`、`listProviders`、`createProvider`、`updateProvider`、`testProvider`、`listModels`、`listRoutes`、`updateRoute`）。判定：grep 对比迁移前后调用。
11. **权限行为不变**：InitView 非 BOSS 显示「仅 BOSS 可执行初始化」且不显示操作按钮；AiSettingsView 403 时显示「无权限访问 AI 设置（403）」。判定：代码中 `isBoss` 和 `forbidden` 逻辑保留。
12. **状态显示中文**：协议显示「openai-compatible」/「anthropic」（保持现有文案），状态显示「已启用」/「未启用」，不显示英文枚举码。判定：grep 模板中无 `provider.enabled` 直接作为文本输出。