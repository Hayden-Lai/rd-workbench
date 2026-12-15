<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormInput from '../../components/form/FormInput.vue';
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
const toastVisible = ref(false);
const toastMessage = ref('');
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

function notify(message: string): void {
  toastMessage.value = message;
  toastVisible.value = true;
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
</script>

<template>
  <section class="roles-view">
    <header class="roles-head">
      <div>
        <h1>角色与权限</h1>
        <p class="roles-subtitle">角色权限矩阵与自定义角色</p>
      </div>
      <BaseButton
        v-if="canManage"
        type="button"
        variant="primary"
        size="sm"
        @click="createVisible = true"
      >
        新建自定义角色
      </BaseButton>
    </header>

    <BaseError v-if="!canManage" description="无权限管理角色（403）" />

    <BaseLoading v-else-if="loading" size="lg" text="角色加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="roles.length === 0" description="暂无角色" />

    <template v-else>
      <div class="roles-table-wrap">
        <table class="roles-table">
          <thead>
            <tr>
              <th>角色编码</th>
              <th>名称</th>
              <th>描述</th>
              <th>默认</th>
              <th>不可变</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="role in roles" :key="role.id">
              <td class="role-code">{{ role.code }}</td>
              <td>{{ role.name }}</td>
              <td>{{ role.description ?? '—' }}</td>
              <td>{{ role.isDefault ? '是' : '否' }}</td>
              <td>{{ role.isImmutable ? '是' : '否' }}</td>
              <td>
                <BaseTag :color="role.isActive ? 'success' : 'default'" size="sm">
                  {{ role.isActive ? '启用' : '停用' }}
                </BaseTag>
              </td>
              <td class="row-actions">
                <BaseButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  :disabled="role.isImmutable"
                  @click="selectRole(role)"
                >
                  编辑权限
                </BaseButton>
                <BaseButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  :disabled="role.isImmutable || !role.isDefault"
                  @click="restoreDefault(role)"
                >
                  恢复默认
                </BaseButton>
                <BaseButton
                  type="button"
                  variant="danger"
                  size="sm"
                  :disabled="role.isImmutable || role.isDefault"
                  @click="remove(role)"
                >
                  删除
                </BaseButton>
                <span v-if="role.isImmutable" class="immutable-hint">
                  BOSS 角色不可修改
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="selectedRole" class="roles-matrix">
        <div class="matrix-head">
          <h2>{{ selectedRole.name }} 的权限矩阵</h2>
          <span v-if="readOnly" class="immutable-hint">
            {{ selectedRole.isImmutable ? 'BOSS 角色不可修改' : '无权限修改' }}
          </span>
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :disabled="readOnly || saving"
            :loading="saving"
            @click="save"
          >
            保存
          </BaseButton>
        </div>

        <table class="matrix-table">
          <thead>
            <tr>
              <th>授权</th>
              <th>权限码</th>
              <th>中文名</th>
              <th>菜单 key</th>
              <th>动作 key</th>
              <th>敏感</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="code in permissionCodes" :key="code">
              <td>
                <input
                  type="checkbox"
                  :value="code"
                  :checked="checked.has(code)"
                  :disabled="readOnly"
                  :aria-label="code"
                  @change="toggle(code, $event)"
                />
              </td>
              <td class="perm-code">{{ code }}</td>
              <td>{{ permissionName(code) }}</td>
              <td class="perm-meta">{{ menuKey(code) }}</td>
              <td class="perm-meta">{{ actionKey(code) || '—' }}</td>
              <td>
                <BaseTag
                  v-if="SENSITIVE.has(code)"
                  color="warning"
                  size="sm"
                >
                  敏感
                </BaseTag>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <BaseModal v-model:visible="createVisible" title="新建自定义角色" :footer="false">
      <form class="role-form" @submit.prevent="submitCreate">
        <FormInput v-model="newRole.code" label="角色编码" required />
        <FormInput v-model="newRole.name" label="角色名称" required />
        <FormInput v-model="newRole.description" label="描述" />
        <div class="role-form-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="createVisible = false">
            取消
          </BaseButton>
          <BaseButton
            type="submit"
            variant="primary"
            size="sm"
            :disabled="!newRole.code.trim() || !newRole.name.trim() || creating"
            :loading="creating"
          >
            创建
          </BaseButton>
        </div>
      </form>
    </BaseModal>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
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
  font-size: 20px;
  font-weight: 600;
}

.roles-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.roles-table-wrap,
.matrix-table {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.roles-table,
.matrix-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.roles-table th,
.matrix-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.roles-table td,
.matrix-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.roles-table tr:last-child td,
.matrix-table tr:last-child td {
  border-bottom: 0;
}

.role-code,
.perm-code,
.perm-meta {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.immutable-hint {
  font-size: 10px;
  color: var(--state-warning);
}

.roles-matrix {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.matrix-head {
  display: flex;
  align-items: center;
  gap: 9px;
}

.matrix-head h2 {
  flex: 1;
  font-size: 13px;
  font-weight: 600;
}

.role-form {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.role-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>
