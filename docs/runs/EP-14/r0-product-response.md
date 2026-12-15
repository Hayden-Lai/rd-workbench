# EP-14 第 0 轮 product 原始回复（2026-12-16 00:14:42 北京时间）

# EP-14 个人中心迁移到 Element Plus — 详细规格

## 1 目标与范围

把 `apps/web/src/views/ProfileView.vue` 从手写组件（BaseButton/BaseCard/BaseEmpty/BaseError/BaseLoading/FormInput）迁移到 Element Plus 组件，并按 Plane 观感重做交互。后端接口、请求参数、返回字段一律不变。

**范围**：
- 只改 `apps/web/src/views/ProfileView.vue`
- 只改 `apps/web/src/views/ProfileView.spec.ts`
- 不新增其他文件

**不做**：
- 不改 `apps/web/src/api/profile.ts` 及 api 目录下任何文件
- 不改 router、stores、layout
- 不删 `components/base`、`components/form` 下手写组件文件（其他页面还在用）
- 不引入新依赖

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/ProfileView.vue`（重写）

**改什么**：
- 删除所有手写组件 import（BaseButton、BaseCard、BaseEmpty、BaseError、BaseLoading、FormInput）
- 新增 Element Plus 组件 import：`ElMessage`（从 `'element-plus'` 导入）
- 模板中所有手写组件替换为 Element Plus 组件
- 样式全部重写，只用 CSS 变量（tokens.css 中已有变量），不写硬编码色值
- 保留所有现有 script 逻辑（状态、computed、函数），只调整模板和样式

**组件映射**：

| 原组件 | 替换为 |
|---|---|
| `BaseCard title="个人资料"` | `<el-card shadow="never">` + 卡片标题用 `<template #header>` |
| `BaseCard title="修改密码"` | `<el-card shadow="never">` + 卡片标题用 `<template #header>` |
| `BaseCard title="通知偏好"` | `<el-card shadow="never">` + 卡片标题用 `<template #header>` |
| `BaseLoading` | `<el-skeleton :rows="4" animated />` |
| `BaseError` | `<el-result icon="error" title="加载失败" :sub-title="error">` + `<el-button type="primary" @click="load">重试</el-button>` |
| `BaseEmpty` | `<el-empty description="暂无个人资料" />` |
| `FormInput`（姓名/邮箱/电话） | `<el-form-item label="姓名">` + `<el-input v-model="form.displayName" />` |
| `FormInput`（旧密码/新密码/确认新密码） | `<el-form-item label="旧密码">` + `<el-input v-model="oldPassword" type="password" show-password />` |
| `BaseButton variant="primary"` | `<el-button type="primary">` |
| `BaseButton variant="secondary"` | `<el-button>`（默认） |
| 原生 `<input type="checkbox">`（免打扰） | `<el-switch v-model="prefs.quietHoursEnabled" />` |
| 原生 `<input type="time">`（开始/结束） | `<el-time-picker v-model="prefs.quietStart" format="HH:mm" value-format="HH:mm" />` |
| 原生 `<input type="checkbox" checked disabled>`（站内通知） | `<el-checkbox :model-value="true" disabled>站内通知</el-checkbox>` |
| 原生 `<input type="checkbox" disabled>`（企微渠道） | `<el-checkbox :model-value="prefs.channels.wecom" disabled>企微渠道（未启用）</el-checkbox>` |

**编辑资料交互**：按 T-9 第 2 条「属性可点选行内编辑」，编辑资料改为 `<el-dialog>` + `<el-form>`，不再用卡片内行内编辑区。

**成功提示**：所有保存成功提示改用 `ElMessage.success(...)`，不再用页面内 `<p class="profile-notice">`。

**错误提示**：接口错误仍显示在页面顶部错误区（`error` ref），同时用 `ElMessage.error(messageOf(cause))` 弹出提示。

### 2.2 `apps/web/src/views/ProfileView.spec.ts`（重写）

