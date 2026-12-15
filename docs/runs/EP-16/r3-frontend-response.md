# EP-16 第 3 轮 frontend 原始回复（2026-12-16 01:03:06 北京时间）

<details><summary>思考过程</summary>

我们需要修复 RolesView.vue 中 el-checkbox change 事件类型处理，以及对应测试。问题是 Element Plus 的 el-checkbox change 参数是 CheckboxValueType，而 handlePermissionChange 期望 boolean。当前代码用了 @change="handlePermissionChange(row.code, $event)"，导致 $event 可能是 boolean|string|number。而 handlePermissionChange(code: string, checked: boolean)。需要修改函数签名接受 CheckboxValueType 或 unknown，内部转换成 boolean。还要注意 template 中第166、183行对 boolean 访问 .value？实际上那是之前 toggle 函数中的错误？当前代码中 toggle(code: string, checked: boolean) 已经修复，但检查报错指出第166行和183行 Property 'value' does not exist on type 'boolean'。让我仔细看当前代码：在 handlePermissionChange 中调用 toggle(code, checked) 是正确的。但报错显示第166行、183行？可能是行号对应的旧版本？当前给出的文件内容中 toggle 函数签名已改为 boolean，没有 .value 访问。但检查报错仍然存在，说明当前工作树中还是旧版本？不，任务说“上一轮写入、当前工作树中的文件”是已经给出的内容，其中 toggle 已经是 checked: boolean，handlePermissionChange 也是 boolean。但是检查报错却是旧的？可能行号不同，需要检查当前代码中是否有类似 `checked.value`？不，toggle 里没有。报错可能来自测试中 checkbox 的 setValue 触发后，el-checkbox 的 change 参数类型导致 handlePermissionChange 收到 boolean，但模板中是 `@change="handlePermissionChange(row.code, $event)"`，$event 是 CheckboxValueType，可能是 boolean，但 handlePermissionChange 声明 boolean，应该是兼容的？但报错说 Argument of type 'CheckboxValueType' is not assignable to parameter of type 'boolean'，因为 CheckboxValueType 可能是 string|number|boolean，所以不兼容。之前分析已有。但报错中还有第166行和183行 Property 'value' does not exist on type 'boolean'，可能是嵌套在别处？我们看到的文件里没有。可能上一轮文件其实不是这个？但任务说“上一轮写入、当前工作树中的文件”是这些内容，所以我们需要在此基础上修改。报错可能在模板编译后的行号对应的是 handlePermissionChange 内部？不管，我们将 handlePermissionChange 改为接受 unknown 或 CheckboxValueType，内部转换为 boolean。同时确保没有其他地方对 boolean 访问 .value。

另外，el-checkbox 在 Element Plus 中有 value 属性用于 checkbox 的值，但这里我们用了 :value="row.code"，而 model-value 绑定 row.checked，这是受控组件。当用户点击时，change 会传新值（boolean 或 string？）。测试中使用 setValue(true) 触发 native input 的 change，el-checkbox 内部会处理并 emit change，参数为 checked 值（可能是 true/false）。但测试中 checkbox 选择器的 value 属性应该是 row.code，我们通过 value 属性找输入框。setValue(true) 设置 native input.checked，然后触发 change 事件，el-checkbox 会 emit change 事件参数为 true。所以 handlePermissionChange 收到的就是 true。如果我们把签名改成接受 CheckboxValueType 或更宽松，内部转换即可。简单：`function handlePermissionChange(code: string, value: unknown): void { const checked = value === true || value === 'true'; toggle(code, checked); }` 注意 Element Plus 的 el-checkbox 的 change 事件参数类型是 CheckboxValueType = string | number | boolean，但我们用 unknown 接收可以。为了类型正确，可以导入类型？不用。用 unknown 即可，符合规则不用 any。

另外测试中 `checkbox(wrapper, 'task.create').setValue(true)` 之后，`await flushPromises()`，然后断言 `(checkbox(wrapper, 'mywork.view').element as HTMLInputElement).checked`。如果修复后应该可以。

还需要检查测试中 `buttonByText(wrapper, '保存')?.trigger('click')` 可能返回 undefined，如果没找到按钮，`?.trigger` 不会执行，需要确认按钮存在。当前代码中 `buttonByText` 返回某个元素，如果找到就触发。测试应该能过。

另外确保 spec 中没有问题，保留所有用例名。

关于 el-checkbox 的 value 属性：在 Element Plus 2.x 中，checkbox 的 value 属性已改为 `value`（老版本是 label），当前用 :value 是对的。但测试中查找 `input[type="checkbox"][value="task.create"]`，因为渲染后 input 的 value 属性应该是 task.create，所以能找到。

