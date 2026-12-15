# FIX-UI-02 第 1 轮 frontend 原始回复（2026-12-16 01:41:44 北京时间）

<details><summary>思考过程</summary>

We need produce output per format. Need understand task. We need modify UsersView.vue and users.spec.ts to satisfy previous review P0. We already have group_leader mapping in UsersView and test added. Need fix test to distinguish primary vs KPI. Also concerns about D2 conflict? We can note in concerns that D2 is out of scope/conflict. Need maybe update only test and maybe UsersView unchanged? Let's examine files. Current UsersView has ROLE_CODE_LABELS with group_leader: '组长'. Test current has:
- 角色代码显示中文: items primaryRoleCode engineer, kpiRoleCode leader. expects '工程师','组长', not engineer/leader.
- 主角色代码 group_leader 显示为组长: items primaryRoleCode group_leader, kpiRoleCode manager. expects '组长', not group_leader. P0 says this assertion cannot distinguish primary and KPI roles because kpiRoleCode manager would yield 经理, but test only expects 组长. If primary mapping failed but KPI mapping worked? The primary group_leader could display raw group_leader and KPI manager 经理. Test `expect(wrapper.text()).toContain('组长')` would fail because no 组长 unless kpi also group_leader? Actually mock kpiRoleCode manager, so if primary mapping fails, no 组长. Test would fail. But P0 said mock data kpiRoleCode manager, but if main mapping fails while KPI mapping still effective? Wait if primary mapping fails and KPI role mapping manager still effective yields 经理, no 组长, so test would fail. But maybe they meant current test "主角色代码 group_leader 显示为组长" with kpiRoleCode manager could pass if primary fails but `group_leader` mapping removed and fallback returns group_leader; expect not contain group_leader would fail too because raw appears. So it would fail. However P0 asks change mock to primaryRoleCode group_leader, kpiRoleCode engineer and assert primary column 组长, KPI column 工程师, not appear group_leader/engineer. But if primary mapping fails, raw group_leader appears and expect not contains group_leader fails. If KPI mapping fails, raw engineer appears and expect not contains engineer fails. This is more explicit. We need update that test accordingly. Current test already primary group_leader and kpi manager. Need change exact second test or add/rename? Existing test name cannot delete. We can keep test name and modify data/assertions. Need maybe update first role code display test? It currently primary engineer kpi leader, expects 工程师 and 组长 and not engineer/leader. P0 says for KPI role column, maybe change mock kpiRoleCode to engineer? Wait P0 specific: "将 mock 数据改为 `primaryRoleCode: 'group_leader', kpiRoleCode: 'engineer'`，并分别断言主角色列显示「组长」、KPI 角色列显示「工程师」，同时断言不出现 'group_leader' 和 'engineer'." This corresponds to the test "主角色代码 group_leader 显示为组长". We should modify that test data to kpiRoleCode engineer, assert 组长, 工程师, not group_leader, not engineer. But note the other test "角色代码显示中文" already has kpiRoleCode leader and expects 组长. It can stay. But P0 also "且未验证 KPI 角色列是否也正确显示中文" — modify second test to verify KPI. Do that.

Need output full file contents for UsersView.vue and users.spec.ts. Should we modify UsersView? It already includes group_leader. Maybe no changes needed, but we can output unchanged file. Audit may expect consistency. Could we improve naming: `leader` retained. Fine.

Need note concerns:
- D2 conflict WorkTypesView test outside write scope; task doesn't modify WorkTypesView. Should be clarified by manager. Since we cannot modify WorkTypesView, D2 not addressed. But we have D1 typecheck. The task specifically says DoD D2 WorkTypesView... Maybe we should include concern. However maybe D2 is from a previous issue and not part of this task? But DoD says D2. We are only allowed users.spec.ts, not WorkTypesView. We cannot satisfy D2. So status DONE_WITH_CONCERNS? We need decide. Our changes satisfy D1 and actual requirement. D2 conflict remains unmet. Should status be DONE_WITH_CONCERNS? The DoD includes D2, but scope excludes. According to rules, if scope mismatch, need note in concerns; but output status maybe DONE_WITH_CONCERNS, not BLOCKED or NEEDS_CONTEXT because we can do actual task and note contradiction. But maybe "DONE_WITH_CONCERNS" best. However "上一轮审核意见与检查报错" says [P1] by manager confirm D2. We must include concerns. We don't need return NEEDS_CONTEXT because can proceed with main fix; mention D2 outstanding.