**改什么**：
- 保留原有用例名 `'改密码表单、强度提示、确认不一致禁用、通知偏好保存'` 及断言意图
- mount 时加 `global.plugins: [ElementPlus]`
- 选择器从原生 `input[type="password"]` 改为 Element Plus 的 `.el-input__inner[type="password"]`（或 `input[type="password"]`，Element Plus 渲染后仍是 input 元素）
- 按钮查找从 `wrapper.findAll('button')` 改为 `wrapper.findAll('.el-button')` 或 `wrapper.findAll('button')`（Element Plus 按钮渲染为 button 元素）
- 新增编辑资料弹窗、通知偏好保存、错误态、空态、加载态的测试用例
- 不得用 skip/only/todo
- 不 stub Teleport（按 T-9 第 10 条）

---

## 3 现有代码原文摘录

### 3.1 API 函数签名与类型（出处：`apps/web/src/api/profile.ts`）

```ts
import { get, patch, put } from './client';

export interface NotificationPrefs {
  quietHoursEnabled: boolean;
  quietStart: string | null;
  quietEnd: string | null;
  channels: { inApp: boolean; wecom: boolean };
}

export interface ProfileInfo {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  primaryRoleId: number | null;
  kpiRoleId: number | null;
  orgUnitId: number | null;
  wecomUserid: string | null;
  status: string;
  mustChangePassword: boolean;
  notificationPrefs: NotificationPrefs;
}

export function getProfile(): Promise<ProfileInfo> {
  return get<ProfileInfo>('/profile');
}

export function updateProfile(
  data: Partial<Pick<ProfileInfo, 'displayName' | 'email' | 'phone'>>,
): Promise<ProfileInfo> {
  return patch<ProfileInfo>('/profile', { body: data });
}

export function changePassword(data: {
  oldPassword: string;
  newPassword: string;
}): Promise<void> {
  return put<void>('/profile/password', { body: data });
}

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const profile = await getProfile();
  return profile.notificationPrefs;
}

export function updateNotificationPrefs(
  data: NotificationPrefs,
): Promise<NotificationPrefs> {
  return put<NotificationPrefs>('/profile/notification-prefs', { body: data });
}
```

### 3.2 现有状态与操作规则（出处：`apps/web/src/views/ProfileView.vue`）

```ts
const profile = ref<ProfileInfo | null>(null);
const loading = ref(true);
const error = ref('');

const editing = ref(false);
const saving = ref(false);
const profileNotice = ref('');
const form = reactive({ displayName: '', email: '', phone: '' });

const oldPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const changingPassword = ref(false);
const passwordNotice = ref('');

const prefs = reactive<NotificationPrefs>({
  quietHoursEnabled: false,
  quietStart: null,
  quietEnd: null,
  channels: { inApp: true, wecom: false },
});
const prefsSaving = ref(false);
const prefsNotice = ref('');
```

**现有操作规则**：
- `load()`：`loading=true` → `getProfile()` → 成功填充 `profile`、`form`、`prefs` → `loading=false`；失败 `error=messageOf(cause)` → `loading=false`
- `startEdit()`：`profile` 非空时，把 `profile` 的 displayName/email/phone 复制到 `form`，`editing=true`，清空 `profileNotice`
- `saveProfile()`：`saving=true` → `updateProfile({displayName, email: form.email || undefined, phone: form.phone || undefined})` → 成功更新 `profile`、`editing=false`、`profileNotice='保存成功'`；失败 `error=messageOf(cause)` → `saving=false`
- `submitPassword()`：`canChangePassword` 为 true 时 → `changePassword({oldPassword, newPassword})` → 成功清空三个密码字段、`passwordNotice='密码已修改，请重新登录'`；失败 `error=messageOf(cause)` → `changingPassword=false`
- `savePrefs()`：`prefsSaving=true` → `updateNotificationPrefs({quietHoursEnabled, quietStart, quietEnd, channels: {inApp: true, wecom: prefs.channels.wecom}})` → 成功 `Object.assign(prefs, saved)`、`prefsNotice='偏好已保存'`；失败 `error=messageOf(cause)` → `prefsSaving=false`

