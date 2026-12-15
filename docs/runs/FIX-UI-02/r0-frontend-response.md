# FIX-UI-02 第 0 轮 frontend 原始回复（2026-12-16 01:39:32 北京时间）

<details><summary>思考过程</summary>

We need respond with JSON meta and full file contents for two files. Need modify UsersView.vue and users.spec.ts. Task: add group_leader label, add test case; existing tests unchanged. We have full current UsersView.vue and spec. Need not alter any other. We need ensure tests pass. Let's inspect current code.

UsersView has ROLE_CODE_LABELS object with boss manager leader engineer sales_ops. Need add group_leader: '组长', keep leader. The roleLabel function returns ROLE_CODE_LABELS[code] ?? code. Good. The test already includes existing "角色代码显示中文" expecting engineer -> 工程师 and kpi leader -> 组长, no engineer/leader. Add a new test for group_leader. Need preserve existing tests names. New test can be in same describe maybe "主角色列将 group_leader 显示为组长". Need no Teleport stub. Existing uses attachTo document body and element-plus, no Teleport stub. We add simple test.

Need think about potential issues: updated spec imports createUser/updateUser/unused? Already imports from api/users: listUsers resetUserPassword setUserStatus. It imports User type. OK.

Need ensure new test also maybe verify no group_leader. We can do mockedList with primaryRoleCode 'group_leader', kpiRoleCode 'manager'. expect text contain 组长, not contain group_leader. However there might be 组长 in other UI? No. manager label is 经理, not "组长". Good.

Potential nuance: existing spec at top has mock api/users includes createUser updateUser but not imported. Fine. We can just add new test. But we must output full file, likely easiest preserve all existing plus added test. Need ensure no missing imports (not needed).

Do we need to modify UsersView only mapping? Yes. Could update mapping with group_leader. Maybe better add `group_leader: '组长'` after leader. Also could include `研发组长`? Spec says "组长". Keep.

Need output meta JSON with files exactly paths. self_review. status DONE likely. concerns maybe none. But think deeper: The DoD mentions D2 "WorkTypesView 测试只统计可见下拉项" though task is FIX-UI-02? There is inconsistency: D2 mentions WorkTypesView tests, but file scope is UsersView. Maybe copied from other task. Should not worry? We only modify UsersView and users.spec. No WorkTypesView. D2 impossible. But maybe DoD includes generic? We don't have access WorkTypesView. We should mention concern: DoD D2 references WorkTypesView, but task file scope only UsersView/users.spec, no WorkTypesView write allowed; not addressed. But maybe that DoD is stale/generic, should not block. In meta concerns note that D2 cannot be met with allowed files, but task actual requirements are met. Need not modify WorkTypesView. Could be a concern.

Need ensure all checks: lint/typecheck/test/build. But new test uses `engineer` etc no issue. UsersView mapping no issue. Build no issue.

Potential issue: existing spec using `vi.hoisted` and `vi.mock('../../api/users')`, then import `createUser`? actually `import { listUsers, resetUserPassword, setUserStatus }`. Fine.

Need output full files. Since UsersView file is sizable. We can produce exact with addition. Must preserve newline? We can write full.

We need ensure no comments? Fine.

Let's craft UsersView content. We must not accidentally change anything else. Edit ROLE_CODE_LABELS:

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

Should `group_leader` before leader? Fine. Note spec says boss, engineer, group_leader, manager, sales_ops. Our map now includes all. `leader` compatibility still.

Now test content. Add new test at end of `search and states` describe after existing `角色代码显示中文`? Maybe add separate describe to avoid grouping? Could add within `search and states`:

```
  it('主角色代码 group_leader 显示为组长', async () => {
    mockedList.mockResolvedValue({
      items: [user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'manager' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    expect(wrapper.text()).toContain('组长');
    expect(wrapper.text()).not.toContain('group_leader');
  });
```

But wait: `kpiRoleCode: 'manager'` maps to '经理', no issue. We might also assert `expect(wrapper.text()).toContain('经理');`? Not necessary. Existing test already verifies `kpiRoleCode leader`. Good.

