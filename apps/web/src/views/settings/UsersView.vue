<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ArrowDown } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import { usePermission } from '../../composables/usePermission';
import { confirmDanger } from '../../utils/confirm';
import {
  createUser,
  listUsers,
  resetUserPassword,
  setUserStatus,
  updateUser,
  type User,
} from '../../api/users';
import UserFormModal from '../../components/settings/UserFormModal.vue';
import ResetPasswordModal from '../../components/settings/ResetPasswordModal.vue';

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

const ROLE_CODE_LABELS: Record<string, string> = {
  boss: 'BOSS',
  manager: '经理',
  leader: '组长',
  group_leader: '组长',
  engineer: '工程师',
  sales_ops: '销售',
};

function roleLabel(code: string | null): string {
  if (!code) return '—';
  return ROLE_CODE_LABELS[code] ?? code;
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载用户失败，请稍后重试';
}

function rowUser(value: unknown): User {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('id' in value) ||
    typeof (value as { id: unknown }).id !== 'number'
  ) {
    throw new Error('无效用户数据');
  }
  return value as User;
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
      ElMessage.success('用户更新成功');
    } else {
      await createUser({
        username: payload.username,
        display_name: payload.display_name,
        password: payload.password ?? '',
        primary_role_id: payload.primary_role_id,
        ...(payload.email ? { email: payload.email } : {}),
        ...(payload.phone ? { phone: payload.phone } : {}),
        ...(payload.kpi_role_id ? { kpi_role_id: payload.kpi_role_id } : {}),
        ...(payload.org_unit_id ? { org_unit_id: payload.org_unit_id } : {}),
        ...(payload.wecom_userid ? { wecom_userid: payload.wecom_userid } : {}),
      });
      ElMessage.success('用户创建成功');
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

function isLastBoss(user: User): boolean {
  return (
    user.status === 'active' &&
    user.primaryRoleCode === 'boss' &&
    activeBossCount.value <= 1
  );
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
    ElMessage.success(next === 'disabled' ? '用户已停用' : '用户已启用');
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

async function resetPassword(user: User): Promise<void> {
  if (submitting.value) return;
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

function handleCommand(command: unknown, user: User): void {
  if (command === 'reset') {
    void resetPassword(user);
    return;
  }
  if (command === 'toggle') {
    void toggleStatus(user);
  }
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

onMounted(load);
</script>

<template>
  <section class="users-view">
    <header class="users-head">
      <div>
        <h1>用户管理</h1>
        <p class="users-subtitle">账号、角色与状态管理</p>
      </div>
      <el-button v-if="canManage" type="primary" @click="openCreate">
        新建用户
      </el-button>
    </header>

    <div class="users-filters">
      <el-input
        v-model="keyword"
        clearable
        placeholder="搜索用户名或姓名"
        @keyup.enter="load"
        @clear="load"
      />
    </div>

    <el-skeleton v-if="loading" :rows="6" animated />

    <template v-else-if="error">
      <el-alert type="error" :closable="false" show-icon>
        <span>{{ error }}</span>
        <div class="error-actions">
          <el-button size="small" @click="load">重试</el-button>
        </div>
      </el-alert>
    </template>

    <el-empty v-else-if="items.length === 0" description="暂无用户" />

    <template v-else>
      <div class="users-table-wrap">
        <el-table :data="items" row-key="id" size="small">
          <el-table-column prop="username" label="用户名" min-width="120" />
          <el-table-column prop="displayName" label="姓名" min-width="100" />
          <el-table-column label="邮箱" min-width="160">
            <template #default="scope">
              {{ rowUser(scope.row).email ?? '—' }}
            </template>
          </el-table-column>
          <el-table-column label="主角色" min-width="100">
            <template #default="scope">
              {{ roleLabel(rowUser(scope.row).primaryRoleCode) }}
            </template>
          </el-table-column>
          <el-table-column label="KPI 角色" min-width="100">
            <template #default="scope">
              {{ roleLabel(rowUser(scope.row).kpiRoleCode) }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="scope">
              <el-tag
                :type="rowUser(scope.row).status === 'active' ? 'success' : 'info'"
                size="small"
              >
                {{ rowUser(scope.row).status === 'active' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right">
            <template #default="scope">
              <template v-if="canManage">
                <el-button
                  link
                  type="primary"
                  size="small"
                  @click="openEdit(rowUser(scope.row))"
                >
                  编辑
                </el-button>
                <el-dropdown
                  trigger="click"
                  @command="handleCommand($event, rowUser(scope.row))"
                >
                  <el-button link type="primary" size="small">
                    更多
                    <el-icon class="el-icon--right">
                      <ArrowDown />
                    </el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="reset">重置密码</el-dropdown-item>
                      <el-dropdown-item
                        command="toggle"
                        :disabled="!canDisable(rowUser(scope.row))"
                        :class="{ 'danger-item': rowUser(scope.row).status === 'active' }"
                      >
                        {{ rowUser(scope.row).status === 'active' ? '停用' : '启用' }}
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
                <span v-if="isLastBoss(rowUser(scope.row))" class="boss-hint">
                  不能停用最后一个 BOSS
                </span>
              </template>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="prev, pager, next, total"
        @current-change="handlePageChange"
      />
    </template>

    <UserFormModal
      v-model:visible="formVisible"
      :user="editingUser"
      :submitting="submitting"
      @submit="submitForm"
      @cancel="formVisible = false"
    />

    <ResetPasswordModal
      :visible="resetVisible"
      :password="temporaryPassword"
      @close="closeReset"
    />
  </section>
</template>

<style scoped>
.users-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.users-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.users-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.users-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.users-filters {
  max-width: 320px;
}

.error-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}

.users-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.danger-item {
  color: var(--state-danger);
}

.boss-hint {
  font-size: 10px;
  color: var(--state-warning);
}
</style>