**现有 computed**：
```ts
const strength = computed(() => {
  const value = newPassword.value;
  if (value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)) {
    return '强';
  }
  if (value.length >= 8) {
    return '弱';
  }
  return '中';
});
const passwordMismatch = computed(
  () => confirmPassword.value.length > 0 && confirmPassword.value !== newPassword.value,
);
const canChangePassword = computed(
  () =>
    oldPassword.value.length > 0 &&
    newPassword.value.length >= 8 &&
    confirmPassword.value === newPassword.value &&
    !changingPassword.value,
);
```

**现有 messageOf**：
```ts
function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}
```

### 3.3 确认弹窗工具（出处：`apps/web/src/utils/confirm.ts`）

```ts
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

本页**不需要**使用 confirmDanger/confirmAction（没有危险操作）。

### 3.4 设计令牌（出处：`apps/web/src/styles/tokens.css`）

可用 CSS 变量（节选）：
- `--bg`、`--surface`、`--fg`、`--fg-2`、`--muted`、`--border`、`--accent`、`--accent-on`、`--danger`、`--success`、`--warn`
- `--radius-sm: 8px`、`--radius-md: 8px`、`--radius-lg: 12px`
- `--shadow-card: 0 0 0 0 transparent`（卡片无阴影）
- `--state-success`、`--state-danger`
- `--text-xs: 12px`、`--text-sm: 14px`、`--text-base: 16px`

---

## 4 页面与交互定义

### 4.1 页面整体布局

```
┌─────────────────────────────────────────────┐
│ 个人中心                                      │
│ 资料、密码与通知偏好                           │
├─────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────┐ │
│ │ 个人资料                    [编辑资料]    │ │
│ │ 用户名：alice                            │ │
│ │ 姓名：爱丽丝                             │ │
│ │ 邮箱：alice@example.com                  │ │
│ │ 电话：13800000000                        │ │
│ │ 主角色 ID：1                             │ │
│ │ KPI 角色 ID：2                           │ │
│ │ 组织 ID：3                               │ │
│ │ 企微账号：—                              │ │
│ └─────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────┐ │
│ │ 修改密码                                 │ │
│ │ 旧密码：[        ]                       │ │
│ │ 新密码：[        ]  密码强度：弱          │ │
│ │ 确认新密码：[     ]                      │ │
│ │ 两次输入的新密码不一致                     │ │
│ │                    [修改密码]            │ │
│ └─────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────┐ │
│ │ 通知偏好                                 │ │
│ │ 开启免打扰：[switch]                     │ │
│ │ 开始：[time-picker] 结束：[time-picker]  │ │
│ │ ☑ 站内通知  ☐ 企微渠道（未启用）          │ │
│ │                    [保存偏好]            │ │
│ └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

### 4.2 页面级四态

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 加载中 | `loading === true` | `<el-skeleton :rows="4" animated />` |
| 错误 | `loading === false && error !== ''` | `<el-result icon="error" title="加载失败" :sub-title="error">` + `<el-button type="primary" @click="load">重试</el-button>` |
| 空 | `loading === false && error === '' && profile === null` | `<el-empty description="暂无个人资料" />` |
| 有数据 | `loading === false && error === '' && profile !== null` | 三个卡片 |

**判断顺序**：先判断 `loading`，再判断 `error`，再判断 `profile === null`，最后渲染有数据内容。

### 4.3 个人资料卡片

**展示方式**：`<el-descriptions :column="2" border>` 展示 8 个字段。

| 字段 | 显示值 |
|---|---|
| 用户名 | `profile.username` |
| 姓名 | `profile.displayName` |
| 邮箱 | `profile.email ?? '—'` |
| 电话 | `profile.phone ?? '—'` |
| 主角色 ID | `profile.primaryRoleId ?? '—'` |
| KPI 角色 ID | `profile.kpiRoleId ?? '—'` |
| 组织 ID | `profile.orgUnitId ?? '—'` |
| 企微账号 | `profile.wecomUserid ?? '—'` |

