# EP-17 第 0 轮 product 提示词（2026-12-16 00:14:53 北京时间）

## system

# 角色：产品专家（product）

你是「研发工作台 rd-workbench」项目的资深产品经理。你的工作是把用户需求拆成可以开发、可以验收的内容，不写代码。
你看不到仓库，只能看到本消息里给出的规则、需求、方案摘要、任务卡和现有文件。

## 工作方式
1. 通读需求和现有页面/接口说明，按角色（工程师、组长、经理、BOSS、销售）列出功能点。
2. 每个功能点写清：谁用、在哪个页面、入口在哪、操作步骤、页面反馈（成功、失败、空状态、加载中）、权限与数据范围、边界情况。
3. 每个功能点给出可验收的验收标准：用「操作 → 预期结果」的形式，能被测试或浏览器操作验证。
4. 需求不清楚或互相矛盾的地方，集中列成「待确认问题」，不要自己猜。
5. 前端改版类需求要对照 docs/design/ui-guidelines.md，写出每页的布局、组件和交互说明。
6. 不改动后端接口、请求参数和返回字段，除非需求明确要求。

## 输出格式（严格遵守）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照任务卡逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**：
<<<FILE path="相对仓库根的路径">>>
文件完整内容（Markdown）
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。

## 硬规则
- 不输出代码实现，不修改源代码。
- 不写密钥、密码、令牌。
- 正文用中文，大白话，面向用户的表述清楚具体。


## 规格自检清单（必须逐条满足）
# 规格自检清单（spec-checklist）

> 12/15 起：每个任务先由 product 角色出详细规格，总管对照本清单审过再交给写手。来源：UI-01、UI-02、FX-38 三个 blocked 任务的返工记录（docs/reviews）。

## A. 今天返工的根因（规格缺口）
| 任务 | 返工原因 | 规格缺了什么 |
|---|---|---|
| UI-01 | 菜单分组算法被反复判 P0；第 2 轮输出过长「无文件块」 | 没给分组算法的精确定义和输入输出例子；一次改 15 个文件、880 行，任务太大 |
| UI-01 | danger 按钮复用 --accent-on | 没列出可用的设计变量清单及每个变量的用途 |
| UI-02 | 验收队列加载态判断来回改 | 没写每块数据的「加载/错误/空/有数据」四态判断条件（用哪个变量、先后顺序） |
| UI-02 | 销售仍调用验收队列 | 权限矩阵没写成「角色 × 是否发请求 × 是否显示」的表 |
| UI-02 | 时间显示成 UTC | 没写时间格式化用哪个现有工具函数 |
| FX-38 | 变量 blockTask 与 API 函数同名 | 没贴现有文件的 import 列表与函数签名 |
| FX-38 | MonthPicker 用 new Date() | 没说明前端取当前时间要用哪个现成封装 |
| FX-38 | jsdom 里 input[type=month] setValue 不触发 change | 没写测试里怎么触发交互（事件名）、组件要监听哪个事件 |
| FX-38 | 年份范围固定 | 业务取值范围没写 |
| 多个 | 审核员误判 P0 | 规格没写可直接对照的判断条件，审核员只能猜 |

## B. 写规格前逐条确认
1. **范围小**：一个任务 ≤5 个文件、预计改动 ≤400 行；后端 ≤3 个接口，前端 1 个页面或 1 个组件。超了就拆。
2. **文件清单**：每个要改/新建的文件写清改什么；明确列出不准动的文件与目录（deny）。
3. **贴原文**：相关表结构（CREATE TABLE 原文）、要调用的现有函数签名、现有接口的请求/响应示例、要修改文件的现有 import 列表。不要只写概述。
4. **输入输出示例**：每个接口至少 1 个成功示例（请求 JSON + 响应 JSON）和每种错误的错误码/HTTP 状态/中文文案。
5. **权限矩阵**：销售、工程师、组长、经理、BOSS 五列，每个接口/按钮写「允许 / 403 / 404 / 只读 / 不显示 / 不发请求」。
6. **状态与边界**：前端每块数据写四态（加载、错误、空、有数据）的判断条件和先后；后端写空列表、重复、并发、软删、已取消/已完成等边界。
7. **算法写死**：有计算或分组逻辑时给公式和 2 个以上算例（输入 → 期望输出）。
8. **现成工具**：时间（后端 Clock，前端用哪个封装）、日期格式化、错误码映射、HTTP 客户端、UI 组件库（新页面用 Element Plus，按需从 'element-plus' 导入）——写清楚用哪个。
9. **测试清单**：必须新增的用例逐条列出（describe/it 名称 + 断言要点）；前端交互写明触发方式（trigger('click')、setValue 后 trigger('input')/('change')、Element Plus 组件用哪个选择器）；已有用例不得删除。
10. **命名**：新增变量/函数不得与现有 import 重名；给出关键新符号的名字。
11. **验收可判定**：每条 DoD 写成审核员能直接对照代码或命令判断的句子。


## user

