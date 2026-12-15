# EP-14 第 0 轮 product 提示词（2026-12-16 00:14:42 北京时间）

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

# EP-14 个人中心迁移到 Element Plus
页面：views/ProfileView.vue 与 ProfileView.spec.ts。
要做：个人资料用 el-descriptions 或 el-form 只读展示，编辑资料用 el-dialog + el-form 或行内编辑；修改密码用 el-form + el-input(type=password, show-password)；通知偏好用 el-switch/el-checkbox/el-time-picker。每个卡片区域最多一个主按钮（「保存」）。保留现有校验和接口。
不准动：api 目录、router、stores、layout。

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
### apps/web/src/views/ProfileView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../components/base/BaseButton.vue';
import BaseCard from '../components/base/BaseCard.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import FormInput from '../components/form/FormInput.vue';
import { ApiError } from '../api/client';
import {
  changePassword,
  getProfile,
  updateNotificationPrefs,
  updateProfile,
  type NotificationPrefs,
  type ProfileInfo,
} from '../api/profile';

const profile = ref<ProfileInfo | null>(null);
const loading = ref(true);
const error = ref('');

const editing = ref(false);
const saving = ref(false);
const profileNotice = ref('');
const form = reactive({ displayName: '', email: '', phone: '' });

const oldPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const changingPassword = ref(false);
const passwordNotice = ref('');

const prefs = reactive<NotificationPrefs>({
  quietHoursEnabled: false,
  quietStart: null,
  quietEnd: null,
  channels: { inApp: true, wecom: false },
});
const prefsSaving = ref(false);
const prefsNotice = ref('');