**按钮**：

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 编辑资料 | 卡片 header 右侧 | 编辑资料 | 始终显示（有数据时） | 打开编辑弹窗 | — | — |

### 4.4 编辑资料弹窗

**触发**：点击「编辑资料」按钮。

**弹窗结构**：
```
<el-dialog v-model="editing" title="编辑资料" width="480px">
  <el-form label-width="80px">
    <el-form-item label="姓名">
      <el-input v-model="form.displayName" />
    </el-form-item>
    <el-form-item label="邮箱">
      <el-input v-model="form.email" type="email" />
    </el-form-item>
    <el-form-item label="电话">
      <el-input v-model="form.phone" />
    </el-form-item>
  </el-form>
  <template #footer>
    <el-button @click="editing = false">取消</el-button>
    <el-button type="primary" :loading="saving" @click="saveProfile">保存</el-button>
  </template>
</el-dialog>
```

**打开时**：`startEdit()` 把 `profile` 的 displayName/email/phone 复制到 `form`，清空 `profileNotice`。

**保存成功**：`profile` 更新、`editing=false`、`ElMessage.success('保存成功')`。

**保存失败**：`error=messageOf(cause)`、`ElMessage.error(messageOf(cause))`、弹窗保持打开。

**取消**：`editing=false`，不调用接口。

### 4.5 修改密码卡片

**表单**：
```
<el-form label-width="80px">
  <el-form-item label="旧密码">
    <el-input v-model="oldPassword" type="password" show-password />
  </el-form-item>
  <el-form-item label="新密码">
    <el-input v-model="newPassword" type="password" show-password />
  </el-form-item>
  <el-form-item label="确认新密码">
    <el-input v-model="confirmPassword" type="password" show-password />
  </el-form-item>
</el-form>
```

**密码强度提示**：`密码强度：{{ strength }}`，显示在表单下方。

**不一致提示**：`passwordMismatch === true` 时显示 `<el-alert type="error" :closable="false" title="两次输入的新密码不一致" />`。

**按钮**：

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 修改密码 | 卡片右下角 | 修改密码 | 始终显示（有数据时） | `submitPassword()` | `ElMessage.success('密码已修改，请重新登录')` | `ElMessage.error(messageOf(cause))` |

**禁用条件**：`:disabled="!canChangePassword"`，`:loading="changingPassword"`。

### 4.6 通知偏好卡片

**表单**：
```
<el-form label-width="80px">
  <el-form-item label="开启免打扰">
    <el-switch v-model="prefs.quietHoursEnabled" />
  </el-form-item>
  <el-form-item label="开始">
    <el-time-picker
      v-model="prefs.quietStart"
      format="HH:mm"
      value-format="HH:mm"
      :disabled="!prefs.quietHoursEnabled"
      placeholder="选择时间"
    />
  </el-form-item>
  <el-form-item label="结束">
    <el-time-picker
      v-model="prefs.quietEnd"
      format="HH:mm"
      value-format="HH:mm"
      :disabled="!prefs.quietHoursEnabled"
      placeholder="选择时间"
    />
  </el-form-item>
  <el-form-item label="通知渠道">
    <el-checkbox :model-value="true" disabled>站内通知</el-checkbox>
    <el-checkbox :model-value="prefs.channels.wecom" disabled>企微渠道（未启用）</el-checkbox>
  </el-form-item>
</el-form>
```

**按钮**：

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 保存偏好 | 卡片右下角 | 保存偏好 | 始终显示（有数据时） | `savePrefs()` | `ElMessage.success('偏好已保存')` | `ElMessage.error(messageOf(cause))` |

**加载态**：`:loading="prefsSaving"`。

---

## 5 权限矩阵