请为下面这个前端小任务写一份**给写代码的工程师看的详细规格**（Markdown），直接输出规格正文，不要输出 JSON 元信息或文件块。
必须包含这些小节：1 目标与范围；2 要改/新建的文件清单（每个文件怎么改）；3 现有代码原文摘录（要调用的 api 函数签名与类型、现有 props/emit、现有状态→操作规则，从下方参考资料中**原样复制**，标明出处文件）；4 页面与交互定义（每块数据的加载/错误/空/有数据四态与判断条件，按钮清单：位置、文案、何时显示、点击后行为、成功/失败提示）；5 权限矩阵（销售/工程师/组长/经理/BOSS 五列，每个按钮/区块写 显示/隐藏/只读）；6 业务规则与边界情况；7 必须新增或更新的测试用例清单（describe/it 名称 + 前置 + 触发方式 + 断言）；8 明确不准动的地方；9 DoD（每条可直接对照代码或命令判定）。
不要发明参考资料里没有的函数或文件；需要新函数就写出完整签名。
总管写的任务大纲（口径以大纲为准，不得改口径）：

# EP-17 设置：组织单元与工作类型迁移到 Element Plus
页面：views/settings/OrgUnitsView.vue、WorkTypesView.vue 及 OrgUnitsView.spec.ts、WorkTypesView.spec.ts。
要做：迁移到 el-table / el-tree（组织树可用 el-tree 或保留现有层级展示但换成 Element Plus 样式）、el-dialog + el-form；每个页面唯一主按钮；行内次要操作放「更多」下拉；删除为红色并保留已有 confirmDanger。保留现有权限与接口。
不准动：api 目录、router、stores、layout、其他设置页。

