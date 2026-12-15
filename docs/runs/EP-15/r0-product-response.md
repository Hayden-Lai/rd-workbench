# EP-15 第 0 轮 product 原始回复（2026-12-16 00:14:59 北京时间）

# EP-15 设置：用户管理与设置布局迁移到 Element Plus

## 1 目标与范围

把「用户管理」页面和「设置布局」从手写组件迁移到 Element Plus，保持后端接口、请求参数、返回字段完全不变。

**范围内：**
- `apps/web/src/views/settings/UsersView.vue`：用户表格、搜索、分页、操作按钮迁移到 Element Plus
- `apps/web/src/views/settings/SettingsLayout.vue`：左侧导航迁移到 Element Plus 风格（保持手写 RouterLink 结构，只改样式与组件）
- `apps/web/src/components/settings/UserFormModal.vue`：新建/编辑用户弹窗迁移到 `el-dialog` + `el-form`
- `apps/web/src/components/settings/ResetPasswordModal.vue`：重置密码弹窗迁移到 `el-dialog`
- `apps/web/src/components/settings/users.spec.ts`：更新测试以适配 Element Plus 组件

**范围外（不准动）：**
- `apps/web/src/api/**`（所有 API 函数、类型定义）
- `apps/web/src/router/**`
- `apps/web/src/stores/**`
- `apps/web/src/layout/**`
- 其他设置页（org-units、roles、work-types、params、calendar、init）
- `apps/web/src/components/base/**`、`apps/web/src/components/form/**`、`apps/web/src/components/table/**`（文件本身不删，别的页面还在用）

**口径约束（不得改）：**
- 后端接口、请求参数、返回字段一律不变
- 所有 HTTP 仍只走 `apps/web/src/api/*.ts`，页面里不得直接 fetch
- 不引入 Naive UI，不保留手写组件（本页迁移后不再引用）
- 不改设置子菜单路由
- 测试不得用 skip/only/todo
- 测试里**不要** stub Teleport（见 T-9 第 10 条）

---

## 2 要改/新建的文件清单

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/settings/UsersView.vue` | 整页迁移：表格 → `el-table`，搜索 → `el-input`，分页 → `el-pagination`，状态 → `el-tag`，按钮 → `el-button` + `el-dropdown`，加载 → `el-skeleton`，空态 → `el-empty`，错误 → `el-alert` |
| `apps/web/src/views/settings/SettingsLayout.vue` | 左侧导航样式迁移：保留 `groups` 数据与 RouterLink 结构，改用 Element Plus 风格样式（白卡片、细边框、圆角），无权限时用 `el-alert` 替代 `BaseError` |
| `apps/web/src/components/settings/UserFormModal.vue` | 弹窗迁移：`BaseModal` → `el-dialog`，`FormInput` → `el-form` + `el-form-item` + `el-input`，角色/组织 ID 输入 → `el-input`（保持 number 输入），按钮 → `el-button` |
| `apps/web/src/components/settings/ResetPasswordModal.vue` | 弹窗迁移：`BaseModal` → `el-dialog`，按钮 → `el-button`，复制按钮用 `el-button` |
| `apps/web/src/components/settings/users.spec.ts` | 更新测试：mount 时加 `ElementPlus` 插件，移除 Teleport stub，适配 el-dropdown 的异步渲染，保留全部用例名与断言意图 |

---

## 3 现有代码原文摘录

### 3.1 API 函数签名与类型（出处：`apps/web/src/api/users.ts`）

```ts
export interface User {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  status: 'active' | 'disabled';
  primaryRoleId: number | null;
  primaryRoleCode: string | null;
  kpiRoleId: number | null;
  kpiRoleCode: string | null;
  orgUnitId: number | null;
  orgUnitName: string | null;
  wecomUserid: string | null;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface UserListParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  status?: string;
}

