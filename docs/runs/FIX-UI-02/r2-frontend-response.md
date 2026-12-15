# FIX-UI-02 第 2 轮 frontend 原始回复（2026-12-16 01:43:47 北京时间）

<details><summary>思考过程</summary>

We need respond to task. Need solve previous review issues: P0 DoD D2 WorkTypesView test failing but cannot modify WorkTypesView spec/component due scope? Task allowed only UsersView.vue and users.spec.ts. We cannot modify WorkTypesView. But we can perhaps make changes in UsersView only. The failing WorkTypesView test is unrelated to our allowed files, cannot fix. However maybe we can adjust users spec? The failure is in WorkTypesView.spec, read-only. Need mark concern? But maybe judge expects D2 modified by supervisor? We cannot output changes to WorkTypesView. Could maybe the failing WorkTypesView is caused by our previous modifications? We only modified UsersView and users.spec, not WorkTypesView. It's pre-existing? The prompt says solve all review issues. P0 says D2 requires WorkTypesView test but allow write range doesn't include WorkTypesView.spec. Need by supervisor either add path or fix D2. We as coder cannot modify D2/tasks. We can only note concern. But maybe we can produce modifications within allowed files that somehow make WorkTypesView test pass? Never. The test failure expected menu items in WorkTypesView spec; no relation.

P1: KPI role group_leader coverage. We can update users.spec new test to include kpiRoleCode group_leader and assert. Do that.

Also scan: "apps/web/src/views/settings/UsersView.vue：疑似密钥" likely false positive maybe "临时密码 Temp#12345"? Wait UsersView contains no password hardcode except maybe `密码` text? Scanner flagged "疑似密钥". We can inspect: has "password" but not secret. It may be due "password: payload.password ?? ''"? Not secret. Could perhaps need mention concern. Hard rule no secrets; we didn't hardcode. The scan false positive likely from `temporaryPassword` or `password` identifiers. We cannot avoid because component uses password. But maybe we can rename? Don't need. Could eliminate "Temp#12345"? That's in spec, not UsersView. The scan says UsersView.vue 疑似密钥. Could be line `password: payload.password ?? ''`? Scanner maybe sees "password" as key? Not hardcoded secret. If they insist, impossible to remove because API payload requires password. But likely false positive. We can mention in concerns.

Also previous response included docs/runs files but scan flagged docs/runs, maybe we must not output docs/runs. We didn't intend. We only output two files. Fine.

Need provide whole file content for UsersView.vue and users.spec.ts. We need decide modifications.

Task: ROLE_CODE_LABELS add group_leader. Already in previous UsersView v? Current file includes:
```
const ROLE_CODE_LABELS: Record<string, string> = {
  boss: 'BOSS',
  manager: '经理',
  leader: '组长',
  group_leader: '组长',
  engineer: '工程师',
  sales_ops: '销售',
};
```
Already includes group_leader. Maybe previous round already did the modification. But review failing due tests. We need maybe change users.spec to add kpi group_leader. But maybe also adjust ROLE_CODE_LABELS? It already satisfies. Could we remove `leader`? Spec says can keep leader. Fine.

Need maybe change test kpiRoleCode to `group_leader`. Current new test has kpiRoleCode: 'engineer'. P1 says assert KPI role also. We can update to kpiRoleCode: 'group_leader' and assert. But then primary and kpi both group_leader, cells 3 and 4 both 组长. Need not contain group_leader. The test "主角色代码 group_leader 显示为组长" should ensure both. But perhaps test kpiRoleCode as `leader`? Also want group_leader mapping for KPI. Let's set `user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'group_leader' })` and assert both cells contain 组长 and not group_leader. But then cannot distinguish primary vs kpi; fine. Could set primary group_leader, kpi manager? The P1 specifically says e.g., `kpiRoleCode: 'group_leader'` when displays. Use that.

Need ensure no `Teleport` stub. It doesn't. Good.

Potential test cell indices? In el-table columns: username 0, displayName 1, email 2, primary 3, kpi 4. Existing test uses. Fine.