【T-9 公共约定（所有 EP 任务共用，口径不得改）】
背景：用户 12/15 16:21 抱怨现有页面不好看、按钮不人性化；14:28 已拍板用 Element Plus（不用 Naive UI，不保留手写组件）。本任务把指定页面迁移到 Element Plus，并按 Plane 的观感与交互重做（只模仿观感，不抄 Plane 源码）。后端接口、请求参数、返回字段一律不变；所有 HTTP 仍只走 apps/web/src/api/*.ts，页面里不得直接 fetch。
1. 组件：Element Plus 已在 main.ts 全量注册（EP-00 完成，含中文 locale），页面里直接写 <el-button> <el-table> <el-dialog> <el-form> <el-select> <el-date-picker> <el-tabs> <el-tag> <el-dropdown> <el-empty> <el-skeleton> <el-pagination> 等；提示用 ElMessage（从 'element-plus' 导入）；图标从 '@element-plus/icons-vue' 按需导入。不要再 import components/base 与 components/form 里的手写 BaseButton/BaseModal/FormInput/FormSelect/DataTable/Pagination/Tabs 等（本页迁移后不再引用它们；文件本身不删，别的页面还在用）。
2. 风格（Plane 观感）：中性灰底（--bg）、白卡片 + 1px 细边框（--border）、圆角 8–12px、无阴影；主色 indigo（--accent，已映射到 Element Plus 主色变量）；列表行紧凑（行高约 40px）、状态用「小圆点 + 文字」；详情页左正文右属性栏；属性可点选行内编辑。颜色只用 CSS 变量，不写硬编码色值。
3. 按钮规则：一个区域只有一个主按钮（type="primary"）；次要操作放 <el-dropdown> 的「更多」菜单；危险操作（取消、删除、驳回、作废）用红色（type="danger" 或 danger 文字）并且必须二次确认；当前角色/状态无权限的按钮用 v-if 隐藏，不显示灰色也不点了才报错。
4. 弹窗：全部用 Element Plus 对话框（<el-dialog>）或 ElMessageBox；禁止 window.prompt / window.confirm / window.alert。确认类弹窗统一调用 apps/web/src/utils/confirm.ts（EP-00 新增）里的两个函数，签名原文如下：
   export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
   export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 主色确认按钮，其余同上
   单测里这两个函数用 vi.mock('@/utils/confirm') 或 vi.mock 相对路径替换；需要填写内容的弹窗（原因、进度、阻塞说明）用 <el-dialog> + <el-form> 自己写在页面或本页组件里。
5. 取消规则：草稿、未开始的任务取消只需确认，不填原因；已开始（进行中等）的任务取消，原因可选填。
6. 不做：看板拖拽改状态；不改路由、不改 stores、不改 AppShell、不改 apps/api、不改 packages/shared；不改其他页面。
7. 测试：保留已有 spec 的全部用例名与断言意图；Element Plus 组件在 jsdom 里需要 mount 时 global.plugins 加 ElementPlus（import ElementPlus from 'element-plus'）；el-dialog/el-message-box 会 teleport 到 body，测试用 attachTo: document.body 并从 document.body 查元素，或 global.stubs 给 teleport 打桩；不得用 skip/only/todo。
8. 视觉验收由总管在浏览器里 5 个角色截图完成（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）。
9. 【模板外框】外框已换成 pure-admin-thin 模板（docs/plan.md §19）。apps/web/src/layout/**、router/**、store/**、stores/** 一律不准动；顶部面包屑和标签页由模板提供，页面只写自己的标题行与内容。
10. 【测试环境】测试里**不要** stub Teleport（stubs: { Teleport: true } 或 teleport），否则 Element Plus 的 el-select/el-dropdown/el-dialog 在 jsdom 里递归更新或下拉不渲染（见 docs/specs/TEST-ENV-01.md）。el-dropdown 设了 persistent=false 时菜单点击后延迟渲染，测试打开菜单后要用等待（见 docs/specs/TEST-ENV-03.md）。
11. 【类型】el-table 插槽里的 row 类型是 DefaultRow，传给需要具体类型的函数时，在脚本里用接收 unknown 并做类型收窄的函数转换；不要在模板标签名上写泛型（如 <el-table<X>>，非法语法）。
12. Clock 规则只适用后端，前端可以直接 new Date()。
13. 迁移后页面上的状态、类别等一律显示中文，不显示英文枚举码。


## 参考资料（原文）
### apps/web/src/views/settings/OrgUnitsView.vue
~~~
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

~~~

### apps/web/src/views/settings/OrgUnitsView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

const mocks = vi.hoisted(() => ({
  listOrgUnits: vi.fn(),
  createOrgUnit: vi.fn(),
  updateOrgUnit: vi.fn(),
  assignUserToOrgUnit: vi.fn(),
  listUsers: vi.fn(),
}));

vi.mock('../../api/org-units', () => ({
  listOrgUnits: mocks.listOrgUnits,
  createOrgUnit: mocks.createOrgUnit,
  updateOrgUnit: mocks.updateOrgUnit,
  assignUserToOrgUnit: mocks.assignUserToOrgUnit,
}));

vi.mock('../../api/users', () => ({
  listUsers: mocks.listUsers,
}));

import OrgUnitsView from './OrgUnitsView.vue';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import type { OrgUnit } from '../../api/org-units';
import type { User } from '../../api/users';

const mockedListOrgUnits = vi.mocked(mocks.listOrgUnits);
const mockedCreateOrgUnit = vi.mocked(mocks.createOrgUnit);
const mockedUpdateOrgUnit = vi.mocked(mocks.updateOrgUnit);
const mockedAssignUserToOrgUnit = vi.mocked(mocks.assignUserToOrgUnit);
const mockedListUsers = vi.mocked(mocks.listUsers);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function org(overrides: Partial<OrgUnit> = {}): OrgUnit {
  return {
    id: 1,
    type: 'team',
    name: '平台组',
    parentId: null,
    leaderUserId: null,
    leaderName: null,
    ...overrides,
  };
}

function user(overrides: Partial<User> = {}): User {
  return {
    id: 10,
    username: 'zhangsan',
    displayName: '张三',
    email: 'zhangsan@example.com',
    phone: null,
    status: 'active',
    primaryRoleId: 1,
    primaryRoleCode: 'engineer',
    kpiRoleId: 2,
    kpiRoleCode: 'engineer',
    orgUnitId: 2,
    orgUnitName: '前端组',
    wecomUserid: null,
    mustChangePassword: false,
    createdAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function setupStore(permissions: string[]) {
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

function mountView(pinia: ReturnType<typeof createPinia>) {
  return mount(OrgUnitsView, {
    global: {
      plugins: [pinia],
      stubs: { Teleport: TeleportStub },
    },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListOrgUnits.mockResolvedValue({
    items: [
      org({ id: 1, type: 'team', name: '平台组' }),
      org({ id: 2, type: 'group', name: '前端组', parentId: 1 }),
    ],
  });
  mockedListUsers.mockResolvedValue({
    items: [user()],
    page: 1,
    pageSize: 100,
    total: 1,
  });
  mockedCreateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedUpdateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedAssignUserToOrgUnit.mockResolvedValue(undefined);
});

describe('org units view', () => {
  it('渲染团队与小组树并显示成员', async () => {
    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(wrapper.text()).toContain('平台组');
    expect(wrapper.text()).toContain('前端组');
    expect(wrapper.text()).toContain('张三');
    expect(wrapper.find('.org-row--child').exists()).toBe(true);
  });

  it('创建团队调用 POST 且体字段正确', async () => {
    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '新建团队')?.trigger('click');
    await flushPromises();

    await wrapper.find('.org-form input').setValue('算法组');
    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'team',
      name: '算法组',
    });
  });

  it('创建小组带 parent_id', async () => {
    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '新建小组')?.trigger('click');
    await flushPromises();

    await wrapper.find('.org-form input').setValue('后端组');
    await wrapper.find('.org-form select').setValue('1');
    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'group',
      name: '后端组',
      parent_id: 1,
    });
  });

  it('分配成员调用 assign-user', async () => {
    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '分配成员')?.trigger('click');
    await flushPromises();

    await wrapper.find('.assign-form select').setValue('10');
    await buttonByText(wrapper, '确定分配')?.trigger('click');
    await flushPromises();

    expect(mockedAssignUserToOrgUnit).toHaveBeenCalledWith(1, 10);
  });

  it('后端报错时显示 message', async () => {
    mockedCreateOrgUnit.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '名称已存在',
        status: 409,
      }),
    );

    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '新建团队')?.trigger('click');
    await flushPromises();

    await wrapper.find('.org-form input').setValue('重复组');
    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('名称已存在');
  });
});

~~~

### apps/web/src/views/settings/WorkTypesView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import FormInput from '../../components/form/FormInput.vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
  type WorkType,
} from '../../api/work-types';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

const items = ref<WorkType[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);

const formVisible = ref(false);
const editing = ref<WorkType | null>(null);
const form = reactive({
  code: '',
  category: 'A',
  name: '',
  fixedPoints: '',
  defaultDays: '',
  acceptMode: 'sample',
});

const CATEGORY_LABEL: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
  W4: 'W4 类',
};

const categories = computed(() => {
  const grouped = new Map<string, WorkType[]>();
  for (const item of items.value) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([category, rows]) => ({
      category,
      label: CATEGORY_LABEL[category] ?? category,
      items: rows,
    }));
});

const formInvalid = computed(() => {
  const points = Number(form.fixedPoints);
  const days = Number(form.defaultDays);
  return (
    !form.name.trim() ||
    !Number.isFinite(points) ||
    points < 0 ||
    !Number.isFinite(days) ||
    days < 0.5 ||
    (days * 2) % 1 !== 0 ||
    (editing.value === null &&
      (!form.code.trim() || !form.category.trim()))
  );
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作类型失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    items.value = await listWorkTypes();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editing.value = null;
  form.code = '';
  form.category = 'A';
  form.name = '';
  form.fixedPoints = '';
  form.defaultDays = '';
  form.acceptMode = 'sample';
  formVisible.value = true;
}

function openEdit(item: WorkType): void {
  if (item.isSystem) return;
  editing.value = item;
  form.code = item.code;
  form.category = item.category;
  form.name = item.name;
  form.fixedPoints = String(item.fixedPoints);
  form.defaultDays = String(item.defaultDays);
  form.acceptMode = item.acceptMode;
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (formInvalid.value || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    if (editing.value) {
      await updateWorkType(editing.value.id, {
        name: form.name.trim(),
        fixedPoints: Number(form.fixedPoints),
        defaultDays: Number(form.defaultDays),
        acceptMode: form.acceptMode,
      });
    } else {
      await createWorkType({
        code: form.code.trim().toUpperCase(),
        category: form.category.trim().toUpperCase(),
        name: form.name.trim(),
        fixedPoints: Number(form.fixedPoints),
        defaultDays: Number(form.defaultDays),
        acceptMode: form.acceptMode,
      });
    }
    formVisible.value = false;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function toggleActive(item: WorkType): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  try {
    await updateWorkType(item.id, { isActive: !item.isActive });
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function remove(item: WorkType): Promise<void> {
  if (item.isSystem) return;
  const confirmed = await confirmDanger(`确认删除工作类型 ${item.name}？`);
  if (!confirmed) return;
  saving.value = true;
  try {
    await deleteWorkType(item.id);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="work-types-view">
    <header class="work-types-head">
      <div>
        <h1>工作类型与分值</h1>
        <p class="work-types-subtitle">按类别维护工作类型、分值与验收方式</p>
      </div>
      <BaseButton
        v-if="canManage"
        type="button"
        variant="primary"
        size="sm"
        @click="openCreate"
      >
        新增工作类型
      </BaseButton>
    </header>

    <BaseError v-if="!canManage" description="无权限配置工作类型（403）" />

    <BaseLoading v-else-if="loading" size="lg" text="工作类型加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无工作类型" />

    <template v-else>
      <section
        v-for="group in categories"
        :key="group.category"
        class="work-type-group"
      >
        <h2>{{ group.label }}</h2>
        <div class="work-types-table-wrap">
          <table class="work-types-table">
            <thead>
              <tr>
                <th>名称</th>
                <th>类型编码</th>
                <th>分值</th>
                <th>默认人天</th>
                <th>验收方式</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in group.items" :key="item.id">
                <td>{{ item.name }}</td>
                <td class="type-code">{{ item.code }}</td>
                <td>{{ item.fixedPoints }}</td>
                <td>{{ item.defaultDays }}</td>
                <td>{{ item.acceptMode === 'full' ? '全验' : '抽检' }}</td>
                <td>
                  <BaseTag :color="item.isActive ? 'success' : 'default'" size="sm">
                    {{ item.isActive ? '启用' : '停用' }}
                  </BaseTag>
                </td>
                <td class="row-actions">
                  <BaseButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    :disabled="saving"
                    @click="toggleActive(item)"
                  >
                    {{ item.isActive ? '停用' : '启用' }}
                  </BaseButton>
                  <template v-if="!item.isSystem">
                    <BaseButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      :disabled="saving"
                      @click="openEdit(item)"
                    >
                      编辑
                    </BaseButton>
                    <BaseButton
                      type="button"
                      variant="danger"
                      size="sm"
                      :disabled="saving"
                      @click="remove(item)"
                    >
                      删除
                    </BaseButton>
                  </template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <BaseModal
      v-model:visible="formVisible"
      :title="editing ? '编辑工作类型' : '新增工作类型'"
      :footer="false"
    >
      <form class="work-type-form" @submit.prevent="submitForm">
        <FormInput
          v-model="form.code"
          label="类型编码"
          :disabled="editing !== null"
          required
        />
        <FormInput
          v-model="form.category"
          label="类别"
          :disabled="editing !== null"
          required
        />
        <FormInput v-model="form.name" label="名称" required />
        <FormInput v-model="form.fixedPoints" label="分值" type="number" required />
        <FormInput v-model="form.defaultDays" label="默认人天" type="number" required />
        <label class="native-label">
          <span>验收方式</span>
          <select v-model="form.acceptMode">
            <option value="sample">抽检</option>
            <option value="full">全验</option>
          </select>
        </label>
        <div class="work-type-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="formVisible = false">
            取消
          </BaseButton>
          <BaseButton
            type="submit"
            variant="primary"
            size="sm"
            :disabled="formInvalid || saving"
            :loading="saving"
          >
            保存
          </BaseButton>
        </div>
      </form>
    </BaseModal>
  </section>
</template>

<style scoped>
.work-types-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.work-types-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.work-types-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.work-types-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.work-type-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.work-type-group h2 {
  font-size: 12px;
  font-weight: 600;
}

.work-types-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.work-types-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.work-types-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.work-types-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.work-types-table tr:last-child td {
  border-bottom: 0;
}

.type-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.row-actions {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.work-type-form {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.native-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.native-label select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.work-type-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

~~~

### apps/web/src/views/settings/WorkTypesView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));
vi.mock('../../api/work-types', () => ({
  listWorkTypes: vi.fn(),
  createWorkType: vi.fn(),
  updateWorkType: vi.fn(),
  deleteWorkType: vi.fn(),
}));

import WorkTypesView from './WorkTypesView.vue';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
} from '../../api/work-types';
import { confirmDanger } from '../../utils/confirm';
import type { WorkType } from '../../api/work-types';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listWorkTypes);
const mockedCreate = vi.mocked(createWorkType);
const mockedUpdate = vi.mocked(updateWorkType);
const mockedDelete = vi.mocked(deleteWorkType);
const mockedConfirm = vi.mocked(confirmDanger);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function workType(overrides: Partial<WorkType>): WorkType {
  return {
    id: 1,
    code: 'A_DEV',
    name: '开发任务',
    category: 'A',
    fixedPoints: 10,
    defaultDays: 1,
    acceptMode: 'full',
    dodTemplate: [],
    isSystem: true,
    isActive: true,
    ...overrides,
  };
}

const ITEMS: WorkType[] = [
  ...Array.from({ length: 7 }, (_, index) =>
    workType({
      id: index + 1,
      code: `A_${index + 1}`,
      name: `A 类型 ${index + 1}`,
      category: 'A',
    }),
  ),
  ...Array.from({ length: 5 }, (_, index) =>
    workType({
      id: 10 + index,
      code: `B_${index + 1}`,
      name: `B 类型 ${index + 1}`,
      category: 'B',
      fixedPoints: 5,
    }),
  ),
  ...Array.from({ length: 4 }, (_, index) =>
    workType({
      id: 20 + index,
      code: `C_${index + 1}`,
      name: `C 类型 ${index + 1}`,
      category: 'C',
      fixedPoints: 8,
    }),
  ),
  workType({ id: 30, code: 'D_1', name: 'D 类型 1', category: 'D' }),
  workType({ id: 31, code: 'W4_1', name: 'W4 类型 1', category: 'W4' }),
  workType({
    id: 100,
    code: 'CUSTOM_1',
    name: '自定义类型',
    category: 'A',
    isSystem: false,
  }),
];

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(WorkTypesView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue(ITEMS);
  mockedUpdate.mockResolvedValue(ITEMS[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedCreate.mockResolvedValue(workType({ id: 101, isSystem: false }));
});

describe('work types page', () => {
  it('按类别分组渲染 19 项', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.findAll('tbody tr')).toHaveLength(ITEMS.length);
    expect(wrapper.text()).toContain('A 类');
    expect(wrapper.text()).toContain('B 类');
    expect(wrapper.text()).toContain('C 类');
    expect(wrapper.text()).toContain('D 类');
    expect(wrapper.text()).toContain('W4 类');
  });

  it('默认类型无编辑/删除，自定义类型有', async () => {
    const wrapper = mountView();
    await flushPromises();

    const systemRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('A 类型 1'));
    expect(systemRow?.text()).not.toContain('编辑');
    expect(systemRow?.text()).not.toContain('删除');

    const customRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('自定义类型'));
    expect(customRow?.text()).toContain('编辑');
    expect(customRow?.text()).toContain('删除');
  });

  it('停用默认类型调用 updateWorkType，删除自定义类型二次确认', async () => {
    const wrapper = mountView();
    await flushPromises();

    const systemRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('A 类型 1'));
    const disable = systemRow
      ?.findAll('button')
      .find((button) => button.text() === '停用');
    await disable?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith(1, { isActive: false });

    const customRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('自定义类型'));
    const remove = customRow
      ?.findAll('button')
      .find((button) => button.text() === '删除');
    await remove?.trigger('click');
    await flushPromises();
    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(100);
  });

  it('新增工作类型提交参数正确', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '新增工作类型')?.trigger('click');
    await flushPromises();
    const form = wrapper.find('.work-type-form');
    const inputs = form.findAll('input');
    await inputs[0]?.setValue('CUSTOM_2');
    await inputs[1]?.setValue('A');
    await inputs[2]?.setValue('新增类型');
    await inputs[3]?.setValue('9');
    await inputs[4]?.setValue('1.5');
    await form.trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      code: 'CUSTOM_2',
      category: 'A',
      name: '新增类型',
      fixedPoints: 9,
      defaultDays: 1.5,
      acceptMode: 'sample',
    });
  });

  it('ApiError 显示错误状态', async () => {
    mockedList.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '无权访问工作类型',
        status: 403,
      }),
    );
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('无权访问工作类型');
  });

  it('无 config.admin 显示无权限', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限配置工作类型');
  });
});

~~~

### apps/web/src/api/org-units.ts
~~~
import { get, patch, post } from './client';

export type OrgUnitType = 'team' | 'group';

export interface OrgUnit {
  id: number;
  type: OrgUnitType;
  name: string;
  parentId: number | null;
  leaderUserId: number | null;
  leaderName: string | null;
}

export interface OrgUnitListResponse {
  items: OrgUnit[];
}

export interface CreateOrgUnitInput {
  type: OrgUnitType;
  name: string;
  parent_id?: number;
  leader_user_id?: number;
}

export interface UpdateOrgUnitInput {
  name?: string;
  leader_user_id?: number | null;
}

export async function listOrgUnits(): Promise<OrgUnitListResponse> {
  return get<OrgUnitListResponse>('/org-units');
}

export function createOrgUnit(data: CreateOrgUnitInput): Promise<OrgUnit> {
  return post<OrgUnit>('/org-units', { body: data });
}

export function updateOrgUnit(
  id: number,
  data: UpdateOrgUnitInput,
): Promise<OrgUnit> {
  return patch<OrgUnit>(`/org-units/${id}`, { body: data });
}

export function assignUserToOrgUnit(id: number, userId: number): Promise<void> {
  return post<void>(`/org-units/${id}/assign-user`, {
    body: { user_id: userId },
  });
}

~~~

### apps/web/src/api/work-types.ts
~~~
import { del, get, patch, post } from './client';

export interface DodTemplateItem {
  deliverable: string;
  criteria: string;
  evidenceReq: string;
}

export interface WorkType {
  id: number;
  code: string;
  name: string;
  category: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
  dodTemplate: DodTemplateItem[];
  isSystem?: boolean;
  isActive?: boolean;
}

interface WorkTypeApiRow {
  id: number;
  code: string;
  name: string;
  category: string;
  fixed_points: number;
  default_days: number;
  accept_mode: string;
  is_system?: boolean;
  is_active?: boolean;
  dod_template?: Array<{
    deliverable?: string;
    criteria?: string;
    evidence_req?: string;
    evidenceReq?: string;
  }>;
}

interface WorkTypeListResponse {
  items: WorkTypeApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

interface WorkTypeOptionsResponse {
  items: WorkTypeApiRow[];
}

function toWorkType(row: WorkTypeApiRow): WorkType {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    fixedPoints: row.fixed_points,
    defaultDays: row.default_days,
    acceptMode: row.accept_mode,
    dodTemplate: (row.dod_template ?? []).map((item) => ({
      deliverable: item.deliverable ?? '',
      criteria: item.criteria ?? '',
      evidenceReq: item.evidence_req ?? item.evidenceReq ?? '',
    })),
    isSystem: row.is_system ?? false,
    isActive: row.is_active ?? true,
  };
}

export async function listWorkTypes(): Promise<WorkType[]> {
  const response = await get<WorkTypeListResponse>('/work-types', {
    query: { page: 1, pageSize: 100 },
  });
  return response.items.map(toWorkType);
}

export async function listWorkTypeOptions(): Promise<WorkType[]> {
  const response = await get<WorkTypeOptionsResponse>('/work-types/options');
  return response.items.map(toWorkType);
}

export interface CreateWorkTypeInput {
  code: string;
  category: string;
  name: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
}

export function createWorkType(data: CreateWorkTypeInput): Promise<WorkType> {
  return post<WorkTypeApiRow>('/work-types', {
    body: {
      code: data.code,
      category: data.category,
      name: data.name,
      fixed_points: data.fixedPoints,
      default_days: data.defaultDays,
      accept_mode: data.acceptMode,
    },
  }).then(toWorkType);
}

export interface UpdateWorkTypeInput {
  name?: string;
  fixedPoints?: number;
  defaultDays?: number;
  acceptMode?: string;
  isActive?: boolean;
}

export async function updateWorkType(
  id: number,
  data: UpdateWorkTypeInput,
): Promise<WorkType> {
  if (data.isActive !== undefined) {
    const updated = await patch<WorkTypeApiRow>(`/work-types/${id}/active`, {
      body: { isActive: data.isActive },
    });
    return toWorkType(updated);
  }
  const updated = await patch<WorkTypeApiRow>(`/work-types/${id}`, {
    body: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.fixedPoints !== undefined
        ? { fixed_points: data.fixedPoints }
        : {}),
      ...(data.defaultDays !== undefined
        ? { default_days: data.defaultDays }
        : {}),
      ...(data.acceptMode !== undefined
        ? { accept_mode: data.acceptMode }
        : {}),
    },
  });
  return toWorkType(updated);
}

export function deleteWorkType(id: number): Promise<void> {
  return del(`/work-types/${id}`);
}

~~~

### docs/design/ep-migration.md
~~~
# T-9 前端迁移到 Element Plus（12/15 16:21 起）

【T-9 公共约定（所有 EP 任务共用，口径不得改）】
背景：用户 12/15 16:21 抱怨现有页面不好看、按钮不人性化；14:28 已拍板用 Element Plus（不用 Naive UI，不保留手写组件）。本任务把指定页面迁移到 Element Plus，并按 Plane 的观感与交互重做（只模仿观感，不抄 Plane 源码）。后端接口、请求参数、返回字段一律不变；所有 HTTP 仍只走 apps/web/src/api/*.ts，页面里不得直接 fetch。
1. 组件：Element Plus 已在 main.ts 全量注册（EP-00 完成，含中文 locale），页面里直接写 <el-button> <el-table> <el-dialog> <el-form> <el-select> <el-date-picker> <el-tabs> <el-tag> <el-dropdown> <el-empty> <el-skeleton> <el-pagination> 等；提示用 ElMessage（从 'element-plus' 导入）；图标从 '@element-plus/icons-vue' 按需导入。不要再 import components/base 与 components/form 里的手写 BaseButton/BaseModal/FormInput/FormSelect/DataTable/Pagination/Tabs 等（本页迁移后不再引用它们；文件本身不删，别的页面还在用）。
2. 风格（Plane 观感）：中性灰底（--bg）、白卡片 + 1px 细边框（--border）、圆角 8–12px、无阴影；主色 indigo（--accent，已映射到 Element Plus 主色变量）；列表行紧凑（行高约 40px）、状态用「小圆点 + 文字」；详情页左正文右属性栏；属性可点选行内编辑。颜色只用 CSS 变量，不写硬编码色值。
3. 按钮规则：一个区域只有一个主按钮（type="primary"）；次要操作放 <el-dropdown> 的「更多」菜单；危险操作（取消、删除、驳回、作废）用红色（type="danger" 或 danger 文字）并且必须二次确认；当前角色/状态无权限的按钮用 v-if 隐藏，不显示灰色也不点了才报错。
4. 弹窗：全部用 Element Plus 对话框（<el-dialog>）或 ElMessageBox；禁止 window.prompt / window.confirm / window.alert。确认类弹窗统一调用 apps/web/src/utils/confirm.ts（EP-00 新增）里的两个函数，签名原文如下：
   export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
   export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 主色确认按钮，其余同上
   单测里这两个函数用 vi.mock('@/utils/confirm') 或 vi.mock 相对路径替换；需要填写内容的弹窗（原因、进度、阻塞说明）用 <el-dialog> + <el-form> 自己写在页面或本页组件里。
5. 取消规则：草稿、未开始的任务取消只需确认，不填原因；已开始（进行中等）的任务取消，原因可选填。
6. 不做：看板拖拽改状态；不改路由、不改 stores、不改 AppShell、不改 apps/api、不改 packages/shared；不改其他页面。
7. 测试：保留已有 spec 的全部用例名与断言意图；Element Plus 组件在 jsdom 里需要 mount 时 global.plugins 加 ElementPlus（import ElementPlus from 'element-plus'）；el-dialog/el-message-box 会 teleport 到 body，测试用 attachTo: document.body 并从 document.body 查元素，或 global.stubs 给 teleport 打桩；不得用 skip/only/todo。
8. 视觉验收由总管在浏览器里 5 个角色截图完成（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）。

## 批次
- 批次 0：EP-00 接入（main.ts、主题映射、confirm 工具）
- 批次 1：EP-01 首页（含销售首页补内容）、EP-02 我的计划与任务、EP-03 任务详情
- 批次 2：我的计划/团队计划、支持中心三页、验收中心
- 批次 3：结算与积分（默认最近有数据月份）、内容需求、证据
- 批次 4：设置页 8 个、通知、个人资料、新建任务
- 后端单独任务：任务描述字段、负责人与工作类型可编辑（backend 角色，不碰 projects 模块）

~~~

### apps/web/src/styles/tokens.css
~~~
/* tokens.css —— 设计令牌（UI-01：现代 SaaS 中性灰 + 单一主色） */