export interface UserListResponse {
  items: User[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateUserInput {
  username: string;
  display_name: string;
  email?: string;
  phone?: string;
  password: string;
  primary_role_id: number;
  kpi_role_id?: number;
  org_unit_id?: number;
  wecom_userid?: string;
}

export interface UpdateUserInput {
  display_name?: string;
  email?: string | null;
  phone?: string | null;
  primary_role_id?: number;
  kpi_role_id?: number | null;
  org_unit_id?: number | null;
  wecom_userid?: string | null;
  status?: 'active' | 'disabled';
}

export async function listUsers(
  params: UserListParams = {},
): Promise<UserListResponse> {
  return get<UserListResponse>('/users', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.keyword ? { keyword: params.keyword } : {}),
      ...(params.status ? { status: params.status } : {}),
    },
  });
}

export function getUser(id: number): Promise<User> {
  return get<User>(`/users/${id}`);
}

export function createUser(data: CreateUserInput): Promise<User> {
  return post<User>('/users', { body: data });
}

export function updateUser(id: number, data: UpdateUserInput): Promise<User> {
  return patch<User>(`/users/${id}`, { body: data });
}

export function setUserStatus(
  id: number,
  status: 'active' | 'disabled',
): Promise<User> {
  if (status === 'disabled') {
    return post<User>(`/users/${id}/disable`, {
      body: { reason: '管理员停用' },
    });
  }
  return patch<User>(`/users/${id}`, { body: { status: 'active' } });
}

export async function resetUserPassword(
  id: number,
): Promise<{ temporaryPassword: string }> {
  const response = await post<{ temporary_password: string }>(
    `/users/${id}/reset-password`,
  );
  return { temporaryPassword: response.temporary_password };
}
```

### 3.2 confirm 工具函数（出处：`apps/web/src/utils/confirm.ts`）

```ts
export async function confirmDanger(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>
// 主色确认按钮，其余同上
```

### 3.3 现有 UsersView 状态与操作规则（出处：`apps/web/src/views/settings/UsersView.vue`）

```ts
const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('user.manage'));