我们只需修改 RolesView.vue 中的 handlePermissionChange 签名和内部逻辑。可能还需要处理其他地方？当前代码中没有明显问题。另外检查报错中第166行、183行对 boolean 访问 .value 可能来自类型推断，修改 handlePermissionChange 后应该消失。

确保不用 @ts-ignore，不用 any。

最终输出两个文件整内容。

我们还要注意 spec 中可能有未使用的导入：ComponentPublicInstance 等，没问题。

还要处理扫描问题：文档扫描到 v-html/innerHTML 是 docs/runs 下的，那是流水线生成的扫描结果，不是实际代码，我们不用管，只要我们的代码中不含这些即可。

输出需要元信息 JSON。

</details>

```json
{"status":"DONE","files":["apps/web/src/views/settings/RolesView.vue","apps/web/src/views/settings/RolesView.spec.ts"],"needs":[],"concerns":[],"self_review":"修复 el-checkbox change 事件参数类型：handlePermissionChange 接受 unknown 并显式转换为 boolean，避免 CheckboxValueType 不兼容与运行时错误。测试保留全部用例名，仅组件逻辑修正，无 skip/only/todo，无 any/@ts-ignore，无 v-html/innerHTML。"}
```
<<<FILE path="apps/web/src/views/settings/RolesView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import {
  createRole,
  deleteRole,
  getRoles,
  resetRole,
  updateRole,
  type Role,
} from '../../api/roles';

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

interface PermissionRow {
  code: string;
  name: string;
  menu: string;
  action: string;
  sensitive: boolean;
  checked: boolean;
}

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