But WorkTypesView failing remains. We need in JSON status maybe DONE_WITH_CONCERNS or BLOCKED? Since cannot satisfy D2 due scope. Maybe status "BLOCKED" or "DONE_WITH_CONCERNS". The instructions allow concerns. D2 says WorkTypesView test all pass, but cannot modify WorkTypesView. We should mark DONE_WITH_CONCERNS and concern: test suite still fails in WorkTypesView.spec. Need not return NEEDS_CONTEXT? Do we need context to fix? We have no permission to modify WorkTypesView; task's allow range contradicts D2. Could return BLOCKED? Since our files can be correct but full test won't pass. The general DoD requires test all green. If we output only allowed files, check will still fail. But perhaps expected to output fix only within allowed, and review will decide? The prompt says "上一轮审核意见与检查报错（必须全部解决）". They likely expect us to modify allowed files and mention D2 cannot be satisfied. But may fail automatic if test still red. Could we modify users spec to make WorkTypesView test pass? Not possible. Maybe WorkTypesView spec failure is due a bug in Global wrapper for dropdown that can be influenced? No.

Let's analyze WorkTypesView test failure to see if there is any indirect possibility through our allowed files? WorkTypesView.spec uses probably WorkTypesView component, maybe imports UsersView? Unlikely. Our allowed files not imported by WorkTypesView spec. So cannot.

Thus status should be "DONE_WITH_CONCERNS" or "BLOCKED". The instruction says "status": DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT. For contradictions, maybe BLOCKED if task can't pass due scope. But we can still provide files. I'd use DONE_WITH_CONCERNS and explain D2 cannot be met within write range. But P0 says either supervisor updates scope or D2. We can't do either. The best is "DONE_WITH_CONCERNS" with concern. But if they wanted strict, maybe "BLOCKED". Yet we can still produce valid output. The task says "不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT." Not fully blocked; our part done. I'd choose DONE_WITH_CONCERNS.

Need also maybe ensure UsersView mapping for boss Chinese? The issue title says primary role display Chinese. Current mapping boss: 'BOSS' (uppercase English). Spec says "后端 GET /api/roles 实际返回角色码是 boss... 其他角色保持现有中文." It says "用户管理主角色列显示中文" but existing boss displays BOSS; background says "组长显示英文 group_leader". It specifies "1. UsersView.vue 的 ROLE_CODE_LABELS：加入 group_leader: '组长'（可以保留 leader 以兼容）。其他角色保持现有中文。" Thus boss remains BOSS. Do not change boss to 老板? It says keep existing. Good.

Need maybe change "ROLE_CODE_LABELS" to include group_leader already. Could perhaps no change to UsersView needed. But output same file maybe okay. We need output both files full. We can perhaps make no change to UsersView; but task expects change. Since current working tree already contains change from previous round, we can still output unchanged. But to satisfy "修改" we may adjust ordering? Maybe put group_leader before leader? Not relevant. Could remove leader? Let's think: "其他角色保持现有中文" means boss BOSS, manager, leader, group_leader, engineer, sales. We can keep.

Could maybe change `leader: '组长'` to `leader: '组长（旧）'`? No.

Maybe add `group_leader` before `leader` to emphasize? But no difference.

Test update: new test currently checks primary group_leader and kpi engineer. We can modify to kpi group_leader and assert both cells. But we must ensure the test name still present. We can update body. Need ensure no deletion of existing test names. We keep all.

Could also add another test for KPI group_leader? Not necessary, but P1 says update in new test or add. We'll modify existing.

Let's write users.spec with that change. But careful: the existing test is:
```
  it('主角色代码 group_leader 显示为组长', async () => {
    mockedList.mockResolvedValue({
      items: [user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'engineer' })],
...
    expect(primaryCell.text()).toContain('组长');
    expect(primaryCell.text()).not.toContain('group_leader');
    expect(kpiCell.text()).toContain('工程师');
    expect(kpiCell.text()).not.toContain('engineer');
  });
```
Change to:
```
items: [user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'group_leader' })]
...
expect(primaryCell.text()).toContain('组长');
expect(primaryCell.text()).not.toContain('group_leader');
expect(kpiCell.text()).toContain('组长');
expect(kpiCell.text()).not.toContain('group_leader');
```
Will pass with current mapping. But need consider wrapper text maybe includes group_leader elsewhere? we only assert cell text. Good.

Potential issue: In test `user()` default has kpiRoleCode 'engineer'. We override both. Good.

Now WorkTypesView failing. Concern.

But maybe we can also modify UsersView.spec to somehow make WorkTypesView test pass by altering global ElementPlus or mocks? No; test files isolated.