const strength = computed(() => {
  const value = newPassword.value;
  if (value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)) {
    return '强';
  }
  if (value.length >= 8) {
    return '弱';
  }
  return '中';
});
const passwordMismatch = computed(
  () => confirmPassword.value.length > 0 && confirmPassword.value !== newPassword.value,
);
const canChangePassword = computed(
  () =>
    oldPassword.value.length > 0 &&
    newPassword.value.length >= 8 &&
    confirmPassword.value === newPassword.value &&
    !changingPassword.value,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const data = await getProfile();
    profile.value = data;
    form.displayName = data.displayName;
    form.email = data.email ?? '';
    form.phone = data.phone ?? '';
    Object.assign(prefs, data.notificationPrefs);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function startEdit(): void {
  if (!profile.value) return;
  form.displayName = profile.value.displayName;
  form.email = profile.value.email ?? '';
  form.phone = profile.value.phone ?? '';
  editing.value = true;
  profileNotice.value = '';
}

async function saveProfile(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  profileNotice.value = '';
  try {
    const updated = await updateProfile({
      displayName: form.displayName,
      email: form.email || undefined,
      phone: form.phone || undefined,
    });
    profile.value = updated;
    editing.value = false;
    profileNotice.value = '保存成功';
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function submitPassword(): Promise<void> {
  if (!canChangePassword.value) return;
  changingPassword.value = true;
  passwordNotice.value = '';
  try {
    await changePassword({
      oldPassword: oldPassword.value,
      newPassword: newPassword.value,
    });
    oldPassword.value = '';
    newPassword.value = '';
    confirmPassword.value = '';
    passwordNotice.value = '密码已修改，请重新登录';
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    changingPassword.value = false;
  }
}

async function savePrefs(): Promise<void> {
  if (prefsSaving.value) return;
  prefsSaving.value = true;
  prefsNotice.value = '';
  try {
    const saved = await updateNotificationPrefs({
      quietHoursEnabled: prefs.quietHoursEnabled,
      quietStart: prefs.quietStart,
      quietEnd: prefs.quietEnd,
      channels: { inApp: true, wecom: prefs.channels.wecom },
    });
    Object.assign(prefs, saved);
    prefsNotice.value = '偏好已保存';
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    prefsSaving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="profile-view">
    <header class="profile-head">
      <h1>个人中心</h1>
      <p class="profile-subtitle">资料、密码与通知偏好</p>
    </header>

    <BaseLoading v-if="loading" size="lg" text="个人资料加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!profile" description="暂无个人资料" />

    <template v-else>
      <BaseCard title="个人资料">
        <dl class="profile-grid">
          <div><dt>用户名</dt><dd>{{ profile.username }}</dd></div>
          <div><dt>姓名</dt><dd>{{ profile.displayName }}</dd></div>
          <div><dt>邮箱</dt><dd>{{ profile.email ?? '—' }}</dd></div>
          <div><dt>电话</dt><dd>{{ profile.phone ?? '—' }}</dd></div>
          <div><dt>主角色 ID</dt><dd>{{ profile.primaryRoleId ?? '—' }}</dd></div>
          <div><dt>KPI 角色 ID</dt><dd>{{ profile.kpiRoleId ?? '—' }}</dd></div>
          <div><dt>组织 ID</dt><dd>{{ profile.orgUnitId ?? '—' }}</dd></div>
          <div><dt>企微账号</dt><dd>{{ profile.wecomUserid ?? '—' }}</dd></div>
        </dl>

        <div v-if="editing" class="profile-edit">
          <FormInput v-model="form.displayName" label="姓名" />
          <FormInput v-model="form.email" label="邮箱" type="email" />
          <FormInput v-model="form.phone" label="电话" />
          <div class="profile-actions">
            <BaseButton type="button" variant="secondary" size="sm" @click="editing = false">
              取消
            </BaseButton>
            <BaseButton
              type="button"
              variant="primary"
              size="sm"
              :loading="saving"
              @click="saveProfile"
            >
              保存
            </BaseButton>
          </div>
        </div>
        <div v-else class="profile-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="startEdit">
            编辑资料
          </BaseButton>
        </div>
        <p v-if="profileNotice" class="profile-notice">{{ profileNotice }}</p>
      </BaseCard>

      <BaseCard title="修改密码">
        <div class="password-grid">
          <FormInput v-model="oldPassword" label="旧密码" type="password" />
          <FormInput v-model="newPassword" label="新密码" type="password" />
          <FormInput v-model="confirmPassword" label="确认新密码" type="password" />
        </div>
        <p class="password-strength">密码强度：{{ strength }}</p>
        <p v-if="passwordMismatch" class="profile-error" role="alert">
          两次输入的新密码不一致
        </p>
        <div class="profile-actions">
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :disabled="!canChangePassword"
            :loading="changingPassword"
            @click="submitPassword"
          >
            修改密码
          </BaseButton>
        </div>
        <p v-if="passwordNotice" class="profile-notice">{{ passwordNotice }}</p>
      </BaseCard>

      <BaseCard title="通知偏好">
        <label class="prefs-checkbox">
          <input v-model="prefs.quietHoursEnabled" type="checkbox" />
          <span>开启免打扰</span>
        </label>
        <div class="prefs-times">
          <label>
            <span>开始</span>
            <input
              v-model="prefs.quietStart"
              type="time"
              :disabled="!prefs.quietHoursEnabled"
            />
          </label>
          <label>
            <span>结束</span>
            <input
              v-model="prefs.quietEnd"
              type="time"
              :disabled="!prefs.quietHoursEnabled"
            />
          </label>
        </div>
        <div class="prefs-channels">
          <label class="prefs-checkbox">
            <input type="checkbox" checked disabled />
            <span>站内通知</span>
          </label>
          <label class="prefs-checkbox prefs-checkbox--disabled">
            <input v-model="prefs.channels.wecom" type="checkbox" disabled />
            <span>企微渠道（未启用）</span>
          </label>
        </div>
        <div class="profile-actions">
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :loading="prefsSaving"
            @click="savePrefs"
          >
            保存偏好
          </BaseButton>
        </div>
        <p v-if="prefsNotice" class="profile-notice">{{ prefsNotice }}</p>
      </BaseCard>
    </template>
  </section>
</template>

<style scoped>
.profile-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.profile-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.profile-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.profile-grid dt {
  font-size: 10px;
  color: var(--muted);
}

.profile-grid dd {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--fg);
}

.profile-edit,
.password-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
  margin-top: 10px;
}

.profile-actions {
  display: flex;
  justify-content: flex-end;
  gap: 7px;
  margin-top: 9px;
}

.profile-notice {
  margin-top: 7px;
  font-size: 10.5px;
  color: var(--state-success);
}

.profile-error {
  margin-top: 6px;
  font-size: 10.5px;
  color: var(--state-danger);
}

.password-strength {
  margin-top: 7px;
  font-size: 10.5px;
  color: var(--muted);
}

.prefs-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--fg-2);
}

.prefs-checkbox--disabled {
  color: var(--faint);
}

.prefs-times {
  display: flex;
  gap: 12px;
  margin-top: 9px;
  font-size: 10.5px;
  color: var(--muted);
}

.prefs-times input {
  height: 28px;
  margin-left: 5px;
  padding: 0 7px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg);
}

