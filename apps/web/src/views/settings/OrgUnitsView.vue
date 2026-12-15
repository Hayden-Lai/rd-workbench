<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  assignUserToOrgUnit,
  createOrgUnit,
  listOrgUnits,
  updateOrgUnit,
  type CreateOrgUnitInput,
  type OrgUnit,
} from '../../api/org-units';
import { listUsers, type User } from '../../api/users';
import { usePermission } from '../../composables/usePermission';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('user.manage'));

const orgUnits = ref<OrgUnit[]>([]);
const activeUsers = ref<User[]>([]);
const loading = ref(true);
const error = ref('');
const activeUsersError = ref('');
const submitting = ref(false);

const showOrgForm = ref(false);
const formMode = ref<'create' | 'edit'>('create');
const editingUnit = ref<OrgUnit | null>(null);
const form = reactive({
  name: '',
  type: 'team' as 'team' | 'group',
  parentId: '',
});

const showAssign = ref(false);
const assignTarget = ref<OrgUnit | null>(null);
const selectedUserId = ref('');

interface OrgUnitRow extends OrgUnit {
  depth: number;
}

type DropdownCommand = string;

function isOrgUnitRow(value: unknown): value is OrgUnitRow {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'number' &&
    typeof row.depth === 'number' &&
    typeof row.name === 'string' &&
    (row.type === 'team' || row.type === 'group')
  );
}

function messageOf(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) {
    return cause.message || fallback;
  }
  if (cause instanceof Error) {
    return cause.message;
  }
  return fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listOrgUnits();
    orgUnits.value = response.items;
  } catch (cause) {
    error.value = messageOf(cause, '加载组织单元失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

async function loadActiveUsers(): Promise<void> {
  activeUsersError.value = '';
  try {
    const first = await listUsers({ page: 1, pageSize: 100, status: 'active' });
    const all = [...first.items];
    const totalPages = Math.ceil(first.total / first.pageSize);
    for (let page = 2; page <= totalPages; page += 1) {
      const response = await listUsers({ page, pageSize: 100, status: 'active' });
      all.push(...response.items);
    }
    activeUsers.value = all;
  } catch (cause) {
    activeUsersError.value = messageOf(cause, '加载用户失败，请稍后重试');
  }
}

const teamOptions = computed(() =>
  orgUnits.value
    .filter((unit) => unit.type === 'team')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
);

const rows = computed<OrgUnitRow[]>(() => {
  const teams = orgUnits.value
    .filter((unit) => unit.type === 'team')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

  const groupsByParent = new Map<number, OrgUnit[]>();
  const orphanGroups: OrgUnit[] = [];

  for (const unit of orgUnits.value) {
    if (unit.type !== 'group') continue;
    if (unit.parentId == null) {
      orphanGroups.push(unit);
      continue;
    }
    const siblings = groupsByParent.get(unit.parentId) ?? [];
    siblings.push(unit);
    groupsByParent.set(unit.parentId, siblings);
  }

  const result: OrgUnitRow[] = [];

  for (const team of teams) {
    result.push({ ...team, depth: 0 });
    const children = (groupsByParent.get(team.id) ?? []).sort((a, b) =>
      a.name.localeCompare(b.name, 'zh-CN'),
    );
    for (const child of children) {
      result.push({ ...child, depth: 1 });
    }
  }

  orphanGroups.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  for (const group of orphanGroups) {
    result.push({ ...group, depth: 0 });
  }

  return result;
});

const membersByOrg = computed(() => {
  const map = new Map<number, User[]>();
  for (const user of activeUsers.value) {
    if (user.orgUnitId == null) continue;
    const existing = map.get(user.orgUnitId) ?? [];
    existing.push(user);
    map.set(user.orgUnitId, existing);
  }
  return map;
});

function memberCount(unitId: number): number {
  return membersByOrg.value.get(unitId)?.length ?? 0;
}

function memberNames(unitId: number): string {
  return (membersByOrg.value.get(unitId) ?? [])
    .map((member) => member.displayName)
    .join('、');
}

function userLabel(user: User): string {
  return `${user.displayName}（${user.username}）${
    user.orgUnitName ? `，当前：${user.orgUnitName}` : ''
  }`;
}

function openCreateTeam(): void {
  formMode.value = 'create';
  editingUnit.value = null;
  form.name = '';
  form.type = 'team';
  form.parentId = '';
  showOrgForm.value = true;
}

function openCreateGroup(): void {
  formMode.value = 'create';
  editingUnit.value = null;
  form.name = '';
  form.type = 'group';
  form.parentId = '';
  showOrgForm.value = true;
}

function openRename(unit: OrgUnit): void {
  formMode.value = 'edit';
  editingUnit.value = unit;
  form.name = unit.name;
  form.type = unit.type;
  form.parentId = unit.parentId ? String(unit.parentId) : '';
  showOrgForm.value = true;
}

const formValid = computed(() => {
  if (!form.name.trim()) return false;
  if (formMode.value === 'create' && form.type === 'group' && !form.parentId) {
    return false;
  }
  return true;
});

const formTitle = computed(() => {
  if (formMode.value === 'create') {
    return form.type === 'team' ? '新建团队' : '新建小组';
  }
  return '修改组织单元';
});

async function submitForm(): Promise<void> {
  if (!formValid.value || submitting.value) return;
  submitting.value = true;
  try {
    if (formMode.value === 'create') {
      const payload: CreateOrgUnitInput = {
        type: form.type,
        name: form.name.trim(),
      };
      if (form.type === 'group') {
        payload.parent_id = Number(form.parentId);
      }
      await createOrgUnit(payload);
    } else if (editingUnit.value) {
      await updateOrgUnit(editingUnit.value.id, { name: form.name.trim() });
    }
    showOrgForm.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存组织单元失败，请稍后重试'));
  } finally {
    submitting.value = false;
  }
}

function openAssign(unit: OrgUnit): void {
  assignTarget.value = unit;
  const firstUser = activeUsers.value[0];
  selectedUserId.value = firstUser ? String(firstUser.id) : '';
  showAssign.value = true;
}

const assignValid = computed(
  () => Boolean(assignTarget.value && selectedUserId.value),
);

async function submitAssign(): Promise<void> {
  if (!assignValid.value || !assignTarget.value || submitting.value) return;
  submitting.value = true;
  try {
    await assignUserToOrgUnit(
      assignTarget.value.id,
      Number(selectedUserId.value),
    );
    showAssign.value = false;
    ElMessage.success('分配成功');
    await loadActiveUsers();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '分配成员失败，请稍后重试'));
  } finally {
    submitting.value = false;
  }
}