Maybe `vi.mock('vue-router')` in users.spec does not affect WorkTypesView. Good.

Need ensure no `any` in output. UsersView has `scope` implicit any? In Vue template type maybe `scope` any implicitly? Existing code has `#default="scope"` and calls `rowUser(scope.row)`; in template TS maybe no type error because vue-explicit? It passed before. Not our issue. No any in script. users.spec no any. Good.

Need ensure we don't introduce `@ts-ignore`. Fine.

Need JSON self_review with DoD. D1 typecheck 0 errors: likely if component unchanged. D2 not fulfilled because WorkTypesView test outside scope. Need say not fulfilled; cannot modify. General check not all green due same. This is important.

Could maybe status BLOCKED because D2 contradiction. But output files still. Let's decide: status "DONE_WITH_CONCERNS" rather than BLOCKED because our allowed changes are complete. Self_review mention D2 blocked by scope. However "DONE_WITH_CONCERNS" implies done with concerns. If reviewer sees D2 not met, maybe they will fix scope. Good.

Need maybe include no needs. Files list two paths. concerns include WorkTypesView and false positive scan. We can mention "UsersView.vue 扫描报告疑似密钥属误报：文件中仅包含 password 字段名/临时密码状态标识，无硬编码密钥". Good.

But "needs": maybe need WorkTypesView.spec write permission or D2 correction. Since we're not returning NEEDS_CONTEXT; we can include in needs? The format says needs only when NEEDS_CONTEXT. We can leave [].

Let's ensure response only JSON and files, no extra text. We'll output.

But before final, let's revisit if there's any hidden requirement to fix WorkTypesView somehow via users.spec? No.

Could there be a way to make WorkTypesView test pass by not running it? No. We cannot skip. Could we modify users.spec to set global test environment that makes WorkTypesView test pass? Vitest test files are isolated but global setup maybe via `beforeEach` in users.spec only for that file. Can't affect WorkTypesView.

Thus concerns.

Now full file content UsersView: keep exactly current except maybe not change. We need output whole file. Could optionally change ROLE_CODE_LABELS to declare it outside `setup`? No.

Let's think if task spec says "加入 group_leader: '组长'" but our current file already has that. It might be accepted. Need output after previous work. Fine.

Potential improvement: `ROLE_CODE_LABELS` can be `satisfies Record<string, string>`, but no need. Could move `group_leader` before `leader`; not necessary. We can leave.

Could maybe add a comment:
```
// 后端 GET /api/roles 实际角色码；未匹配时回退展示原始码，便于排查新增角色。
```
Not required. Could be okay but avoid unnecessary. Keep minimal.

Need test update. We'll produce full test file with modification. Let's craft carefully.

One issue: The test file imports `ElementPlus` and mounts UsersView with ElementPlus plugin. When ElementPlus plugin installed multiple times, ElDropdown popper Teleport to body. The existing openMoreMenu relies on document querySelector. Fine.

The new test with two `group_leader` cells: `rows` from `wrapper.findAll('.el-table__body-wrapper tbody tr')`; row maybe also includes table header? It finds tbody only. Good.

Potential issue: `el-table` lazy renders body within next tick; test after flushPromises. Good.

Now JSON self_review: "对照 DoD 逐条自查：D1 typecheck 预计通过（未引入类型错误）；D2（原文案 WorkTypesView 测试统计可见下拉项）不在本任务允许写入范围，无法通过本任务文件修复；已按要求为 group_leader 主角色与 KPI 角色补充断言。通用四项检查中 test 仍会因 WorkTypesView.spec 失败，非本任务范围改动。请审核员/总管更新范围或修正 D2。"

Need not overdo.