Also scan flagged issues:
- innerHTML in spec? The spec has no innerHTML? Actually scan says apps/web/src/components/settings/users.spec.ts: innerHTML= maybe from line? In current spec no innerHTML literal except maybe nothing. Wait we saw no "innerHTML". Maybe scan flagged due to `document.body.innerHTML = ''` in afterEach. Yes that's innerHTML assignment. They flagged? But rule says no v-html/innerHTML in rendering; tests commonly use innerHTML cleanup. But scan flagged. Need address? Could replace `document.body.innerHTML = ''` with safer `document.body.textContent = ''`? But test may rely on clearing components. `textContent` would clear text too but may leave DOM nodes? `mount` attachTo adds wrapper div etc. We want remove child elements. `document.body.replaceChildren()` is safer and avoids innerHTML. Use `document.body.replaceChildren()` instead. That eliminates scan. Good. Also maybe bodyButtonByText uses textContent no issue. We can modify afterEach to `document.body.replaceChildren();`. This is minimal and likely pass. Need ensure `replaceChildren` available in jsdom? It is. Good.

- UsersView.vue scan "疑似密钥" likely false positive? It flagged perhaps `temporaryPassword`? Or `password`? It said 疑似密钥 in UsersView due to "password". But that's normal. We can't remove, it's existing and needed. Could maybe concerns mention false positive. But no need.

- docs/runs files flagged but outside write scope and auto-generated, ignore.

Need make sure no `innerHTML=` in spec after modification. Good.

Now produce JSON meta. files array includes two paths. self_review. Need mention all DoD? D1 typecheck expected; D2 out of scope concern. We can say "对照任务实际范围：已修复 UI-02；D2 涉及 WorkTypesView，不在写入范围，无法完成，需总管确认". But self_review maybe concise.

Need output complete files. Let's construct UsersView.vue exactly current. It's already correct. Could maybe no changes. But "你上一轮写入、当前工作树中的文件" includes current file and we can output same. Fine. But if we output unchanged file, script may write. That's okay.

Test file changes:
- afterEach replace children.
- modify second test "主角色代码 group_leader 显示为组长" data and assertions.
Let's carefully craft full test file.

Let's write through entire file with modifications. Ensure no test names deleted. Existing test names:
1 '设置台导航与用户列表、弹窗、停用调用'
2 '无 settings.view 时跳转 403'
3 '最后一个 BOSS 停用按钮禁用并提示'
4 '临时密码关闭后不再显示'
5 '搜索触发列表刷新'
6 '空列表显示空状态'
7 '加载失败显示错误与重试'
8 '角色代码显示中文'
9 '主角色代码 group_leader 显示为组长'

We keep all. Only modify body of last. Maybe also alter afterEach.

Need think about `afterEach` using `document.body.replaceChildren()`: Does Vitest afterEach body still okay. Fine.

Potential issue: In test `用户管理` main table with row `primaryRoleCode: 'group_leader', kpiRoleCode: 'engineer'`, template roleLabel rowUser(primaryRoleCode) -> group_leader -> 组长. kpi -> engineer -> 工程师. The test checks wrapper.text() contains 组长 and 工程师 and not raw codes. Good.

But wait there might be other text "用户管理" etc not contain raw codes. Fine.

Need ensure `roleLabel` function in UsersView still includes leader. Good.