function handleHeaderCommand(command: DropdownCommand): void {
  if (command === 'create-group') {
    openCreateGroup();
  }
}

function handleRowCommand(command: DropdownCommand, row: unknown): void {
  if (!isOrgUnitRow(row)) return;
  if (command === 'assign') {
    openAssign(row);
  } else if (command === 'rename') {
    openRename(row);
  }
}

function rowClassName({ row }: { row: unknown }): string {
  if (!isOrgUnitRow(row)) return 'org-row--root';
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}

onMounted(() => {
  void load();
  void loadActiveUsers();
});
</script>

<template>
  <section class="org-view">
    <header class="org-head">
      <div>
        <h1>组织管理</h1>
        <p class="org-subtitle">创建团队/小组并分配成员</p>
      </div>
      <div class="org-head-actions">
        <el-button
          v-if="canManage"
          type="primary"
          size="small"
          @click="openCreateTeam"
        >
          新建团队
        </el-button>
        <el-dropdown
          v-if="canManage"
          trigger="click"
          @command="handleHeaderCommand"
        >
          <el-button size="small">更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="create-group">
                新建小组
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <el-alert
      v-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-alert
      v-if="activeUsersError"
      type="warning"
      :title="activeUsersError"
      :closable="false"
      show-icon
    />

    <el-skeleton v-if="loading" :rows="5" animated />
    <el-empty
      v-else-if="rows.length === 0 && !error"
      description="暂无组织单元"
    />
    <el-table
      v-else-if="!error"
      :data="rows"
      row-key="id"
      :row-class-name="rowClassName"
      class="org-table"
    >
      <el-table-column label="组织单元" min-width="200">
        <template #default="{ row }">
          <span
            :class="row.depth > 0 ? 'org-child-name' : 'org-root-name'"
            :style="{ paddingLeft: `${row.depth * 18}px` }"
          >
            {{ row.name }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="80">
        <template #default="{ row }">
          <el-tag
            size="small"
            effect="plain"
            :type="row.type === 'team' ? 'primary' : 'info'"
          >
            {{ row.type === 'team' ? '团队' : '小组' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="成员" min-width="260">
        <template #default="{ row }">
          <span v-if="memberCount(row.id) > 0">
            {{ memberCount(row.id) }} 人：{{ memberNames(row.id) }}
          </span>
          <span v-else class="org-muted">暂无成员</span>
        </template>
      </el-table-column>
      <el-table-column v-if="canManage" label="操作" width="130">
        <template #default="{ row }">
          <el-dropdown
            trigger="click"
            @command="handleRowCommand($event, row)"
          >
            <el-button text size="small" type="primary">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="assign">分配成员</el-dropdown-item>
                <el-dropdown-item command="rename">改名</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="showOrgForm"
      :title="formTitle"
      width="420px"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="名称" required>
          <el-input
            v-model="form.name"
            class="org-name-input"
            placeholder="请输入名称"
          />
        </el-form-item>
        <el-form-item
          v-if="formMode === 'create' && form.type === 'group'"
          label="所属团队"
          required
        >
          <el-select
            v-model="form.parentId"
            class="org-parent-select"
            placeholder="请选择团队"
          >
            <el-option
              v-for="team in teamOptions"
              :key="team.id"
              :label="team.name"
              :value="String(team.id)"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showOrgForm = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!formValid || submitting"
          :loading="submitting"
          @click="submitForm"
        >
          保存
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="showAssign"
      title="分配成员"
      width="480px"
      destroy-on-close
    >
      <p class="assign-hint">
        将启用用户归入「{{ assignTarget?.name ?? '' }}」。
      </p>
      <el-form label-position="top">
        <el-form-item label="选择用户">
          <el-select
            v-model="selectedUserId"
            class="org-user-select"
            placeholder="请选择用户"
            :disabled="activeUsers.length === 0"
          >
            <el-option
              v-for="user in activeUsers"
              :key="user.id"
              :label="userLabel(user)"
              :value="String(user.id)"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <p v-if="activeUsers.length === 0" class="field-hint">
        暂无可分配的启用用户
      </p>
      <template #footer>
        <el-button @click="showAssign = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!assignValid || submitting"
          :loading="submitting"
          @click="submitAssign"
        >
          确定分配
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.org-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  --el-color-primary: var(--accent);
}

.org-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.org-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.org-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.org-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.org-table {
  width: 100%;
}

.org-child-name {
  color: var(--muted);
}

.org-root-name {
  font-weight: 600;
}

.org-muted {
  color: var(--muted);
}

.org-parent-select,
.org-user-select {
  width: 100%;
}

.assign-hint {
  margin-top: 0;
  font-size: 11px;
  color: var(--muted);
}

.field-hint {
  margin-top: 0;
  font-size: 10px;
  color: var(--muted);
}

.org-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.org-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
</style>