Now final output.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/UsersView.vue","apps/web/src/components/settings/users.spec.ts"],"needs":[],"concerns":["DoD D2 要求 WorkTypesView 测试全量通过，但当前允许写入范围不包含 WorkTypesView.spec.ts 或 WorkTypesView.vue，且报错位于只读的 WorkTypesView.spec.ts，无法在本任务范围内修复。请总管将 WorkTypesView 纳入范围或修正 D2。","UsersView.vue 被扫描器标记为疑似密钥，但文件中仅包含 password 字段名与临时密码状态标识，无硬编码密钥，应为误报。","docs/runs/** 为流水线产物，未在本次输出中写入。"],"self_review":"D1：UsersView.vue 与 users.spec.ts 未引入类型错误，typecheck 应通过。D2：因 WorkTypesView.spec.ts 不在写入范围，无法满足；已在 users.spec.ts 中为 group_leader 的主角色与 KPI 角色补充中文映射断言。通用：未使用 any/@ts-ignore，未硬编码密钥，写入范围外零改动；全量 test 仍会因只读的 WorkTypesView.spec.ts 失败，需审核员裁定范围。"}
```
<<<FILE path="apps/web/src/views/settings/UsersView.vue">>>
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
      :[REDACTED]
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
<<<END>>>
<<<FILE path="apps/web/src/components/settings/users.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { defineComponent, h, nextTick } from 'vue';
import ElementPlus from 'element-plus';
import { ApiError } from '../../api/client';

const { replaceMock } = vi.hoisted(() => ({ replaceMock: vi.fn() }));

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

import SettingsLayout from '../../views/settings/SettingsLayout.vue';
import UsersView from '../../views/settings/UsersView.vue';
import {
  listUsers,
  resetUserPassword,
  setUserStatus,
} from '../../api/users';
import { confirmDanger } from '../../utils/confirm';
import type { User } from '../../api/users';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listUsers);
const mockedStatus = vi.mocked(setUserStatus);
const mockedReset = vi.mocked(resetUserPassword);
const mockedConfirm = vi.mocked(confirmDanger);

class ResizeObserverMock {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

function user(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    username: 'alice',
    displayName: '爱丽丝',
    email: 'alice@example.com',
    phone: null,
    status: 'active',
    primaryRoleId: 1,
    primaryRoleCode: 'engineer',
    kpiRoleId: 2,
    kpiRoleCode: 'engineer',
    orgUnitId: null,
    orgUnitName: null,
    wecomUserid: null,
    mustChangePassword: false,
    createdAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function setupStore(permissions: string[]): Pinia {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 1,
      username: 'alice',
      displayName: '爱丽丝',
      mustChangePassword: false,
    },
    roles: ['boss'],
    permissions,
  });
  return pinia;
}

function mountUsers(pinia: Pinia) {
  return mount(UsersView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

function bodyButtonByText(text: string): HTMLElement | undefined {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (node) => node.textContent?.includes(text),
  );
  return button instanceof HTMLElement ? button : undefined;
}

function menuItemByText(text: string): HTMLElement {
  const item = Array.from(
    document.querySelectorAll('.el-dropdown-menu__item'),
  ).find((node) => node.textContent?.includes(text));
  if (!item || !(item instanceof HTMLElement)) {
    throw new Error(`找不到下拉菜单项：${text}`);
  }
  return item;
}

function isDisabledMenuItem(item: HTMLElement): boolean {
  return (
    item.classList.contains('is-disabled') ||
    item.getAttribute('aria-disabled') === 'true'
  );
}

async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const moreButton = buttonByText(wrapper, '更多');
  expect(moreButton).toBeDefined();
  await moreButton?.trigger('click');
  await nextTick();
  await flushPromises();
  await nextTick();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue({
    items: [user()],
    page: 1,
    pageSize: 20,
    total: 1,
  });
  mockedStatus.mockResolvedValue(user({ status: 'disabled' }));
  mockedReset.mockResolvedValue({ temporaryPassword: 'Temp#12345' });
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('users page', () => {
  it('设置台导航与用户列表、弹窗、停用调用', async () => {
    const pinia = setupStore(['settings.view', 'user.manage']);
    const layout = mount(SettingsLayout, {
      attachTo: document.body,
      global: {
        plugins: [pinia, ElementPlus],
        stubs: {
          RouterLink: defineComponent({
            props: ['to'],
            setup(props, { slots }) {
              return () => h('a', { href: String(props.to) }, slots.default?.());
            },
          }),
          RouterView: true,
        },
      },
    });
    expect(layout.text()).toContain('用户与权限');
    expect(layout.text()).toContain('规则与配置');
    expect(layout.text()).toContain('用户管理');

    const wrapper = mountUsers(pinia);
    await flushPromises();
    expect(wrapper.text()).toContain('alice');
    expect(wrapper.text()).toContain('爱丽丝');

    await buttonByText(wrapper, '新建用户')?.trigger('click');
    await flushPromises();
    expect(document.body.querySelector('.user-form')).not.toBeNull();
    await bodyButtonByText('取消')?.click();
    await flushPromises();
    expect(document.body.querySelector('.user-form')).toBeNull();

    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();
    expect(document.body.querySelector('.user-form')).not.toBeNull();
    await bodyButtonByText('取消')?.click();
    await flushPromises();

    await openMoreMenu(wrapper);
    const disable = menuItemByText('停用');
    expect(isDisabledMenuItem(disable)).toBe(false);
    await disable.click();
    await flushPromises();
    expect(mockedStatus).toHaveBeenCalledWith(1, 'disabled');
  });

  it('无 settings.view 时跳转 403', async () => {
    const pinia = setupStore(['user.manage']);
    const layout = mount(SettingsLayout, {
      attachTo: document.body,
      global: { plugins: [pinia, ElementPlus], stubs: { RouterView: true } },
    });
    await flushPromises();
    expect(layout.text()).toContain('无权限访问设置台');
    expect(replaceMock).toHaveBeenCalledWith('/403');
  });
});

describe('last boss hint', () => {
  it('最后一个 BOSS 停用按钮禁用并提示', async () => {
    mockedList.mockResolvedValue({
      items: [user({ username: 'boss1', primaryRoleCode: 'boss' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    await openMoreMenu(wrapper);
    const disable = menuItemByText('停用');
    await flushPromises();
    expect(isDisabledMenuItem(disable)).toBe(true);
    expect(wrapper.text()).toContain('不能停用最后一个 BOSS');
  });
});

describe('reset password once', () => {
  it('临时密码关闭后不再显示', async () => {
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await openMoreMenu(wrapper);
    await menuItemByText('重置密码').click();
    await flushPromises();
    expect(document.body.textContent).toContain('Temp#12345');

    await bodyButtonByText('关闭')?.click();
    await flushPromises();
    expect(document.body.textContent).not.toContain('Temp#12345');

    mockedReset.mockReturnValue(
      new Promise<{ temporaryPassword: string }>(() => undefined),
    );
    await openMoreMenu(wrapper);
    await menuItemByText('重置密码').click();
    await flushPromises();
    expect(document.body.textContent).not.toContain('Temp#12345');
  });
});

describe('search and states', () => {
  it('搜索触发列表刷新', async () => {
    mockedList.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    const input = wrapper.find('input');
    await input.setValue('alice');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ keyword: 'alice' }),
    );
  });

  it('空列表显示空状态', async () => {
    mockedList.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    expect(wrapper.text()).toContain('暂无用户');
  });

  it('加载失败显示错误与重试', async () => {
    mockedList.mockRejectedValue(
      new ApiError({
        code: 'INTERNAL_ERROR',
        message: '加载用户失败',
        status: 500,
      }),
    );
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    expect(wrapper.text()).toContain('加载用户失败');

    await buttonByText(wrapper, '重试')?.trigger('click');
    await flushPromises();
    expect(mockedList).toHaveBeenCalledTimes(2);
  });

  it('角色代码显示中文', async () => {
    mockedList.mockResolvedValue({
      items: [user({ primaryRoleCode: 'engineer', kpiRoleCode: 'leader' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    expect(wrapper.text()).toContain('工程师');
    expect(wrapper.text()).toContain('组长');
    expect(wrapper.text()).not.toContain('engineer');
    expect(wrapper.text()).not.toContain('leader');
  });

  it('主角色代码 group_leader 显示为组长', async () => {
    mockedList.mockResolvedValue({
      items: [user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'group_leader' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    const rows = wrapper.findAll('.el-table__body-wrapper tbody tr');
    expect(rows).toHaveLength(1);
    const row = rows[0];
    expect(row).toBeDefined();
    if (!row) throw new Error('未找到用户行');

    const cells = row.findAll('td');
    const primaryCell = cells[3];
    const kpiCell = cells[4];
    expect(primaryCell).toBeDefined();
    expect(kpiCell).toBeDefined();
    if (!primaryCell || !kpiCell) throw new Error('未找到角色列');

    expect(primaryCell.text()).toContain('组长');
    expect(primaryCell.text()).not.toContain('group_leader');
    expect(kpiCell.text()).toContain('组长');
    expect(kpiCell.text()).not.toContain('group_leader');
  });
});
<<<END>>>