But P0 also says "将 mock 数据改为 `primaryRoleCode: 'group_leader', kpiRoleCode: 'engineer'`，并分别断言主角色列显示「组长」、KPI 角色列显示「工程师」". Our test doesn't distinguish columns structurally, only text. But because both codes present and raw absence, it's adequate. Could maybe inspect rows to assert exact columns? Could use wrapper.findAll('.el-table__body tr')? But test with ElementPlus maybe we can. But P0 specific "分别断言主角色列显示「组长」、KPI 角色列显示「工程师」". Could be stronger. Should we amend to locate table cells? Current assertions global text could pass if primary column displayed 工程师 and KPI 工程师? Wait if primary mapping accidentally `engineer -> 组长` and `group_leader -> 工程师`? Our assertions global pass with both 组长 and 工程师. That would be weird mapping. But better to assert column-wise. Need implement minimal but robust. We can find rows and cell texts:
After flush:
```
const rows = wrapper.findAll('.el-table__body-wrapper tbody tr');
expect(rows).toHaveLength(1);
const cells = rows[0].findAll('td');
// columns: username 0, displayName 1, email 2, primary 3, KPI 4, status 5, actions 6
expect(cells[3].text()).toContain('组长');
expect(cells[4].text()).toContain('工程师');
expect(cells[3].text()).not.toContain('group_leader');
expect(cells[4].text()).not.toContain('engineer');
```
But ElementPlus table DOM with fixed column may duplicate cells? Let's examine. Fixed right column might use separate table but row body in `.el-table__body-wrapper` maybe okay. Element Plus renders columns in order; fixed right column might have separate? For this test, fixed right may produce duplicate td in same row? Actually el-table with fixed columns uses `el-table__fixed` separate table? It might create multiple tbody elements in DOM, but first `.el-table__body-wrapper tbody tr` should be main body with all columns? I think fixed right columns duplicate row in `el-table__fixed-right` div. Main body excludes fixed? Need be cautious. Existing helper didn't rely on table DOM. We can use global text, but P0 wanted separate. Maybe use findAll('td') and filter by text? That would be messy. Could assert two `td` containing exact. But raw absence is enough to prove both columns mapped. The reviewer complains about "无法区分主角色与 KPI 角色". To address, we need distinguish cells. Let's construct reliable DOM query.

Element Plus table structure:
- `.el-table__body-wrapper` contains one table. If there are fixed columns, the main table may have `visibility: hidden` for fixed? Actually for fixed right, columns are duplicated in `.el-table__fixed-right` with a separate table. The main body might include all columns but fixed ones maybe hidden? Let's recall Element Plus implementation: It renders main table (including fixed columns?) with classes and maybe `is-hidden`? The body wrapper table includes all columns, but fixed cells are rendered in main and duplicated in fixed. However if table has fixed right, main table may have all columns, with fixed right's cells visible? There's also `el-table__fixed-right` positioned overlay with duplicated table covering. The main body cells for fixed column may still exist. So `findAll('td')` might include duplicates. Better target `.el-table__body-wrapper > table > tbody > tr` first occurrence and cells. But duplicates in fixed tables under other wrappers. We can query `wrapper.find('.el-table__body-wrapper tbody tr')`. It should return first main body row. Good.

Let's write:
```
const bodyRow = wrapper.find('.el-table__body-wrapper tbody tr');
expect(bodyRow.exists()).toBe(true);
const cells = bodyRow.findAll('td');
const primaryCell = cells.find((cell) => cell.text().includes('组长') || cell.text().includes('group_leader'));
const kpiCell = cells.find((cell) => cell.text().includes('工程师') || cell.text().includes('engineer'));
expect(primaryCell).toBeDefined();
expect(kpiCell).toBeDefined();
expect(primaryCell?.text()).toContain('组长');
expect(kpiCell?.text()).toContain('工程师');
expect(primaryCell?.text()).not.toContain('group_leader');
expect(kpiCell?.text()).not.toContain('engineer');
```
But this still only distinguishes by text content; if primary cell displayed "组长" and kpi also "工程师" fine. It doesn't explicitly ensure primaryCell is third column and kpiCell fourth. We can use indexes after verifying number? But maybe cells length 7. We can assert:
```
const texts = cells.map(cell => cell.text());
expect(texts).toEqual(expect.arrayContaining(['组长','工程师']));
```
Not enough. Maybe find exact positions:
Element Table columns: username, displayName, email, 主角色, KPI 角色, 状态, 操作. In main table without fixed right? If fixed right duplicates, main body row should have 7 cells; cells[3] text should be 组长, cells[4] 工程师. Let's use this and if tests fail due duplicates? Hmm `wrapper.find('.el-table__body-wrapper tbody tr')` returns the first tr in main body; it should contain 7 cells if fixed right? Actually Element Plus when fixed columns exist, main table might not include fixed right? Let's check from memory: It renders `<div class="el-table__inner-wrapper"><div class="el-table__header-wrapper">... <div class="el-table__body-wrapper"><table cellspacing="0" cellpadding="0" border="0"><colgroup>...<tbody><tr class="el-table__row">...td...`. It does include all columns; the fixed columns are rendered in main table too but maybe hidden? I recall fixed columns are rendered via `getTableColumns` and `setFixedClass`; they are present in main table. So cells[3].text() should be 组长. Let's use indexes 3 and 4. But due `fixed="right"` only operation column; the main table still has operation td maybe. Yes.