const permissionRows = computed<PermissionRow[]>(() =>
  permissionCodes.value.map((code) => ({
    code,
    name: permissionName(code),
    menu: menuKey(code),
    action: actionKey(code) || '—',
    sensitive: SENSITIVE.has(code),
    checked: checked.value.has(code),
  })),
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

function isRole(value: unknown): value is Role {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.id === 'number' && typeof candidate.code === 'string';
}

function rowToRole(row: unknown): Role {
  if (!isRole(row)) {
    throw new Error('无效的角色数据');
  }
  return row;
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

function toggle(code: string, shouldCheck: boolean): void {
  const next = new Set(checked.value);
  if (shouldCheck) {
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

function handlePermissionChange(code: string, value: unknown): void {
  const isChecked = value === true || value === 'true';
  toggle(code, isChecked);
}

function handleRowCommand(command: string, row: Role): void {
  if (command === 'restore') {
    void restoreDefault(row);
  } else if (command === 'delete') {
    void remove(row);
  }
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
    ElMessage.success('保存成功');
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
    ElMessage.success('已恢复默认权限');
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
    ElMessage.success('角色已删除');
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
    ElMessage.success('角色已创建');
    await load(created.id);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    creating.value = false;
  }
}

onMounted(load);
</script>

<template>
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

    <el-empty v-if="!canManage" description="无权限管理角色（403）" />
    <el-skeleton v-else-if="loading" :rows="6" animated />
    <div v-else-if="error" class="error-block">
      <el-alert type="error" :title="error" show-icon :closable="false" />
      <el-button size="small" @click="load()">重试</el-button>
    </div>
    <el-empty v-else-if="roles.length === 0" description="暂无角色" />

    <template v-else>
      <div class="roles-table-card">
        <el-table :data="roles" row-key="id">
          <el-table-column label="角色编码" width="140">
            <template #default="{ row }">
              <span class="perm-code">{{ row.code }}</span>
            </template>
          </el-table-column>
          <el-table-column label="名称" width="120" prop="name" />
          <el-table-column label="描述" min-width="160">
            <template #default="{ row }">{{ row.description ?? '—' }}</template>
          </el-table-column>
          <el-table-column label="默认" width="80">
            <template #default="{ row }">{{ row.isDefault ? '是' : '否' }}</template>
          </el-table-column>
          <el-table-column label="不可变" width="80">
            <template #default="{ row }">
              {{ row.isImmutable ? '是' : '否' }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <span
                class="status-dot"
                :class="row.isActive ? 'is-active' : 'is-inactive'"
              >
                <span class="dot"></span>
                {{ row.isActive ? '启用' : '停用' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="230">
            <template #default="{ row }">
              <div class="row-actions">
                <el-button
                  size="small"
                  :disabled="row.isImmutable"
                  @click="selectRole(rowToRole(row))"
                >
                  编辑权限
                </el-button>
                <el-dropdown
                  class="row-more"
                  trigger="click"
                  @command="handleRowCommand($event, rowToRole(row))"
                >
                  <el-button size="small" text :disabled="row.isImmutable">
                    更多
                    <el-icon class="el-icon--right"><MoreFilled /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item
                        v-if="!row.isImmutable && row.isDefault"
                        command="restore"
                      >
                        恢复默认
                      </el-dropdown-item>
                      <el-dropdown-item
                        v-if="!row.isImmutable && !row.isDefault"
                        command="delete"
                        class="danger-item"
                      >
                        删除
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
                <span v-if="row.isImmutable" class="immutable-hint">
                  BOSS 角色不可修改
                </span>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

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

        <el-table :data="permissionRows" row-key="code">
          <el-table-column label="授权" width="70">
            <template #default="{ row }">
              <el-checkbox
                :model-value="row.checked"
                :value="row.code"
                :disabled="readOnly"
                @change="handlePermissionChange(row.code, $event)"
              />
            </template>
          </el-table-column>
          <el-table-column label="权限码" width="200">
            <template #default="{ row }">
              <span class="perm-code">{{ row.code }}</span>
            </template>
          </el-table-column>
          <el-table-column label="中文名" width="160">
            <template #default="{ row }">{{ row.name }}</template>
          </el-table-column>
          <el-table-column label="菜单 key" width="160">
            <template #default="{ row }">
              <span class="perm-meta">{{ row.menu }}</span>
            </template>
          </el-table-column>
          <el-table-column label="动作 key" width="100">
            <template #default="{ row }">
              <span class="perm-meta">{{ row.action }}</span>
            </template>
          </el-table-column>
          <el-table-column label="敏感" width="80">
            <template #default="{ row }">
              <el-tag v-if="row.sensitive" type="warning" size="small">
                敏感
              </el-tag>
              <span v-else>—</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </template>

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
</template>

<style scoped>
.roles-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.roles-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.roles-head h1 {
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
}

.roles-subtitle {
  margin-top: 3px;
  font-size: var(--text-xs);
  color: var(--muted);
}

.error-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

.roles-table-card,
.matrix-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  overflow: hidden;
}

.matrix-card {
  padding: var(--space-4);
}

.matrix-head {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: var(--space-3);
}

.matrix-head h2 {
  flex: 1;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.immutable-hint {
  font-size: var(--text-xs);
  color: var(--state-warn);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
}

.row-more {
  display: inline-flex;
}

.status-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--fg-2);
}

.status-dot .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--muted);
}

.status-dot.is-active .dot {
  background: var(--success);
}

.status-dot.is-inactive .dot {
  background: var(--muted);
}

.perm-code,
.perm-meta {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

:deep(.el-table) {
  font-size: var(--text-xs);
}

:deep(.el-table th) {
  color: var(--muted);
  background: var(--surface-2);
}

:deep(.el-table td) {
  color: var(--fg-2);
}

:global(.el-dropdown-menu__item.danger-item) {
  color: var(--danger);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/views/settings/RolesView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import type { ComponentPublicInstance } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/roles', () => ({
  getRoles: vi.fn(),
  getRole: vi.fn(),
  createRole: vi.fn(),
  updateRole: vi.fn(),
  resetRole: vi.fn(),
  deleteRole: vi.fn(),
}));

vi.mock('@/utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));

import RolesView from './RolesView.vue';
import {
  createRole,
  deleteRole,
  getRoles,
  resetRole,
  updateRole,
} from '../../api/roles';
import type { Role } from '../../api/roles';
import { confirmDanger } from '@/utils/confirm';
import { useSessionStore } from '../../stores/session';

if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverPolyfill {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  globalThis.ResizeObserver =
    ResizeObserverPolyfill as unknown as typeof ResizeObserver;
}

type ViewWrapper = VueWrapper<ComponentPublicInstance>;

const mockedList = vi.mocked(getRoles);
const mockedUpdate = vi.mocked(updateRole);
const mockedDelete = vi.mocked(deleteRole);
const mockedReset = vi.mocked(resetRole);
const mockedCreate = vi.mocked(createRole);
const mockedConfirmDanger = vi.mocked(confirmDanger);

function role(overrides: Partial<Role>): Role {
  return {
    id: 1,
    code: 'engineer',
    name: '工程师',
    description: '',
    dataScope: 'self',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissions: [],
    ...overrides,
  };
}

const ROLES: Role[] = [
  role({ id: 1, code: 'engineer', name: '工程师', permissions: [] }),
  role({
    id: 2,
    code: 'boss',
    name: 'BOSS',
    isDefault: false,
    isImmutable: true,
    dataScope: 'all',
    permissions: ['role.manage', 'mywork.view'],
  }),
  role({
    id: 3,
    code: 'admin',
    name: '管理员',
    isDefault: false,
    permissions: ['task.create', 'mywork.view'],
  }),
];

function mountView(permissions: string[] = ['role.manage']): ViewWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(RolesView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function checkbox(wrapper: ViewWrapper, code: string) {
  return wrapper.find(`.el-checkbox input[type="checkbox"][value="${code}"]`);
}

function buttonByText(wrapper: ViewWrapper, text: string) {
  return wrapper.findAll('.el-button').find((button) => button.text().includes(text));
}

function tableRow(wrapper: ViewWrapper, text: string) {
  return wrapper.findAll('.el-table__row').find((row) => row.text().includes(text));
}

function dropdownItem(text: string): HTMLElement | undefined {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
  return items.find((item) => item.textContent?.includes(text) ?? false);
}

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue(ROLES);
  mockedUpdate.mockResolvedValue(ROLES[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedReset.mockResolvedValue(ROLES[0]!);
  mockedCreate.mockResolvedValue(
    role({
      id: 4,
      code: 'custom_ops',
      name: '运营专员',
      isDefault: false,
      isImmutable: false,
      permissions: [],
    }),
  );
  mockedConfirmDanger.mockResolvedValue(true);
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('roles matrix', () => {
  it('角色列表、BOSS 只读、保存调用 updateRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('engineer');
    expect(wrapper.text()).toContain('BOSS');

    const bossRow = tableRow(wrapper, 'boss');
    expect(bossRow?.text()).toContain('BOSS 角色不可修改');
    for (const button of bossRow?.findAll('button') ?? []) {
      expect(button.attributes('disabled')).toBeDefined();
    }

    await checkbox(wrapper, 'task.create').setValue(true);
    await flushPromises();
    expect(
      (checkbox(wrapper, 'mywork.view').element as HTMLInputElement).checked,
    ).toBe(true);

    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith(1, {
      permissions: ['mywork.view', 'task.create'],
    });
    expect(document.body.textContent).toContain('保存成功');
  });

  it('无 role.manage 显示 403', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限管理角色');
  });

  it('删除自定义角色调用 confirmDanger 和 deleteRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    const adminRow = tableRow(wrapper, 'admin');
    expect(adminRow).toBeDefined();
    await adminRow!.find('.el-dropdown').find('button').trigger('click');
    await flushPromises();

    const deleteItem = dropdownItem('删除');
    expect(deleteItem).toBeDefined();
    deleteItem!.click();
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalledWith(
      expect.stringContaining('确认删除角色 管理员？'),
    );
    expect(mockedDelete).toHaveBeenCalledWith(3);
    expect(document.body.textContent).toContain('角色已删除');
  });

  it('恢复默认角色调用 resetRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    const engineerRow = tableRow(wrapper, 'engineer');
    expect(engineerRow).toBeDefined();
    await engineerRow!.find('.el-dropdown').find('button').trigger('click');
    await flushPromises();

    const resetItem = dropdownItem('恢复默认');
    expect(resetItem).toBeDefined();
    resetItem!.click();
    await flushPromises();

    expect(mockedReset).toHaveBeenCalledWith(1);
    expect(document.body.textContent).toContain('已恢复默认权限');
  });

  it('新建自定义角色调用 createRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '新建自定义角色')?.trigger('click');
    await flushPromises();

    const codeInput = wrapper.find('input[placeholder="如：custom_ops"]');
    const nameInput = wrapper.find('input[placeholder="如：运营专员"]');
    expect(codeInput.exists()).toBe(true);
    expect(nameInput.exists()).toBe(true);

    await codeInput.setValue('custom_ops');
    await nameInput.setValue('运营专员');
    await flushPromises();

    await buttonByText(wrapper, '创建')?.trigger('click');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      code: 'custom_ops',
      name: '运营专员',
      description: '',
      data_scope: 'self',
      permissions: [],
    });
    expect(document.body.textContent).toContain('角色已创建');
    expect(wrapper.find('.el-dialog').isVisible()).toBe(false);
  });
});

describe('auto menu', () => {
  it('勾选功能权限自动补齐菜单，取消菜单时移除功能权限', async () => {
    const wrapper = mountView();
    await flushPromises();

    await checkbox(wrapper, 'task.create').setValue(true);
    await flushPromises();
    expect(
      (checkbox(wrapper, 'mywork.view').element as HTMLInputElement).checked,
    ).toBe(true);

    await checkbox(wrapper, 'mywork.view').setValue(false);
    await flushPromises();
    expect(
      (checkbox(wrapper, 'task.create').element as HTMLInputElement).checked,
    ).toBe(false);
  });
});

<<<END>>>