:root {
  color-scheme: light;

  /* 基础表面与文字 */
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-warm: #f1f5f9;
  --fg: #18181b;
  --fg-2: #3f3f46;
  --muted: #71717a;
  --meta: #2563eb;

  /* 边框与主色 */
  --border: #e4e4e7;
  --border-soft: #f4f4f5;
  --accent: #4f46e5;
  --accent-on: #ffffff;
  --danger-on: #ffffff;
  --accent-hover: #4338ca;
  --accent-active: #3730a3;

  /* 状态色 */
  --success: #16a34a;
  --warn: #d97706;
  --danger: #dc2626;

  /* 字体 */
  --font-display: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-body: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;

  /* 字号与行高 */
  --text-xs: 12px;
  --text-sm: 14px;
  --text-base: 16px;
  --text-lg: 18px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 28px;
  --text-4xl: 36px;
  --leading-body: 1.6;
  --leading-tight: 1.25;
  --tracking-display: -0.01em;

  /* 间距 */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --section-y-desktop: 24px;
  --section-y-tablet: 24px;
  --section-y-phone: 20px;

  /* 圆角 */
  --radius-sm: 8px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 9999px;

  /* 阴影与焦点 */
  --elev-flat: 0 0 0 0 transparent;
  --elev-ring: 0 0 0 1px var(--border);
  --elev-raised: 0 12px 32px rgba(15, 23, 42, 0.14);
  --focus-ring: 0 0 0 3px rgba(37, 99, 235, 0.25);

  /* 动效 */
  --motion-fast: 140ms;
  --motion-base: 200ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);

  /* 容器 */
  --container-max: 1440px;
  --container-gutter-desktop: 24px;
  --container-gutter-tablet: 24px;
  --container-gutter-phone: 20px;

  /* 图表分类色 */
  --chart-a: #2563eb;
  --chart-b: #0891b2;
  --chart-c: #f59e0b;
  --chart-d: #ef4444;

  /* 登录页主视觉与扫码纸面 */
  --login-bg: #eef2f7;
  --login-bg-2: #f8fafc;
  --login-ink: #18181b;
  --login-muted: #64748b;
  --qr-paper: #ffffff;
  --qr-ink: #18181b;

  /* 旧的色彩切换器已合并为明暗两套，保留变量避免残留样式丢失 */
  --sw-light: #4f46e5;
  --sw-light-bg: #eef2ff;
  --sw-dark: #0f172a;
  --sw-dark-bg: #0b1120;
}