.prefs-channels {
  display: flex;
  gap: 16px;
  margin-top: 10px;
}
</style>

~~~

### apps/web/src/views/ProfileView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';

vi.mock('../api/profile', () => ({
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  getNotificationPrefs: vi.fn(),
  updateNotificationPrefs: vi.fn(),
}));

import ProfileView from './ProfileView.vue';
import { getProfile } from '../api/profile';
import type { ProfileInfo } from '../api/profile';

const mockedGet = vi.mocked(getProfile);

const PROFILE: ProfileInfo = {
  id: 1,
  username: 'alice',
  displayName: '爱丽丝',
  email: 'alice@example.com',
  phone: '13800000000',
  primaryRoleId: 1,
  kpiRoleId: 2,
  orgUnitId: 3,
  wecomUserid: null,
  status: 'active',
  mustChangePassword: false,
  notificationPrefs: {
    quietHoursEnabled: false,
    quietStart: null,
    quietEnd: null,
    channels: { inApp: true, wecom: false },
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(PROFILE);
});

describe('ProfileView', () => {
  it('改密码表单、强度提示、确认不一致禁用、通知偏好保存', async () => {
    const wrapper = mount(ProfileView);
    await flushPromises();

    const passwordInputs = wrapper.findAll('input[type="password"]');
    expect(passwordInputs).toHaveLength(3);

    await passwordInputs[1]?.setValue('abcdefgh');
    expect(wrapper.text()).toContain('密码强度：弱');
    await passwordInputs[1]?.setValue('abc12345');
    expect(wrapper.text()).toContain('密码强度：强');

    await passwordInputs[0]?.setValue('OldPass123');
    await passwordInputs[1]?.setValue('NewPass456');
    await passwordInputs[2]?.setValue('Mismatch1');
    expect(wrapper.text()).toContain('两次输入的新密码不一致');
    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '修改密码');
    expect(submit?.attributes('disabled')).toBeDefined();

    await passwordInputs[2]?.setValue('NewPass456');
    expect(submit?.attributes('disabled')).toBeUndefined();

    expect(
      wrapper.findAll('button').some((button) => button.text() === '保存偏好'),
    ).toBe(true);
  });
});

~~~

### apps/web/src/api/profile.ts
~~~
import { get, patch, put } from './client';

export interface NotificationPrefs {
  quietHoursEnabled: boolean;
  quietStart: string | null;
  quietEnd: string | null;
  channels: { inApp: boolean; wecom: boolean };
}

export interface ProfileInfo {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  primaryRoleId: number | null;
  kpiRoleId: number | null;
  orgUnitId: number | null;
  wecomUserid: string | null;
  status: string;
  mustChangePassword: boolean;
  notificationPrefs: NotificationPrefs;
}

export function getProfile(): Promise<ProfileInfo> {
  return get<ProfileInfo>('/profile');
}

export function updateProfile(
  data: Partial<Pick<ProfileInfo, 'displayName' | 'email' | 'phone'>>,
): Promise<ProfileInfo> {
  return patch<ProfileInfo>('/profile', { body: data });
}

export function changePassword(data: {
  oldPassword: string;
  newPassword: string;
}): Promise<void> {
  return put<void>('/profile/password', { body: data });
}

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const profile = await getProfile();
  return profile.notificationPrefs;
}

export function updateNotificationPrefs(
  data: NotificationPrefs,
): Promise<NotificationPrefs> {
  return put<NotificationPrefs>('/profile/notification-prefs', { body: data });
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