Potential issue: `wrapper.text()` might include `group_leader` only if displayed; mapping prevents. Good.

Do we need to ensure `group_leader` not appears elsewhere? Since input mock data includes code but not rendered. Good.

Should we add test to existing "角色代码显示中文"? Could adjust existing to include group_leader? The requirement "新增用例" explicitly new test. Keep existing test unmodified. Don't delete names. Add new.

Need be cautious: some test setups use `mockedList.mockResolvedValue` in beforeEach then override. New test overrides. Fine.

Now meta. Should status DONE_WITH_CONCERNS due to D2 inconsistency? The task says D2 WorkTypesView test but we cannot satisfy. Could mention as concern. But maybe the evaluator expects status DONE? The output status can be DONE_WITH_CONCERNS. The instruction says if concerns. I think DONE_WITH_CONCERNS is appropriate due to DoD mismatch. However the task actual "验收标准" includes D2 that doesn't relate. We should note in concerns: "DoD D2 references WorkTypesView but write scope excludes it; no files generated for it, cannot verify/deal." That may be considered friction but honest. Could also mention no .d.ts for confirmDanger? Already existing. No.

Need think if we should use DONE and concern not blocking? The rule says status DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT. Given we can't meet D2, DONE_WITH_CONCERNS is honest. But maybe automatic evaluator expects DONE. Hmm. Could use DONE_WITH_CONCERNS with concerns. It doesn't fail whole task? Usually valid. We need not leave it unaddressed. DoD D2 seems likely typo. But as frontend expert, we can note. Let's use DONE_WITH_CONCERNS.

Need ensure files list exactly two paths. needs empty.

Let's craft final JSON. self_review in Chinese summarizing:

- 已按 spec 在 UsersView ROLE_CODE_LABELS 增加 group_leader: '组长'，保留 leader 兼容。
- 新增测试用例 group_leader 显示中文，未删除既有用例，未 stub Teleport。
- 未用 any/@ts-ignore。
- 未修改范围外文件。
- DoD D2 与文本范围冲突，无法处理 WorkTypesView；其余已满足。

Need ensure no mention "思考过程".

Now final output.

But before final, verify test file full output. Need ensure no typo: `vi.hoisted(() => ({ replaceMock: vi.fn() }))` inside module. We preserve.

Potential issue: Our new test name includes `group_leader` and Chinese. Fine.

Let's output full UsersView with addition. Must be exact entire file. We can copy from prompt and modify. Then spec copy and add. Need ensure file content includes final newline? Not essential.

Let's prepare.

One more nuance: In test, `mockedList.mockResolvedValue({ items: [user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'manager' })],...})`. `user` helper's default includes `kpiRoleId: 2, kpiRoleCode: 'engineer'`, override `kpiRoleCode: 'manager'`. Good.

Should we also check "不显示 group_leader" with `not.toContain('group_leader')`, but note `wrapper.text()` may include "group_leader" only if DOM attributes? The text doesn't include raw code unless element data. It won't. Fine.

Could there be `roleLabel` with `primaryRoleCode` null? irrelevant.

Need output JSON meta first, then file blocks.

Let's write final.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/UsersView.vue","apps/web/src/components/settings/users.spec.ts"],"needs":[],"concerns":["DoD D2 要求 WorkTypesView 测试只统计可见下拉项，但本任务允许写入范围仅 UsersView.vue 与 users.spec.ts，无法改动或验证 WorkTypesView；按任务卡实际要求只完成用户管理主角色显示中文的修复。"],"self_review":"已在 UsersView.vue 的 ROLE_CODE_LABELS 中新增 group_leader: '组长'，保留 leader 兼容；KPI 角色列共用同一 roleLabel 映射，会一起生效。在 users.spec.ts 中新增 primaryRoleCode 为 group_leader 时显示「组长」且不显示 group_leader 的用例，未删除已有用例，未 stub Teleport，未使用 any/@ts-ignore，未改动范围外文件。"}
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
  document.body.innerHTML = '';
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
      items: [user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'manager' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    expect(wrapper.text()).toContain('组长');
    expect(wrapper.text()).not.toContain('group_leader');
  });
});
<<<END>>>