const items = ref<User[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const keyword = ref('');
const loading = ref(true);
const error = ref('');
const submitting = ref(false);

const formVisible = ref(false);
const editingUser = ref<User | null>(null);
const resetVisible = ref(false);
const temporaryPassword = ref<string | null>(null);

const activeBossCount = computed(
  () =>
    items.value.filter(
      (user) => user.status === 'active' && user.primaryRoleCode === 'boss',
    ).length,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载用户失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listUsers({
      page: page.value,
      pageSize: pageSize.value,
      ...(keyword.value.trim() ? { keyword: keyword.value.trim() } : {}),
    });
    items.value = response.items;
    total.value = response.total;
    page.value = response.page;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editingUser.value = null;
  formVisible.value = true;
}

function openEdit(user: User): void {
  editingUser.value = user;
  formVisible.value = true;
}

async function submitForm(payload: {
  username: string;
  display_name: string;
  email?: string;
  phone?: string;
  password?: string;
  primary_role_id: number;
  kpi_role_id?: number;
  org_unit_id?: number;
  wecom_userid?: string;
}): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    if (editingUser.value) {
      await updateUser(editingUser.value.id, {
        display_name: payload.display_name,
        email: payload.email ?? null,
        phone: payload.phone ?? null,
        primary_role_id: payload.primary_role_id,
        kpi_role_id: payload.kpi_role_id ?? null,
        org_unit_id: payload.org_unit_id ?? null,
        wecom_userid: payload.wecom_userid ?? null,
      });
    } else {
      await createUser(payload as CreateUserInput);
    }
    formVisible.value = false;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

function canDisable(user: User): boolean {
  if (user.status !== 'active') return true;
  return !(user.primaryRoleCode === 'boss' && activeBossCount.value <= 1);
}

async function toggleStatus(user: User): Promise<void> {
  if (submitting.value) return;
  const next = user.status === 'active' ? 'disabled' : 'active';
  if (next === 'disabled') {
    const confirmed = await confirmDanger(`确认停用用户 ${user.username}？`);
    if (!confirmed) return;
  }
  submitting.value = true;
  error.value = '';
  try {
    await setUserStatus(user.id, next);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

async function resetPassword(user: User): Promise<void> {
  submitting.value = true;
  error.value = '';
  temporaryPassword.value = null;
  try {
    const result = await resetUserPassword(user.id);
    temporaryPassword.value = result.temporaryPassword;
    resetVisible.value = true;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

function closeReset(): void {
  resetVisible.value = false;
  temporaryPassword.value = null;
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

onMounted(load);
```

### 3.4 现有 UserFormModal props/emit（出处：`apps/web/src/components/settings/UserFormModal.vue`）

```ts
const props = withDefaults(
  defineProps<{
    visible?: boolean;
    user?: User | null;
    submitting?: boolean;
  }>(),
  { visible: false, user: null, submitting: false },
);

const emit = defineEmits<{
  submit: [
    payload: {
      username: string;
      display_name: string;
      email?: string;
      phone?: string;
      password?: string;
      primary_role_id: number;
      kpi_role_id?: number;
      org_unit_id?: number;
      wecom_userid?: string;
    },
  ];
  cancel: [];
}>();
```

### 3.5 现有 ResetPasswordModal props/emit（出处：`apps/web/src/components/settings/ResetPasswordModal.vue`）

```ts
withDefaults(
  defineProps<{
    visible?: boolean;
    password?: string | null;
  }>(),
  { visible: false, password: null },
);

const emit = defineEmits<{
  close: [];
}>();
```

### 3.6 现有 SettingsLayout 结构（出处：`apps/web/src/views/settings/SettingsLayout.vue`）

```ts
const route = useRoute();
const router = useRouter();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('settings.view'));

const groups = [
  {
    title: '用户与权限',
    items: [
      { label: '用户管理', path: '/settings/users' },
      { label: '组织单元', path: '/settings/org-units' },
      { label: '角色与权限', path: '/settings/roles' },
    ],
  },
  {
    title: '规则与配置',
    items: [
      { label: '工作类型', path: '/settings/work-types' },
      { label: '规则参数', path: '/settings/params' },
      { label: '工作日历', path: '/settings/calendar' },
    ],
  },
  {
    title: '系统',
    items: [{ label: '初始化', path: '/settings/init' }],
  },
];

onMounted(() => {
  if (!canView.value) {
    void router.replace('/403');
  }
});
```

### 3.7 现有测试用例（出处：`apps/web/src/components/settings/users.spec.ts`）

现有用例名（**必须全部保留**）：
1. `users page > 设置台导航与用户列表、弹窗、停用调用`
2. `users page > 无 settings.view 时跳转 403`
3. `last boss hint > 最后一个 BOSS 停用按钮禁用并提示`
4. `reset password once > 临时密码关闭后不再显示`

现有 mock 结构：
```ts
vi.mock('vue-router', async () => {
  const { defineComponent, h } = await import('vue');
  return {
    useRoute: () => ({ path: '/settings/users', params: {} }),
    useRouter: () => ({ replace: replaceMock }),
    RouterLink: defineComponent({
      name: 'RouterLink',
      props: { to: { type: String, required: true } },
      setup(props, { slots }) {
        return () => h('a', { href: props.to }, slots.default?.());
      },
    }),
    RouterView: defineComponent({
      name: 'RouterView',
      setup() {
        return () => null;
      },
    }),
  };
});
vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));
vi.mock('../../api/users', () => ({
  listUsers: vi.fn(),
  getUser: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  setUserStatus: vi.fn(),
  resetUserPassword: vi.fn(),
}));
```

---

## 4 页面与交互定义

### 4.1 UsersView.vue

#### 4.1.1 页面结构（从上到下）

1. **标题行**：左侧「用户管理」标题 + 「账号、角色与状态管理」副标题；右侧「新建用户」主按钮（`el-button type="primary"`，仅 `canManage` 时显示）
2. **搜索栏**：`el-input`，placeholder「搜索用户名或姓名」，`clearable`，回车触发 `load()`，清空触发 `load()`
3. **错误提示**：`el-alert type="error"`，显示 `error` 内容，带「重试」按钮（`el-button size="small"`）
4. **表格区域**：`el-table :data="items" size="small"`
5. **分页**：`el-pagination`

#### 4.1.2 表格列定义

| 列 | 宽度 | 内容 |
|---|---|---|
| 用户名 | min-width 120 | `row.username` |
| 姓名 | min-width 100 | `row.displayName` |
| 邮箱 | min-width 160 | `row.email ?? '—'` |
| 主角色 | min-width 100 | `row.primaryRoleCode ?? '—'`（显示中文，见 6.3） |
| KPI 角色 | min-width 100 | `row.kpiRoleCode ?? '—'`（显示中文，见 6.3） |
| 状态 | width 90 | `el-tag`：active → `type="success"` 文案「启用」；disabled → `type="info"` 文案「停用」 |
| 操作 | width 140，fixed="right" | 「编辑」按钮 + 「更多」下拉 |

#### 4.1.3 操作列按钮

**「编辑」按钮**（`el-button link type="primary" size="small"`）：
- 仅 `canManage` 时显示
- 点击 → `openEdit(row)`

**「更多」下拉**（`el-dropdown`，trigger="click"）：
- 仅 `canManage` 时显示
- 菜单项：
  - 「重置密码」：点击 → `resetPassword(row)`
  - 「停用」/「启用」：点击 → `toggleStatus(row)`；停用为红色文字（`el-dropdown-item` 内用 `class="danger-item"` 或 `type="danger"`）
  - 最后一个 BOSS 的停用项：`disabled`，且菜单外显示提示文字「不能停用最后一个 BOSS」（保留现有逻辑，放在操作列或表格下方）

**el-dropdown 在 jsdom 测试中的注意事项**：`el-dropdown` 设了 `persistent=false` 时菜单点击后延迟渲染，测试打开菜单后要用等待（见 docs/specs/TEST-ENV-03.md）。

#### 4.1.4 四态判断

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton :rows="6" animated` |
| 错误 | `loading === false && error !== ''` | `el-alert type="error"` + 重试按钮 |
| 空 | `loading === false && error === '' && items.length === 0` | `el-empty description="暂无用户"` |
| 有数据 | `loading === false && error === '' && items.length > 0` | `el-table` + `el-pagination` |

**判断顺序**：先判断 `loading`，再判断 `error`，再判断 `items.length === 0`，最后显示表格。

#### 4.1.5 分页

```html
<el-pagination
  v-model:current-page="page"
  :page-size="pageSize"
  :total="total"
  layout="prev, pager, next, total"
  @current-change="handlePageChange"
/>
```

#### 4.1.6 成功/失败提示

- 新建用户成功：`ElMessage.success('用户创建成功')`，关闭弹窗，刷新列表
- 编辑用户成功：`ElMessage.success('用户更新成功')`，关闭弹窗，刷新列表
- 停用用户成功：`ElMessage.success('用户已停用')`，刷新列表
- 启用用户成功：`ElMessage.success('用户已启用')`，刷新列表
- 重置密码成功：打开重置密码弹窗（不额外提示）
- 所有失败：`error.value = messageOf(cause)`，显示 `el-alert`

### 4.2 UserFormModal.vue

#### 4.2.1 弹窗结构

```html
<el-dialog
  :model-value="visible"
  :title="isEdit ? '编辑用户' : '新建用户'"
  width="520px"
  :close-on-click-modal="false"
  @update:model-value="!$event && emit('cancel')"
>
  <el-form label-width="90px" @submit.prevent="submit">
    <!-- 表单项 -->
  </el-form>
  <template #footer>
    <el-button @click="emit('cancel')">取消</el-button>
    <el-button
      type="primary"
      :disabled="invalid || submitting"
      :loading="submitting"
      @click="submit"
    >
      保存
    </el-button>
  </template>
</el-dialog>
```

#### 4.2.2 表单项

| 字段 | 组件 | 规则 |
|---|---|---|
| 用户名 | `el-input` | 必填；编辑时 `disabled` |
| 姓名 | `el-input` | 必填 |
| 邮箱 | `el-input` | 选填；格式校验 `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` |
| 电话 | `el-input` | 选填 |
| 初始密码 | `el-input type="password"` | 仅新建时显示；必填；至少 8 位且包含字母和数字 |
| 主角色 ID | `el-input`（number） | 必填；必须为正整数 |
| KPI 角色 ID | `el-input`（number） | 选填 |
| 组织 ID | `el-input`（number） | 选填 |
| 企微账号 | `el-input` | 选填 |

**校验规则**（保持现有逻辑）：
```ts
const errors = computed(() => {
  const emailInvalid =
    form.email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const passwordInvalid =
    !isEdit.value &&
    (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password));
  const roleInvalid = !/^\d+$/.test(form.primary_role_id);
  return {
    username: form.username.trim() ? '' : '该字段为必填项',
    displayName: form.display_name.trim() ? '' : '该字段为必填项',
    email: emailInvalid ? '邮箱格式不正确' : '',
    password: passwordInvalid ? '密码至少 8 位且包含字母和数字' : '',
    role: roleInvalid ? '请选择主角色' : '',
  };
});
```

**错误显示**：每个 `el-form-item` 的 `error` 属性绑定对应错误信息，或使用 `el-form` 的 rules 校验。推荐用 `el-form` 的 `rules` + `prop` 方式，但保持错误文案不变。

**props/emit 不变**：`visible`、`user`、`submitting` props；`submit`、`cancel` emit。`submit` 的 payload 结构不变。

### 4.3 ResetPasswordModal.vue

#### 4.3.1 弹窗结构

```html
<el-dialog
  :model-value="visible"
  title="重置密码"
  width="420px"
  :close-on-click-modal="false"
  @update:model-value="!$event && emit('close')"
>
  <div class="reset-password">
    <p class="reset-hint">请立即复制并转交，本次关闭后不再显示。</p>
    <div class="reset-row">
      <code class="reset-value">{{ password ?? '' }}</code>
      <el-button
        size="small"
        :disabled="!password"
        @click="copyPassword(password ?? null)"
      >
        复制
      </el-button>
    </div>
  </div>
  <template #footer>
    <el-button type="primary" @click="emit('close')">关闭</el-button>
  </template>
</el-dialog>
```

**复制成功提示**：`ElMessage.success('已复制到剪贴板')`（复制失败不提示，保持现有静默逻辑）。

**props/emit 不变**：`visible`、`password` props；`close` emit。

### 4.4 SettingsLayout.vue

#### 4.4.1 结构

保持现有 `groups` 数据与 RouterLink 结构不变，只改样式与无权限提示组件：

```html
<section class="settings-layout">
  <el-alert
    v-if="!canView"
    type="error"
    :closable="false"
    title="无权限访问设置台（403）"
  />
  <template v-else>
    <aside class="settings-nav">
      <div v-for="group in groups" :key="group.title" class="settings-group">
        <div class="settings-group-title">{{ group.title }}</div>
        <RouterLink
          v-for="item in group.items"
          :key="item.path"
          :to="item.path"
          class="settings-nav-item"
          :class="{ 'settings-nav-item--active': route.path === item.path }"
        >
          {{ item.label }}
        </RouterLink>
      </div>
    </aside>
    <div class="settings-content">
      <RouterView />
    </div>
  </template>
</section>
```

**样式**：保持现有 CSS 变量（`--border`、`--surface`、`--r-lg`、`--accent-soft`、`--accent` 等），不写硬编码色值。移除 `BaseError` import。

---

## 5 权限矩阵

| 操作/区块 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 设置布局（settings.view） | 隐藏/跳 403 | 隐藏/跳 403 | 隐藏/跳 403 | 隐藏/跳 403 | 显示 |
| 用户管理页面 | 不显示 | 不显示 | 不显示 | 不显示 | 显示 |
| 新建用户按钮（user.manage） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 编辑按钮（user.manage） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 更多下拉（user.manage） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 重置密码（user.manage） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 停用/启用（user.manage） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 最后一个 BOSS 停用 | — | — | — | — | 禁用 + 提示 |

**说明**：当前权限模型下，只有拥有 `settings.view` 和 `user.manage` 权限的角色（BOSS）能访问和操作。其他角色不显示按钮，不发送请求。

---

## 6 业务规则与边界情况

### 6.1 角色显示中文

迁移后页面上的角色代码显示中文，不显示英文枚举码。映射关系：

| 英文枚举码 | 中文 |
|---|---|
| `boss` | BOSS |
| `manager` | 经理 |
| `leader` | 组长 |
| `engineer` | 工程师 |
| `sales_ops` | 销售 |

**实现方式**：在 `UsersView.vue` 中新增一个映射函数：

```ts
const ROLE_CODE_LABELS: Record<string, string> = {
  boss: 'BOSS',
  manager: '经理',
  leader: '组长',
  engineer: '工程师',
  sales_ops: '销售',
};

function roleLabel(code: string | null): string {
  if (!code) return '—';
  return ROLE_CODE_LABELS[code] ?? code;
}
```

### 6.2 最后一个 BOSS 保护

- `canDisable(user)` 逻辑不变：如果用户是 active 状态的 BOSS 且 `activeBossCount <= 1`，则不能停用
- 在「更多」下拉中，停用项 `disabled`
- 提示文字「不能停用最后一个 BOSS」保留显示

### 6.3 停用确认

- 停用操作必须调用 `confirmDanger` 二次确认，文案：`确认停用用户 ${user.username}？`
- 启用操作不需要二次确认

### 6.4 搜索

- 搜索关键词 trim 后为空则不传 `keyword` 参数
- 回车触发搜索，清空触发搜索
- 搜索时保持当前页码（现有逻辑）

### 6.5 分页

- `pageSize` 固定为 20
- 页码变化触发 `handlePageChange` → `load()`

### 6.6 弹窗关闭

- 新建/编辑弹窗关闭时不清空表单数据（下次打开时通过 `watch(visible)` 重新同步）
- 重置密码弹窗关闭时清空 `temporaryPassword`（现有 `closeReset` 逻辑）

### 6.7 提交防重

- `submitting` 为 true 时，表单提交按钮 `disabled` + `loading`
- `submitForm` 开头检查 `if (submitting.value) return`

### 6.8 错误处理

- 所有 API 错误通过 `messageOf(cause)` 提取中文文案
- `ApiError` 实例显示 `cause.message`，其他显示「加载用户失败，请稍后重试」

---

## 7 必须新增或更新的测试用例清单

### 7.1 测试环境变更

- mount 时 `global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）
- **移除** `TeleportStub` 和 `stubs: { Teleport: TeleportStub }`（T-9 第 10 条：不要 stub Teleport）
- el-dialog 会 teleport 到 body，测试用 `attachTo: document.body` 并从 `document.body` 查元素
- el-dropdown 菜单点击后延迟渲染，测试打开菜单后要用等待（`await flushPromises()` 或 `await nextTick()`）

### 7.2 保留的用例（用例名不变，断言意图不变）

#### 用例 1：`users page > 设置台导航与用户列表、弹窗、停用调用`

- **前置**：`setupStore(['settings.view', 'user.manage'])`，mock `listUsers` 返回 1 个用户
- **触发**：
  1. mount SettingsLayout，断言导航文字
  2. mount UsersView，`await flushPromises()`
  3. 断言 `alice`、`爱丽丝` 显示
  4. 点击「新建用户」按钮 → 断言弹窗出现（从 `document.body` 查 `.el-dialog` 或 `.user-form`）
  5. 点击「编辑」按钮 → 断言弹窗出现
  6. 打开「更多」下拉 → 点击「停用」→ 断言 `mockedStatus` 被调用 `(1, 'disabled')`
- **断言**：
  - `layout.text()` 包含「用户与权限」「规则与配置」「用户管理」
  - `wrapper.text()` 包含 `alice`、`爱丽丝`
  - 弹窗出现
  - `mockedStatus` 被调用 `(1, 'disabled')`

#### 用例 2：`users page > 无 settings.view 时跳转 403`

- **前置**：`setupStore(['user.manage'])`（无 `settings.view`）
- **触发**：mount SettingsLayout，`await flushPromises()`
- **断言**：
  - `layout.text()` 包含「无权限访问设置台」
  - `replaceMock` 被调用 `('/403')`

#### 用例 3：`last boss hint > 最后一个 BOSS 停用按钮禁用并提示`

- **前置**：mock `listUsers` 返回 1 个 BOSS 用户（`primaryRoleCode: 'boss'`）
- **触发**：mount UsersView，`await flushPromises()`，打开「更多」下拉
- **断言**：
  - 停用菜单项 `disabled`
  - `wrapper.text()` 包含「不能停用最后一个 BOSS」

#### 用例 4：`reset password once > 临时密码关闭后不再显示`

- **前置**：`setupStore(['settings.view', 'user.manage'])`，mock `resetUserPassword` 返回 `{ temporaryPassword: 'Temp#12345' }`
- **触发**：
  1. mount UsersView，`await flushPromises()`
  2. 打开「更多」下拉 → 点击「重置密码」→ `await flushPromises()`
  3. 断言 `Temp#12345` 显示
  4. 点击「关闭」→ `await flushPromises()`
  5. 断言 `Temp#12345` 不显示
  6. mock `resetUserPassword` 返回 pending Promise
  7. 再次点击「重置密码」→ `await flushPromises()`
  8. 断言 `Temp#12345` 不显示
- **断言**：如上

### 7.3 新增用例

#### 用例 5：`users page > 搜索触发列表刷新`

- **前置**：`setupStore(['settings.view', 'user.manage'])`，mock `listUsers` 返回空列表
- **触发**：mount UsersView，`await flushPromises()`，在 `el-input` 中输入关键词，触发回车
- **断言**：`mockedList` 被调用时包含 `keyword` 参数

#### 用例 6：`users page > 空列表显示空状态`

- **前置**：mock `listUsers` 返回 `{ items: [], page: 1, pageSize: 20, total: 0 }`
- **触发**：mount UsersView，`await flushPromises()`
- **断言**：`wrapper.text()` 包含「暂无用户」

#### 用例 7：`users page > 加载失败显示错误与重试`

- **前置**：mock `listUsers` reject `new ApiError('加载用户失败')`
- **触发**：mount UsersView，`await flushPromises()`
- **断言**：`wrapper.text()` 包含错误文案；点击「重试」后 `mockedList` 再次被调用

#### 用例 8：`users page > 角色代码显示中文`

- **前置**：mock `listUsers` 返回用户 `primaryRoleCode: 'engineer'`、`kpiRoleCode: 'leader'`
- **触发**：mount UsersView，`await flushPromises()`
- **断言**：`wrapper.text()` 包含「工程师」「组长」，不包含 `engineer`、`leader`

---

## 8 明确不准动的地方

| 路径 | 说明 |
|---|---|
| `apps/web/src/api/**` | 所有 API 函数、类型定义、请求参数、返回字段 |
| `apps/web/src/router/**` | 路由配置 |
| `apps/web/src/stores/**` | Pinia stores |
| `apps/web/src/layout/**` | 布局组件 |
| `apps/web/src/components/base/**` | 手写基础组件（文件不删，别的页面还在用） |
| `apps/web/src/components/form/**` | 手写表单组件（文件不删） |
| `apps/web/src/components/table/**` | 手写表格组件（文件不删） |
| `apps/web/src/utils/confirm.ts` | confirm 工具函数 |
| `apps/web/src/styles/tokens.css` | 设计令牌 |
| 其他设置页 | org-units、roles、work-types、params、calendar、init |

**禁止事项：**
- 页面里不得直接 `fetch`
- 不得引入 Naive UI
- 不得使用 `window.prompt` / `window.confirm` / `window.alert`
- 不得使用 `skip` / `only` / `todo`
- 不得 stub Teleport
- 不得在模板标签名上写泛型（如 `<el-table<X>>`）
- 不得写硬编码色值（颜色只用 CSS 变量）

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **UsersView.vue 不再 import 任何 `components/base/**`、`components/form/**`、`components/table/**` 下的组件**：grep `UsersView.vue` 中 `import.*components/(base|form|table)` 无结果
2. **UsersView.vue 使用 `el-table`、`el-input`、`el-pagination`、`el-tag`、`el-dropdown`、`el-skeleton`、`el-empty`、`el-alert`**：grep 这些标签名在模板中出现
3. **UserFormModal.vue 使用 `el-dialog` + `el-form` + `el-input`**：grep 这些标签名在模板中出现
4. **ResetPasswordModal.vue 使用 `el-dialog`**：grep `el-dialog` 在模板中出现
5. **SettingsLayout.vue 不再 import `BaseError`**：grep `BaseError` 无结果
6. **SettingsLayout.vue 使用 `el-alert` 替代 `BaseError`**：grep `el-alert` 在模板中出现
7. **「新建用户」是页面唯一主按钮**：grep `type="primary"` 在 UsersView.vue 模板中只出现 1 次（新建用户按钮）
8. **每行操作只保留「编辑」一个常用操作，「重置密码」「停用/启用」在「更多」下拉中**：grep 操作列模板，确认「编辑」在 `el-table-column` 内直接渲染，「重置密码」「停用/启用」在 `el-dropdown-item` 内
9. **停用操作使用 `confirmDanger` 二次确认**：grep `confirmDanger` 在 UsersView.vue 中出现
10. **停用菜单项为红色**：grep 停用 `el-dropdown-item` 有 `class` 或 `type` 标记红色样式
11. **角色代码显示中文**：grep `roleLabel` 函数在 UsersView.vue 中定义并在模板中使用
12. **所有 API 调用仍走 `apps/web/src/api/users.ts`**：grep UsersView.vue 中 `import.*api/users` 存在，无 `fetch(` 调用
13. **测试全部通过**：运行 `pnpm --filter web test -- components/settings/users.spec.ts` 无失败
14. **测试无 skip/only/todo**：grep `\.skip|\.only|\.todo` 在 users.spec.ts 中无结果
15. **测试无 Teleport stub**：grep `Teleport` 在 users.spec.ts 中无 `stubs` 相关代码
16. **测试 mount 时加 ElementPlus 插件**：grep `ElementPlus` 在 users.spec.ts 中出现
17. **现有 4 个用例名全部保留**：grep 用例名在 users.spec.ts 中全部存在
18. **无硬编码色值**：grep `#[0-9a-fA-F]{3,8}` 在 5 个改动文件中无结果（CSS 变量除外）
19. **无 `window.confirm` / `window.alert` / `window.prompt`**：grep 这些调用在 5 个改动文件中无结果
20. **el-table 插槽 row 类型处理**：grep 模板中无 `<el-table<` 泛型语法；脚本中有接收 `unknown` 并做类型收窄的函数（如 `roleLabel` 接收 `string | null`）