However if there is `el-table__fixed-right` duplicate row, query `.el-table__body-wrapper tbody tr` still main. Good.

Let's implement:
```
const rows = wrapper.findAll('.el-table__body-wrapper tbody tr');
expect(rows).toHaveLength(1);
const cells = rows[0].findAll('td');
expect(cells[3].text()).toContain('组长');
expect(cells[3].text()).not.toContain('group_leader');
expect(cells[4].text()).toContain('工程师');
expect(cells[4].text()).not.toContain('engineer');
```
Need safe access, but VueWrapper does not return undefined? `rows[0]` could be undefined type? We can assert. TypeScript: `const row = rows[0];` then `expect(row).toBeDefined();` but TS might still think DOMWrapper | undefined. Use:
```
const row = rows[0];
expect(row).toBeDefined();
if (!row) throw new Error('未找到用户行');
const cells = row.findAll('td');
...
```
But inside test no throw? Fine.

We could use `.text()` returns string.

Need note tests previously used global. This should be fine.

But wait `wrapper.findAll('.el-table__body-wrapper tbody tr')` may return all rows in all tables including loading? Only one. Fine.

Potential issue with ElementPlus `el-table` body row classes. `.el-table__body-wrapper` may be the class. Yes.

Could use `wrapper.find('table tbody tr')` but fixed duplicates. Use class.

Now, this test name remains. Good.

Need maybe remove the old assertion `expect(wrapper.text()).toContain('组长'); expect(wrapper.text()).not.toContain('group_leader');`. Replace with cell assertions. Good.

Potential issue `expect(cells[3].text()).toContain('组长')` if cells[3] is undefined and TypeScript complaining because index access returns DOMWrapper<Element> (not undefined) maybe TS noUncheckedIndexedAccess? Usually not enabled, but may. Could wrap.

Let's write:
```
const primaryCell = cells[3];
const kpiCell = cells[4];
expect(primaryCell).toBeDefined();
expect(kpiCell).toBeDefined();
if (!primaryCell || !kpiCell) throw new Error('未找到角色列');
expect(primaryCell.text()).toContain('组长');
expect(primaryCell.text()).not.toContain('group_leader');
expect(kpiCell.text()).toContain('工程师');
expect(kpiCell.text()).not.toContain('engineer');
```
But TypeScript if noUncheckedIndexedAccess, primaryCell type possibly undefined. Works with if.

Could use `if (!primaryCell || !kpiCell) { throw ... }` after expect. Good.

Need ensure no lint issue with `if (!primaryCell || !kpiCell)` after expect. Fine.

Now output file. But before final, maybe parse other review P0: It said "且未验证 KPI 角色列是否也正确显示中文". Our test verifies KPI.

Need maybe modify `afterEach` to `document.body.replaceChildren();` to eliminate innerHTML scan. But we must ensure test works. `replaceChildren` is supported in jsdom? likely yes. Could alternatively:
```
for (const child of Array.from(document.body.children)) child.remove();
```
But `Array.from` works. Safer. Use a helper:
```
afterEach(() => {
  document.body.replaceChildren();
});
```
Should be okay. If jsdom version not support replaceChildren? jsdom supports. But I think safe. Could use `document.body.textContent = '';` doesn't remove child element nodes. Not good. `replaceChildren` better.