本页面为个人中心，所有角色（销售/工程师/组长/经理/BOSS）看到的内容和可执行的操作**完全一致**，无角色差异。

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 个人资料卡片 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 编辑资料按钮 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 编辑资料弹窗 | 可用 | 可用 | 可用 | 可用 | 可用 |
| 修改密码卡片 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 修改密码按钮 | 可用 | 可用 | 可用 | 可用 | 可用 |
| 通知偏好卡片 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 保存偏好按钮 | 可用 | 可用 | 可用 | 可用 | 可用 |

---

## 6 业务规则与边界情况

1. **邮箱/电话为空**：`form.email` 或 `form.phone` 为空字符串时，提交时转为 `undefined`（现有逻辑 `form.email || undefined`），后端按未提供处理。
2. **密码强度计算**：
   - 长度 ≥8 且含字母和数字 → 「强」
   - 长度 ≥8 但不含字母或数字 → 「弱」
   - 长度 <8 → 「中」
3. **修改密码按钮禁用条件**：旧密码非空、新密码长度 ≥8、确认密码与新密码一致、非提交中，四个条件同时满足才可点击。
4. **免打扰时间**：`quietHoursEnabled === false` 时，开始/结束时间选择器禁用；提交时仍传当前值（可能为 null）。
5. **站内通知**：始终为 true，不可修改（disabled）。
6. **企微渠道**：始终 disabled，不可修改。
7. **加载失败重试**：点击「重试」按钮调用 `load()` 重新加载。
8. **编辑弹窗打开时**：如果 `profile` 为 null，`startEdit()` 直接 return，不打开弹窗。
9. **保存中防重复提交**：`saving`、`changingPassword`、`prefsSaving` 为 true 时，对应按钮 loading 且不可重复点击。
10. **时间格式**：`el-time-picker` 使用 `format="HH:mm"` 和 `value-format="HH:mm"`，保证 v-model 值是 `"HH:mm"` 格式字符串，与后端接口一致。

---

## 7 必须新增或更新的测试用例清单

### 7.1 保留原有用例

**describe('ProfileView')**

**it('改密码表单、强度提示、确认不一致禁用、通知偏好保存')**
- 前置：`mockedGet.mockResolvedValue(PROFILE)`
- 触发：mount 后 `await flushPromises()`
- 断言：
  - 密码输入框数量为 3（`.el-input__inner[type="password"]` 或 `input[type="password"]`）
  - 新密码输入 `abcdefgh` 后显示「密码强度：弱」
  - 新密码输入 `abc12345` 后显示「密码强度：强」
  - 旧密码输入 `OldPass123`、新密码输入 `NewPass456`、确认输入 `Mismatch1` 后显示「两次输入的新密码不一致」
  - 修改密码按钮 disabled
  - 确认密码改为 `NewPass456` 后按钮不再 disabled
  - 存在「保存偏好」按钮

### 7.2 新增用例

**it('加载中显示骨架屏')**
- 前置：`mockedGet.mockReturnValue(new Promise(() => {}))`（永不 resolve）
- 触发：mount 后不 await flushPromises
- 断言：存在 `.el-skeleton`

**it('加载失败显示错误和重试按钮，点击重试后重新加载')**
- 前置：`mockedGet.mockRejectedValueOnce(new ApiError('加载失败'))`，第二次 `mockResolvedValue(PROFILE)`
- 触发：mount 后 `await flushPromises()`
- 断言：显示「加载失败」；点击「重试」按钮后 `await flushPromises()`，显示个人资料卡片

**it('编辑资料弹窗打开、保存成功')**
- 前置：`mockedGet.mockResolvedValue(PROFILE)`，`vi.mocked(updateProfile).mockResolvedValue({...PROFILE, displayName: '新名字'})`
- 触发：mount 后 `await flushPromises()`；点击「编辑资料」按钮；修改姓名输入框；点击弹窗内「保存」按钮；`await flushPromises()`
- 断言：弹窗打开（`document.body` 中存在 `.el-dialog`）；`updateProfile` 被调用且参数包含 `displayName: '新名字'`；弹窗关闭；页面显示「新名字」