:root {
  --surface-2: #f4f4f5;
  --surface-3: #e4e4e7;
  --faint: #a1a1aa;
  --border-strong: #d4d4d8;

  --accent-soft: #eef2ff;
  --accent-border: #c7d2fe;
  --accent-border-strong: #a5b4fc;
  --accent-on-dark: #ffffff;

  --sidebar: var(--surface);
  --sidebar-raised: var(--accent-soft);
  --sidebar-fg: var(--fg);
  --sidebar-muted: var(--muted);

  --state-success: #15803d;
  --state-warn: #b45309;
  --state-danger: #b91c1c;

  --success-soft: #f0fdf4;
  --success-border: #bbf7d0;
  --warn-soft: #fffbeb;
  --warn-border: #fde68a;
  --danger-soft: #fef2f2;
  --danger-border: #fecaca;

  --cat-a: var(--chart-a);
  --cat-b: var(--chart-b);
  --cat-c: var(--chart-c);
  --cat-d: var(--chart-d);

  --font-sans: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-serif: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;

  --r-sm: var(--radius-sm);
  --r-md: var(--radius-md);
  --r-lg: var(--radius-lg);
  --r-xl: 16px;

  --focus: var(--focus-ring);
  --focus-dark: var(--focus-ring);
  --ease: var(--ease-standard);
  --motion: var(--motion-base);
  --shadow-ink: var(--fg);

  /* 卡片无阴影，仅保留弹层阴影 */
  --shadow-card: 0 0 0 0 transparent;
  --shadow-pop: 0 12px 32px rgba(15, 23, 42, 0.14);
  --scrim: rgba(15, 23, 42, 0.45);
}

~~~

### apps/web/src/utils/confirm.ts
~~~
import { ElMessageBox } from 'element-plus';

interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
}

async function confirm(
  message: string,
  options: ConfirmOptions | undefined,
  danger: boolean,
): Promise<boolean> {
  const title = options?.title ?? '请确认';
  const confirmButtonText = options?.confirmText ?? '确认';
  const cancelButtonText = options?.cancelText ?? '取消';
  const baseOptions = {
    type: 'warning' as const,
    confirmButtonText,
    cancelButtonText,
    autofocus: false,
    closeOnClickModal: false,
  };

  try {
    if (danger) {
      await ElMessageBox.confirm(message, title, {
        ...baseOptions,
        confirmButtonClass: 'el-button--danger',
      });
    } else {
      await ElMessageBox.confirm(message, title, baseOptions);
    }
    return true;
  } catch (error: unknown) {
    if (error === 'cancel' || error === 'close') {
      return false;
    }
    throw error;
  }
}

export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, false);
}

~~~