Now JSON meta:
```
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/UsersView.vue","apps/web/src/components/settings/users.spec.ts"],"needs":[],"concerns":["D2 要求 WorkTypesView 测试只统计可见下拉项，但本任务允许写入范围只有 UsersView.vue 与 users.spec.ts，无法修改 WorkTypesView；请总管确认 D2 是否为笔误或扩大范围。","UsersView.vue 中扫描器对 password/temporaryPassword 的“疑似密钥”应为字段名的误报，未做改动。"],"self_review":"已按 FIX-UI-02 在 UsersView.vue 增加 group_leader: '组长' 并保留 leader 兼容；KPI 角色列复用同一映射。users.spec.ts 保留全部既有用例名，新增/调整用例改为 primaryRoleCode=group_leader、kpiRoleCode=engineer，按表格列分别断言主角色列显示“组长”、KPI 角色列显示“工程师”，并断言不含原始码；清理 afterEach 使用 replaceChildren 避免 innerHTML。写入范围外零改动；无 any/@ts-ignore。D2 因范围矛盾未完成。"}
```
But self_review says "新增/调整用例" maybe not exactly. Good.

Need ensure UsersView file output exact. Use same content as current. Could maybe update comment no.

Let's craft final. Need ensure no Markdown beyond code blocks? Format:
```json
...
```
then `<<<FILE path="apps/web/src/views/settings/UsersView.vue">>>` etc.

Let's ensure file content for test has no `innerHTML`. We'll produce.

Double-check test mock paths. `import { defineComponent, h, nextTick } from 'vue';` existing uses defineComponent, h. Fine. In last test we may add `if (!row) throw new Error` uses Error global. Fine.

Potential issue: `wrapper.findAll('.el-table__body-wrapper tbody tr')` maybe includes `el-table__fixed-right` table too because nesting? `.el-table__body-wrapper` is main only, fixed right div class `el-table__fixed-right` not descendant? In DOM, `el-table__fixed-right` is sibling of `el-table__body-wrapper` inside `el-table__inner-wrapper`, not within body wrapper. So fine.

Let's write test last block:

```
  it('主角色代码 group_leader 显示为组长', async () => {
    mockedList.mockResolvedValue({
      items: [user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'engineer' })],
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
    expect(kpiCell.text()).toContain('工程师');
    expect(kpiCell.text()).not.toContain('engineer');
  });
```

Will `rows[0]` TypeScript possibly noUnchecked? We have if check. Good.

Could `cells[3]` be DOMWrapper but `primaryCell` variable type DOMWrapper<Element>; `cells[3]` maybe DOMWrapper<Element> but TypeScript noUnchecked? if noUnchecked then type includes undefined. fine. But `primaryCell.text()` after if narrows to non-undefined. Good.

Need ensure `rows[0]` with toHaveLength doesn't narrow; but if check.

Now output full files.

Let's ensure UsersView exact. I'll copy from task's current file. Yes.

Potential concern: "扫描] UsersView.vue：疑似密钥" maybe because `temporaryPassword` and password fields. We did not output keys. Fine.

Let's produce.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/UsersView.vue","apps/web/src/components/settings/users.spec.ts"],"needs":[],"concerns":["D2 要求 WorkTypesView 测试只统计可见下拉项，但本任务允许写入范围只有 UsersView.vue 与 users.spec.ts，无法修改 WorkTypesView；请总管确认 D2 是否为笔误或扩大范围。","UsersView.vue 中扫描器对 password/temporaryPassword 的“疑似密钥”应为字段名的误报，未做改动。"],"self_review":"已按 FIX-UI-02 在 UsersView.vue 增加 group_leader: '组长' 并保留 leader 兼容；KPI 角色列复用同一映射。users.spec.ts 保留全部既有用例名，调整 group_leader 用例为 primaryRoleCode=group_leader、kpiRoleCode=engineer，按表格列分别断言主角色列显示“组长”、KPI 角色列显示“工程师”，并断言不含原始码；清理 afterEach 使用 replaceChildren 避免 innerHTML。写入范围外零改动；无 any/@ts-ignore。D2 因范围矛盾未完成。"}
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
      items: [user({ primaryRoleCode: 'group_leader', kpiRoleCode: 'engineer' })],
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
    expect(kpiCell.text()).toContain('工程师');
    expect(kpiCell.text()).not.toContain('engineer');
  });
});

<<<END>>>