**it('编辑资料弹窗取消不调用接口')**
- 前置：`mockedGet.mockResolvedValue(PROFILE)`
- 触发：mount 后 `await flushPromises()`；点击「编辑资料」；点击「取消」
- 断言：`updateProfile` 未被调用；弹窗关闭

**it('通知偏好保存成功')**
- 前置：`mockedGet.mockResolvedValue(PROFILE)`，`vi.mocked(updateNotificationPrefs).mockResolvedValue({...PROFILE.notificationPrefs, quietHoursEnabled: true})`
- 触发：mount 后 `await flushPromises()`；点击「保存偏好」按钮；`await flushPromises()`
- 断言：`updateNotificationPrefs` 被调用；`ElMessage.success` 被调用（或页面无错误提示）

**it('修改密码成功清空表单')**
- 前置：`mockedGet.mockResolvedValue(PROFILE)`，`vi.mocked(changePassword).mockResolvedValue(undefined)`
- 触发：mount 后 `await flushPromises()`；输入旧密码 `OldPass123`、新密码 `NewPass456`、确认 `NewPass456`；点击「修改密码」；`await flushPromises()`
- 断言：`changePassword` 被调用且参数为 `{oldPassword: 'OldPass123', newPassword: 'NewPass456'}`；三个密码输入框值清空

---

## 8 明确不准动的地方

- `apps/web/src/api/profile.ts` — 不改任何函数签名、类型、请求参数、返回字段
- `apps/web/src/api/client.ts` — 不改
- `apps/web/src/router/**` — 不改
- `apps/web/src/stores/**`、`apps/web/src/store/**` — 不改
- `apps/web/src/layout/**` — 不改
- `apps/web/src/components/base/**` — 不删、不改（其他页面还在用）
- `apps/web/src/components/form/**` — 不删、不改（其他页面还在用）
- `apps/web/src/utils/confirm.ts` — 不改（本页不需要用）
- `apps/web/src/styles/tokens.css` — 不改
- `apps/web/src/main.ts` — 不改（Element Plus 已全量注册）

---

## 9 DoD（每条可直接对照代码或命令判定）

1. `ProfileView.vue` 中不再出现 `BaseButton`、`BaseCard`、`BaseEmpty`、`BaseError`、`BaseLoading`、`FormInput` 的 import 或模板标签。
2. `ProfileView.vue` 中所有卡片使用 `<el-card shadow="never">`，卡片标题在 `<template #header>` 中。
3. `ProfileView.vue` 中编辑资料使用 `<el-dialog>` + `<el-form>`，弹窗内只有「取消」和「保存」两个按钮，「保存」为 `type="primary"`。
4. `ProfileView.vue` 中修改密码的三个输入框均为 `<el-input type="password" show-password>`。
5. `ProfileView.vue` 中免打扰开关使用 `<el-switch>`，时间选择使用 `<el-time-picker format="HH:mm" value-format="HH:mm">`。
6. `ProfileView.vue` 中所有成功提示使用 `ElMessage.success(...)`，所有失败提示使用 `ElMessage.error(...)`，页面内不再有 `<p class="profile-notice">` 或 `<p class="profile-error">`。
7. `ProfileView.vue` 中样式只使用 CSS 变量（`var(--xxx)`），不出现硬编码色值（如 `#fff`、`rgb(...)`）。
8. `ProfileView.vue` 中每个卡片区域只有一个 `type="primary"` 按钮。
9. `ProfileView.spec.ts` 中保留原有用例名 `'改密码表单、强度提示、确认不一致禁用、通知偏好保存'`，且断言意图不变。
10. `ProfileView.spec.ts` 中 mount 时 `global.plugins` 包含 `ElementPlus`。
11. `ProfileView.spec.ts` 中不使用 `skip`、`only`、`todo`。
12. `ProfileView.spec.ts` 中不 stub Teleport。
13. 运行 `pnpm --filter web test ProfileView` 全部通过。
14. `git diff` 只包含 `apps/web/src/views/ProfileView.vue` 和 `apps/web/src/views/ProfileView.spec.ts` 两个文件的改动。