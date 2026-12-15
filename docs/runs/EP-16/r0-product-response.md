# EP-16 第 0 轮 product 原始回复（2026-12-16 00:14:51 北京时间）

# RolesView.vue 迁移到 Element Plus 详细规格

## 1 目标与范围

把 `apps/web/src/views/settings/RolesView.vue` 从手写组件（BaseButton/BaseModal/BaseTag/BaseToast/FormInput 等）迁移到 Element Plus 组件，并按 Plane 观感重做交互。后端接口、请求参数、返回字段一律不变。

**范围**：
- 只改 `apps/web/src/views/settings/RolesView.vue` 和 `apps/web/src/views/settings/RolesView.spec.ts` 两个文件。
- 预计改动：Vue 文件约 350 行，spec 约 200 行，合计 ≤ 550 行。

**不准动**：`apps/web/src/api/**`、`apps/web/src/router/**`、`apps/web/src/stores/**`、`apps/web/src/layout/**`、其他设置页、`components/base/**`、`components/form/**`（文件本身不删）。

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/settings/RolesView.vue`（重写）

**script 部分改动**：
- 删除所有 `components/base/**`、`components/form/**` 的 import。
- 新增 import：`ElMessage`（从 `'element-plus'`）、`MoreFilled`（从 `'@element-plus/icons-vue'`）。
- 保留 import：`computed, onMounted, reactive, ref`（vue）、`usePermission`、`ApiError`、`confirmDanger`、`createRole, deleteRole, getRoles, resetRole, updateRole, type Role`（api/roles）。
- 删除 `toastVisible`、`toastMessage` 两个 ref，`notify` 函数改为调用 `ElMessage.success(message)`。
- 保留所有其他状态变量和函数逻辑不变（`roles`、`selectedId`、`checked`、`loading`、`error`、`saving`、`createVisible`、`creating`、`newRole`、`PERMISSION_NAMES`、`SENSITIVE`、`ACTION_MENU`、`permissionCodes`、`selectedRole`、`readOnly`、`permissionName`、`menuKey`、`actionKey`、`messageOf`、`selectRole`、`load`、`toggle`、`save`、`restoreDefault`、`remove`、`submitCreate`）。
- `toggle` 函数签名改为 `toggle(code: string, checked: boolean)`，不再接收 Event 对象（el-checkbox 的 change 事件直接给布尔值）。
- 新增函数 `handlePermissionChange(code: string, checked: boolean)`，内部调用 `toggle`。
- 新增函数 `rowToRole(row: unknown): Role`，用于 el-table 插槽里把 `DefaultRow` 转成 `Role`（类型收窄）。

**template 部分改动**：
- 页面标题行保留 `<h1>角色与权限</h1>` 和副标题。
- 「新建自定义角色」按钮改为 `<el-button type="primary" v-if="canManage" @click="createVisible = true">新建自定义角色</el-button>`。
- 无权限时用 `<el-empty description="无权限管理角色（403）" />`。
- 加载中用 `<el-skeleton :rows="6" animated />`。
- 错误用 `<el-alert type="error" :title="error" show-icon :closable="false" />` + 重试按钮 `<el-button size="small" @click="load()">重试</el-button>`。
- 空列表用 `<el-empty description="暂无角色" />`。
- 角色表格用 `<el-table :data="roles" row-key="id">`，列定义见 §4.2。
- 权限矩阵表格用 `<el-table :data="permissionRows" row-key="code">`，列定义见 §4.3。
- 新建角色弹窗用 `<el-dialog v-model="createVisible" title="新建自定义角色" width="480px">` + `<el-form>`。
- 删除 `BaseToast` 相关模板。

**style 部分改动**：
- 删除所有手写表格样式，改用 Element Plus 默认样式 + 少量 scoped 样式调整（行高、间距）。
- 保留页面容器样式（`.roles-view`、`.roles-head`、`.roles-subtitle`、`.roles-matrix`、`.matrix-head`）。
- 新增 `.roles-table-card`、`.matrix-card` 白卡片样式（`background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg);`）。
- 新增 `.status-dot` 样式（小圆点 + 文字）。
- 新增 `.perm-code`、`.perm-meta` 等宽字体样式。

### 2.2 `apps/web/src/views/settings/RolesView.spec.ts`（重写）

- 保留全部现有用例名与断言意图（3 个 describe 块、4 个 it 用例）。
- 删除 `TeleportStub`，按 T-9 第 10 条**不要** stub Teleport。
- mount 时 `global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）。
- mount 时加 `attachTo: document.body`。
- 新增 `vi.mock('@/utils/confirm')`，mock `confirmDanger` 返回 `true`。
- 选择器从 `input[type="checkbox"]` 改为 Element Plus 的 `.el-checkbox`。
- 按钮查找从 `button` 文本改为 `.el-button` 文本。
- 新增用例见 §7。

---

## 3 现有代码原文摘录

### 3.1 API 函数签名与类型（出处：`apps/web/src/api/roles.ts`）

```typescript
export type RoleDataScope = 'self' | 'group' | 'team' | 'related' | 'all';

export interface Role {
  id: number;
  code: string;
  name: string;
  description: string | null;
  dataScope: RoleDataScope;
  isDefault: boolean;
  isImmutable: boolean;
  isActive: boolean;
  permissions: string[];
}

export interface RoleListResponse {
  items: Role[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateRoleInput {
  code: string;
  name: string;
  description: string;
  data_scope: RoleDataScope;
  permissions: string[];
}

export interface UpdateRoleInput {
  name?: string;
  description?: string;
  data_scope?: RoleDataScope;
  permissions?: string[];
}

export async function getRoles(): Promise<Role[]> {
  const response = await get<RoleListResponse>('/roles', {
    query: { page: 1, pageSize: 100 },
  });
  return response.items ?? [];
}

export function getRole(id: number): Promise<Role> {
  return get<Role>(`/roles/${id}`);
}

export function createRole(data: CreateRoleInput): Promise<Role> {
  return post<Role>('/roles', { body: data });
}

export function updateRole(id: number, data: UpdateRoleInput): Promise<Role> {
  return patch<Role>(`/roles/${id}`, { body: data });
}

export function resetRole(id: number): Promise<Role> {
  return post<Role>(`/roles/${id}/restore-default`);
}

export function deleteRole(id: number): Promise<void> {
  return del(`/roles/${id}`);
}
```

### 3.2 现有状态与操作规则（出处：`apps/web/src/views/settings/RolesView.vue`）

```typescript
const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('role.manage'));

const roles = ref<Role[]>([]);
const selectedId = ref<number | null>(null);
const checked = ref<Set<string>>(new Set());
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const createVisible = ref(false);
const creating = ref(false);
const newRole = reactive({ code: '', name: '', description: '' });

const PERMISSION_NAMES: Record<string, string> = {
  'workbench.view': '工作台查看',
  'mywork.view': '我的计划与任务查看',
  'task.create': '新建任务',
  'acceptance.review': '验收审核',
  'settlement.view': '结算查看',
  'settlement.publish': '结算发布',
  'settlement.unlock': '结算解锁',
  'points.view': '积分查看',
  'notification.view': '消息查看',
  'settings.view': '设置台查看',
  'user.manage': '用户管理',
  'role.manage': '角色管理',
  'config.admin': '配置管理',
  'plan.lock': '锁定计划',
  'support.view': '支持单查看',
  'support.create': '支持单创建',
  'support.claim': '支持单认领',
  'support.review': '支持单审核',
  'content.request.create': '内容需求创建',
  'content.request.view': '内容需求查看',
  'content.request.review': '内容需求评估',
  'content.request.claim': '内容需求认领',
  'content.request.assign': '内容需求指派',
};

const SENSITIVE = new Set([
  'role.manage',
  'config.admin',
  'settlement.unlock',
]);

const ACTION_MENU: Record<string, string> = {
  'task.create': 'mywork.view',
  'task.edit': 'mywork.view',
  'support.create': 'support.view',
  'support.claim': 'support.view',
  'content.request.create': 'content.request.view',
  'content.request.review': 'content.request.view',
  'content.request.claim': 'content.request.view',
  'content.request.assign': 'content.request.view',
};

const permissionCodes = computed(() => {
  const codes = new Set<string>();
  for (const role of roles.value) {
    for (const code of role.permissions ?? []) codes.add(code);
  }
  for (const code of checked.value) codes.add(code);
  return [...codes].sort();
});

const selectedRole = computed(
  () => roles.value.find((role) => role.id === selectedId.value) ?? null,
);
const readOnly = computed(
  () => selectedRole.value?.isImmutable === true || !canManage.value,
);

function permissionName(code: string): string {
  return PERMISSION_NAMES[code] ?? code;
}

function menuKey(code: string): string {
  if (code.endsWith('.view')) return code;
  const explicit = ACTION_MENU[code];
  if (explicit) return explicit;
  const prefix = code.split('.')[0];
  return `${prefix}.view`;
}

function actionKey(code: string): string {
  return code.endsWith('.view') ? '' : (code.split('.').at(-1) ?? '');
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载角色失败，请稍后重试';
}

function selectRole(role: Role): void {
  selectedId.value = role.id;
  checked.value = new Set(role.permissions ?? []);
}

async function load(preferredId?: number): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const rows = await getRoles();
    roles.value = rows;
    const target =
      rows.find((role) => role.id === (preferredId ?? selectedId.value)) ??
      rows[0] ??
      null;
    if (target) selectRole(target);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function toggle(code: string, event: Event): void {
  const next = new Set(checked.value);
  const isChecked = (event.target as HTMLInputElement).checked;
  if (isChecked) {
    next.add(code);
    const menu = menuKey(code);
    if (menu !== code && permissionCodes.value.includes(menu)) {
      next.add(menu);
    }
  } else {
    next.delete(code);
    if (code.endsWith('.view')) {
      for (const candidate of permissionCodes.value) {
        if (candidate !== code && menuKey(candidate) === code) {
          next.delete(candidate);
        }
      }
    }
  }
  checked.value = next;
}

async function save(): Promise<void> {
  const role = selectedRole.value;
  if (!role || role.isImmutable || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateRole(role.id, {
      permissions: [...checked.value].sort(),
    });
    notify('保存成功');
    await load(role.id);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function restoreDefault(role: Role): Promise<void> {
  if (role.isImmutable || role.isDefault !== true) return;
  saving.value = true;
  try {
    await resetRole(role.id);
    notify('已恢复默认权限');
    await load(role.id);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function remove(role: Role): Promise<void> {
  if (role.isImmutable || role.isDefault) return;
  const confirmed = await confirmDanger(`确认删除角色 ${role.name}？`);
  if (!confirmed) return;
  saving.value = true;
  try {
    await deleteRole(role.id);
    notify('角色已删除');
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function submitCreate(): Promise<void> {
  if (
    !newRole.code.trim() ||
    !newRole.name.trim() ||
    creating.value
  ) {
    return;
  }
  creating.value = true;
  try {
    const created = await createRole({
      code: newRole.code.trim(),
      name: newRole.name.trim(),
      description: newRole.description.trim(),
      data_scope: 'self',
      permissions: [],
    });
    createVisible.value = false;
    newRole.code = '';
    newRole.name = '';
    newRole.description = '';
    notify('角色已创建');
    await load(created.id);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    creating.value = false;
  }
}

onMounted(load);
```

### 3.3 现有测试用例（出处：`apps/web/src/views/settings/RolesView.spec.ts`）

```typescript
describe('roles matrix', () => {
  it('角色列表、BOSS 只读、保存调用 updateRole', async () => { ... });
  it('无 role.manage 显示 403', async () => { ... });
});

describe('auto menu', () => {
  it('勾选功能权限自动补齐菜单，取消菜单时移除功能权限', async () => { ... });
});
```

### 3.4 confirmDanger 签名（出处：`apps/web/src/utils/confirm.ts`）

```typescript
export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}
```

---

## 4 页面与交互定义

### 4.1 页面整体结构

```
<section class="roles-view">
  <header class="roles-head">
    <div>
      <h1>角色与权限</h1>
      <p class="roles-subtitle">角色权限矩阵与自定义角色</p>
    </div>
    <el-button v-if="canManage" type="primary" @click="createVisible = true">
      新建自定义角色
    </el-button>
  </header>

  <!-- 四态判断 -->
  <el-empty v-if="!canManage" description="无权限管理角色（403）" />
  <el-skeleton v-else-if="loading" :rows="6" animated />
  <div v-else-if="error" class="error-block">
    <el-alert type="error" :title="error" show-icon :closable="false" />
    <el-button size="small" @click="load()">重试</el-button>
  </div>
  <el-empty v-else-if="roles.length === 0" description="暂无角色" />

  <template v-else>
    <!-- 角色表格卡片 -->
    <div class="roles-table-card">
      <el-table :data="roles" row-key="id"> ... </el-table>
    </div>

    <!-- 权限矩阵卡片 -->
    <div v-if="selectedRole" class="matrix-card">
      <div class="matrix-head">
        <h2>{{ selectedRole.name }} 的权限矩阵</h2>
        <span v-if="readOnly" class="immutable-hint">
          {{ selectedRole.isImmutable ? 'BOSS 角色不可修改' : '无权限修改' }}
        </span>
        <el-button
          type="primary"
          size="small"
          :disabled="readOnly || saving"
          :loading="saving"
          @click="save"
        >
          保存
        </el-button>
      </div>
      <el-table :data="permissionRows" row-key="code"> ... </el-table>
    </div>
  </template>

  <!-- 新建角色弹窗 -->
  <el-dialog v-model="createVisible" title="新建自定义角色" width="480px">
    <el-form label-width="80px" @submit.prevent="submitCreate">
      <el-form-item label="角色编码" required>
        <el-input v-model="newRole.code" placeholder="如：custom_ops" />
      </el-form-item>
      <el-form-item label="角色名称" required>
        <el-input v-model="newRole.name" placeholder="如：运营专员" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="newRole.description" type="textarea" :rows="3" />
      </el-form-item>
      <div class="dialog-actions">
        <el-button @click="createVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!newRole.code.trim() || !newRole.name.trim() || creating"
          :loading="creating"
          @click="submitCreate"
        >
          创建
        </el-button>
      </div>
    </el-form>
  </el-dialog>
</section>
```

### 4.2 角色表格（el-table）

**列定义**：

| 列 | 宽度 | 内容 |
|---|---|---|
| 角色编码 | 140px | `{{ row.code }}`，等宽字体 |
| 名称 | 120px | `{{ row.name }}` |
| 描述 | 自适应 | `{{ row.description ?? '—' }}` |
| 默认 | 80px | `{{ row.isDefault ? '是' : '否' }}` |
| 不可变 | 80px | `{{ row.isImmutable ? '是' : '否' }}` |
| 状态 | 90px | 小圆点 + 文字（见下） |
| 操作 | 200px | 见按钮清单 |

**状态列**：
```html
<el-table-column label="状态" width="90">
  <template #default="{ row }">
    <span class="status-dot" :class="row.isActive ? 'is-active' : 'is-inactive'">
      <span class="dot"></span>
      {{ row.isActive ? '启用' : '停用' }}
    </span>
  </template>
</el-table-column>
```

**操作列按钮清单**：

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 编辑权限 | 行内普通按钮 | 编辑权限 | 始终显示（不可变角色也显示，点击后矩阵只读） | `selectRole(row)` | 无 | 无 |
| 更多下拉 | 行内 el-dropdown | 更多 | 始终显示 | 展开菜单 | 无 | 无 |
| 恢复默认 | 更多菜单项 | 恢复默认 | `!row.isImmutable && row.isDefault` | `restoreDefault(row)` | `ElMessage.success('已恢复默认权限')` | `error.value = messageOf(cause)` |
| 删除 | 更多菜单项，红色 | 删除 | `!row.isImmutable && !row.isDefault` | `remove(row)`（内部先 confirmDanger） | `ElMessage.success('角色已删除')` | `error.value = messageOf(cause)` |

**不可变提示**：当 `row.isImmutable` 时，操作列显示 `<span class="immutable-hint">BOSS 角色不可修改</span>`。

**行点击**：点击「编辑权限」按钮才选中角色，不设行点击事件。

### 4.3 权限矩阵表格（el-table）

**数据源**：`permissionRows` computed，从 `permissionCodes` 映射为对象数组：

```typescript
const permissionRows = computed(() =>
  permissionCodes.value.map((code) => ({
    code,
    name: permissionName(code),
    menu: menuKey(code),
    action: actionKey(code) || '—',
    sensitive: SENSITIVE.has(code),
    checked: checked.value.has(code),
  })),
);
```

**列定义**：

| 列 | 宽度 | 内容 |
|---|---|---|
| 授权 | 70px | `<el-checkbox :model-value="row.checked" :disabled="readOnly" @change="(val) => handlePermissionChange(row.code, val)" />` |
| 权限码 | 200px | `{{ row.code }}`，等宽字体 |
| 中文名 | 160px | `{{ row.name }}` |
| 菜单 key | 160px | `{{ row.menu }}`，等宽字体 |
| 动作 key | 100px | `{{ row.action }}`，等宽字体 |
| 敏感 | 80px | `{{ row.sensitive ? '敏感' : '—' }}`，敏感时用 `<el-tag type="warning" size="small">敏感</el-tag>` |

**四态判断**：
- 权限矩阵没有独立的加载/错误/空状态，它跟随角色列表的四态。
- 当 `selectedRole` 为 null 时不渲染矩阵。
- 当 `permissionCodes` 为空时，el-table 显示「暂无数据」默认空状态。

### 4.4 新建角色弹窗

**四态判断**：
- 弹窗本身无加载/错误/空状态。
- 创建中：`creating` 为 true 时，创建按钮显示 loading，禁用。
- 创建失败：`error.value` 显示在页面顶部错误块（弹窗不关闭）。

**按钮清单**：

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 取消 | 弹窗底部 | 取消 | 始终显示 | `createVisible = false` | 无 | 无 |
| 创建 | 弹窗底部，主按钮 | 创建 | 始终显示 | `submitCreate()` | `ElMessage.success('角色已创建')` | `error.value = messageOf(cause)` |

**表单校验**：
- 角色编码必填（trim 后非空）。
- 角色名称必填（trim 后非空）。
- 描述选填。
- 创建按钮在编码或名称为空时禁用。

### 4.5 页面级四态判断条件与先后顺序

```
if (!canManage) → 显示 403 空状态
else if (loading) → 显示骨架屏
else if (error) → 显示错误 + 重试按钮
else if (roles.length === 0) → 显示空状态
else → 显示角色表格 + 权限矩阵
```

---

## 5 权限矩阵

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面访问 | 显示 403 | 显示 403 | 显示 403 | 显示 403 | 正常显示 |
| 新建自定义角色按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 角色表格 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 编辑权限按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 更多下拉 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 恢复默认菜单项 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 按角色条件显示 |
| 删除菜单项 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 按角色条件显示 |
| 权限矩阵 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 权限勾选框 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 可勾选（不可变角色只读） |
| 保存按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（不可变角色禁用） |

**说明**：
- `canManage = hasPermission('role.manage')`，只有 BOSS 角色有该权限。
- 不可变角色（`isImmutable === true`）的权限勾选框禁用，保存按钮禁用。
- 默认角色（`isDefault === true`）不显示删除菜单项。
- 非默认角色不显示恢复默认菜单项。

---

## 6 业务规则与边界情况

### 6.1 权限勾选联动规则（保留现有逻辑）

**勾选功能权限时自动补齐菜单权限**：
- 当勾选 `task.create` 时，如果 `mywork.view` 已在权限列表中，自动勾选 `mywork.view`。
- 规则：`menuKey(code)` 返回该功能权限对应的菜单权限码；如果菜单权限码已在 `permissionCodes` 中，则自动勾选。

**取消菜单权限时自动移除功能权限**：
- 当取消 `mywork.view` 时，所有 `menuKey(candidate) === 'mywork.view'` 的功能权限（如 `task.create`）自动取消勾选。

**算例**：
1. 当前勾选 `['mywork.view']`，勾选 `task.create` → 结果 `['mywork.view', 'task.create']`。
2. 当前勾选 `['mywork.view', 'task.create']`，取消 `mywork.view` → 结果 `[]`。
3. 当前勾选 `['support.view']`，勾选 `support.create` → 结果 `['support.view', 'support.create']`。
4. 当前勾选 `['support.view', 'support.create']`，取消 `support.view` → 结果 `[]`。

### 6.2 边界情况

| 场景 | 行为 |
|---|---|
| 角色列表为空 | 显示「暂无角色」空状态 |
| 加载失败 | 显示错误 + 重试按钮 |
| 无 `role.manage` 权限 | 显示「无权限管理角色（403）」空状态 |
| 选中不可变角色 | 权限勾选框禁用，保存按钮禁用，显示「BOSS 角色不可修改」 |
| 删除默认角色 | 不显示删除菜单项 |
| 恢复非默认角色 | 不显示恢复默认菜单项 |
| 创建角色时编码/名称为空 | 创建按钮禁用 |
| 创建角色失败 | 弹窗不关闭，页面顶部显示错误 |
| 保存权限失败 | 页面顶部显示错误 |
| 删除角色确认取消 | 不调用 API，不显示提示 |
| 保存中重复点击 | `saving` 为 true 时保存按钮 loading 禁用 |
| 创建中重复点击 | `creating` 为 true 时创建按钮 loading 禁用 |

---

## 7 必须新增或更新的测试用例清单

### 7.1 保留的现有用例（更新选择器）

**describe: roles matrix**
1. `it('角色列表、BOSS 只读、保存调用 updateRole')`
   - 前置：mock `getRoles` 返回 ROLES，mock `updateRole` 返回 ROLES[0]。
   - 触发：mount 后 `await flushPromises()`；查找 `.el-checkbox` 中 value 为 `task.create` 的，`setValue(true)`；点击「保存」按钮。
   - 断言：页面包含 `engineer`、`BOSS`；BOSS 行包含「BOSS 角色不可修改」；BOSS 行按钮 disabled；`mywork.view` 复选框 checked；`updateRole` 被调用，参数为 `(1, { permissions: ['mywork.view', 'task.create'] })`；页面包含「保存成功」。

2. `it('无 role.manage 显示 403')`
   - 前置：mount 时 permissions 传 `[]`。
   - 触发：`await flushPromises()`。
   - 断言：页面包含「无权限管理角色」。

**describe: auto menu**
3. `it('勾选功能权限自动补齐菜单，取消菜单时移除功能权限')`
   - 前置：mock `getRoles` 返回 ROLES。
   - 触发：勾选 `task.create`；断言 `mywork.view` checked；取消 `mywork.view`；断言 `task.create` 未 checked。

### 7.2 新增用例

**describe: roles matrix**
4. `it('删除自定义角色调用 confirmDanger 和 deleteRole')`
   - 前置：mock `getRoles` 返回 ROLES，mock `confirmDanger` 返回 `true`，mock `deleteRole` 返回 `undefined`。
   - 触发：点击 admin 行的「更多」下拉，点击「删除」菜单项，`await flushPromises()`。
   - 断言：`confirmDanger` 被调用，参数包含「确认删除角色 管理员？」；`deleteRole` 被调用，参数为 `3`；页面包含「角色已删除」。

5. `it('恢复默认角色调用 resetRole')`
   - 前置：mock `getRoles` 返回 ROLES，mock `resetRole` 返回 ROLES[0]。
   - 触发：点击 engineer 行的「更多」下拉，点击「恢复默认」菜单项，`await flushPromises()`。
   - 断言：`resetRole` 被调用，参数为 `1`；页面包含「已恢复默认权限」。

6. `it('新建自定义角色调用 createRole')`
   - 前置：mock `createRole` 返回新角色。
   - 触发：点击「新建自定义角色」按钮；在弹窗中填写编码、名称；点击「创建」按钮；`await flushPromises()`。
   - 断言：`createRole` 被调用，参数包含 `{ code: 'custom_ops', name: '运营专员', description: '', data_scope: 'self', permissions: [] }`；弹窗关闭；页面包含「角色已创建」。

---

## 8 明确不准动的地方

- `apps/web/src/api/roles.ts`：不修改任何函数签名、类型定义、请求参数、返回字段。
- `apps/web/src/api/client.ts`：不修改。
- `apps/web/src/utils/confirm.ts`：不修改。
- `apps/web/src/composables/usePermission.ts`：不修改。
- `apps/web/src/stores/session.ts`：不修改。
- `apps/web/src/router/**`：不修改。
- `apps/web/src/layout/**`：不修改。
- `components/base/**`、`components/form/**`：文件本身不删、不改。
- 其他设置页（UsersView.vue 等）：不修改。
- 后端接口、请求参数、返回字段：一律不变。
- 页面里不得直接 `fetch`，所有 HTTP 只走 `apps/web/src/api/*.ts`。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. `RolesView.vue` 中不再 import `components/base/**` 或 `components/form/**` 的任何组件。
2. `RolesView.vue` 中使用 `<el-table>` 渲染角色表格和权限矩阵，使用 `<el-checkbox>` 渲染权限勾选，使用 `<el-dialog>` + `<el-form>` 渲染新建角色弹窗。
3. `RolesView.vue` 中「新建自定义角色」是唯一 `type="primary"` 的主按钮；「编辑权限」为普通按钮；「恢复默认」「删除」在 `<el-dropdown>` 的「更多」菜单中，删除为红色（`type="danger"` 或 danger 文字）。
4. `RolesView.vue` 中删除操作调用 `confirmDanger`，不调用 `window.confirm`。
5. `RolesView.vue` 中成功提示使用 `ElMessage.success`，不再使用 `BaseToast`。
6. `RolesView.vue` 中权限勾选联动逻辑（`toggle` 函数）保留，`menuKey`/`actionKey`/`permissionCodes` 逻辑不变。
7. `RolesView.vue` 中四态判断顺序为：无权限 → 加载中 → 错误 → 空 → 有数据。
8. `RolesView.spec.ts` 中保留全部现有用例名（3 个 describe、4 个 it），新增至少 3 个用例（删除、恢复默认、新建角色）。
9. `RolesView.spec.ts` 中 mount 时 `global.plugins` 包含 `ElementPlus`，使用 `attachTo: document.body`，不 stub Teleport。
10. `RolesView.spec.ts` 中 mock `@/utils/confirm` 的 `confirmDanger`。
11. 运行 `pnpm --filter web test -- RolesView.spec.ts` 全部通过，无 skip/only/todo。
12. 页面中所有状态、类别显示中文，不显示英文枚举码。
13. 颜色只使用 CSS 变量（`var(--xxx)`），不写硬编码色值。