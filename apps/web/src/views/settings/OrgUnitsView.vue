<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import FormInput from '../../components/form/FormInput.vue';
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
  const members = membersByOrg.value.get(unitId) ?? [];
  return members.map((member) => member.displayName).join('、');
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
  error.value = '';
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
    await load();
  } catch (cause) {
    error.value = messageOf(cause, '保存组织单元失败，请稍后重试');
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
  error.value = '';
  try {
    await assignUserToOrgUnit(
      assignTarget.value.id,
      Number(selectedUserId.value),
    );
    showAssign.value = false;
    await loadActiveUsers();
  } catch (cause) {
    error.value = messageOf(cause, '分配成员失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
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
        <BaseButton
          v-if="canManage"
          type="button"
          variant="primary"
          size="sm"
          @click="openCreateTeam"
        >
          新建团队
        </BaseButton>
        <BaseButton
          v-if="canManage"
          type="button"
          variant="secondary"
          size="sm"
          @click="openCreateGroup"
        >
          新建小组
        </BaseButton>
      </div>
    </header>

    <p v-if="error" class="org-error" role="alert">{{ error }}</p>
    <p v-if="activeUsersError" class="org-error" role="alert">
      {{ activeUsersError }}
    </p>

    <BaseLoading v-if="loading" size="lg" text="组织单元加载中..." />
    <BaseEmpty v-else-if="rows.length === 0" description="暂无组织单元" />

    <div v-else class="org-table-wrap">
      <table class="org-table">
        <thead>
          <tr>
            <th>组织单元</th>
            <th>类型</th>
            <th>成员</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.id"
            :class="row.depth > 0 ? 'org-row--child' : 'org-row--root'"
          >
            <td :style="{ paddingLeft: `${8 + row.depth * 18}px` }">
              {{ row.name }}
            </td>
            <td>
              <span
                class="type-pill"
                :class="
                  row.type === 'team' ? 'type-pill--team' : 'type-pill--group'
                "
              >
                {{ row.type === 'team' ? '团队' : '小组' }}
              </span>
            </td>
            <td>
              <span v-if="memberCount(row.id) > 0">
                {{ memberCount(row.id) }} 人：{{ memberNames(row.id) }}
              </span>
              <span v-else>暂无成员</span>
            </td>
            <td v-if="canManage" class="row-actions">
              <BaseButton
                type="button"
                variant="secondary"
                size="sm"
                @click="openAssign(row)"
              >
                分配成员
              </BaseButton>
              <BaseButton
                type="button"
                variant="secondary"
                size="sm"
                @click="openRename(row)"
              >
                改名
              </BaseButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <BaseModal
      :visible="showOrgForm"
      :title="formTitle"
      :footer="false"
      @update:visible="showOrgForm = $event"
    >
      <form class="org-form" @submit.prevent="submitForm">
        <FormInput v-model="form.name" label="名称" required />

        <label
          v-if="formMode === 'create' && form.type === 'group'"
          class="org-field"
        >
          <span>所属团队</span>
          <select v-model="form.parentId">
            <option value="" disabled>请选择团队</option>
            <option
              v-for="team in teamOptions"
              :key="team.id"
              :value="String(team.id)"
            >
              {{ team.name }}
            </option>
          </select>
        </label>

        <div class="org-form-actions">
          <button
            type="button"
            class="org-btn org-btn--secondary"
            @click="showOrgForm = false"
          >
            取消
          </button>
          <button
            type="button"
            class="org-btn org-btn--primary"
            :disabled="!formValid || submitting"
            @click="submitForm"
          >
            <span v-if="submitting">保存中...</span>
            <span v-else>保存</span>
          </button>
        </div>
      </form>
    </BaseModal>

    <BaseModal
      :visible="showAssign"
      title="分配成员"
      :footer="false"
      @update:visible="showAssign = $event"
    >
      <form class="assign-form" @submit.prevent="submitAssign">
        <p class="assign-hint">
          将启用用户归入「{{ assignTarget?.name ?? '' }}」。
        </p>

        <label class="org-field">
          <span>选择用户</span>
          <select v-model="selectedUserId" :disabled="activeUsers.length === 0">
            <option value="" disabled>请选择用户</option>
            <option
              v-for="user in activeUsers"
              :key="user.id"
              :value="String(user.id)"
            >
              {{ user.displayName }}（{{ user.username }}）
              <template v-if="user.orgUnitName">
                ，当前：{{ user.orgUnitName }}
              </template>
            </option>
          </select>
        </label>

        <p v-if="activeUsers.length === 0" class="field-hint">
          暂无可分配的启用用户
        </p>

        <div class="org-form-actions">
          <button
            type="button"
            class="org-btn org-btn--secondary"
            @click="showAssign = false"
          >
            取消
          </button>
          <button
            type="button"
            class="org-btn org-btn--primary"
            :disabled="!assignValid || submitting"
            @click="submitAssign"
          >
            <span v-if="submitting">分配中...</span>
            <span v-else>确定分配</span>
          </button>
        </div>
      </form>
    </BaseModal>
  </section>
</template>

<style scoped>
.org-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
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
  gap: 6px;
}

.org-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.org-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.org-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.org-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.org-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.org-table tr:last-child td {
  border-bottom: 0;
}

.org-row--child td:first-child {
  color: var(--fg-2);
}

.type-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  line-height: 1.4;
}

.type-pill--team {
  background: var(--accent-soft);
  color: var(--accent);
}

.type-pill--group {
  background: var(--surface-2);
  color: var(--muted);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.org-form,
.assign-form {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 320px;
}

.org-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.org-field select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.org-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 4px;
}

.assign-hint {
  font-size: 11px;
  color: var(--muted);
}

.field-hint {
  font-size: 10px;
  color: var(--muted);
}

.org-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: var(--r-md);
  font-size: 11px;
  line-height: 1.4;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s, opacity 0.2s;
}

.org-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.org-btn--primary {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
}

.org-btn--primary:hover:not(:disabled) {
  background: var(--accent-strong, var(--accent));
}

.org-btn--secondary {
  background: var(--surface);
  color: var(--fg-2);
  border-color: var(--border);
}

.org-btn--secondary:hover:not(:disabled) {
  background: var(--surface-2);
}
</style>
