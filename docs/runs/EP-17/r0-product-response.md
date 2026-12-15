# EP-17 第 0 轮 product 原始回复（2026-12-16 00:14:53 北京时间）

# EP-17 设置页迁移到 Element Plus：组织单元与工作类型

## 1 目标与范围

把 `apps/web/src/views/settings/OrgUnitsView.vue` 和 `apps/web/src/views/settings/WorkTypesView.vue` 两个页面从手写组件迁移到 Element Plus，并按 Plane 观感重做交互。

**范围**：
- 只改这两个 `.vue` 文件和对应的两个 `.spec.ts` 文件。
- 后端接口、请求参数、返回字段一律不变。
- 所有 HTTP 仍只走 `apps/web/src/api/*.ts`，页面里不得直接 fetch。

**不做**：
- 不改路由、stores、layout、AppShell、apps/api、packages/shared。
- 不改其他设置页。
- 不删 `components/base` 和 `components/form` 里的手写组件文件（别的页面还在用）。

---

## 2 要改/新建的文件清单

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/settings/OrgUnitsView.vue` | 整页重写：手写 table → `el-table`；手写 modal → `el-dialog` + `el-form`；手写按钮 → `el-button`；行内次要操作放「更多」`el-dropdown`；错误提示用 `ElMessage` 或页面内 `el-alert` |
| `apps/web/src/views/settings/OrgUnitsView.spec.ts` | 更新测试：mount 时加 `ElementPlus` 插件；选择器从 `.org-form input` 改为 Element Plus 组件选择器；保留全部用例名与断言意图 |
| `apps/web/src/views/settings/WorkTypesView.vue` | 整页重写：手写 table → `el-table`；手写 modal → `el-dialog` + `el-form`；手写按钮 → `el-button`；行内次要操作放「更多」`el-dropdown`；删除保留 `confirmDanger` |
| `apps/web/src/views/settings/WorkTypesView.spec.ts` | 更新测试：mount 时加 `ElementPlus` 插件；选择器改为 Element Plus 组件选择器；保留全部用例名与断言意图 |

**明确不准动的文件**：
- `apps/web/src/api/org-units.ts`
- `apps/web/src/api/work-types.ts`
- `apps/web/src/api/client.ts`
- `apps/web/src/api/users.ts`
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/router/**`
- `apps/web/src/layout/**`
- `apps/web/src/components/base/**`
- `apps/web/src/components/form/**`
- `apps/web/src/styles/tokens.css`
- `apps/web/src/main.ts`

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（出处：`apps/web/src/api/org-units.ts`）

```ts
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
```

### 3.2 API 函数签名（出处：`apps/web/src/api/work-types.ts`）

```ts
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

export async function listWorkTypes(): Promise<WorkType[]> {
  const response = await get<WorkTypeListResponse>('/work-types', {
    query: { page: 1, pageSize: 100 },
  });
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
```

### 3.3 用户列表 API（出处：`apps/web/src/api/users.ts`，仅列出用到的）

```ts
export interface User {
  id: number;
  username: string;
  displayName: string;
  email: string;
  phone: string | null;
  status: string;
  primaryRoleId: number;
  primaryRoleCode: string;
  kpiRoleId: number;
  kpiRoleCode: string;
  orgUnitId: number | null;
  orgUnitName: string | null;
  wecomUserid: string | null;
  mustChangePassword: boolean;
  createdAt: string;
}

export async function listUsers(params: {
  page: number;
  pageSize: number;
  status?: string;
}): Promise<{
  items: User[];
  page: number;
  pageSize: number;
  total: number;
}>;
```

### 3.4 权限判断（出处：`apps/web/src/composables/usePermission.ts`）

```ts
const { hasPermission } = usePermission();
// 组织单元页：canManage = hasPermission('user.manage')
// 工作类型页：canManage = hasPermission('config.admin')
```

### 3.5 确认弹窗（出处：`apps/web/src/utils/confirm.ts`）

```ts
export async function confirmDanger(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>;
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>;
// 主色确认按钮，其余同上
```

### 3.6 现有状态→操作规则（出处：两个 Vue 文件）

**OrgUnitsView.vue**：
- `loading` 为 true 时显示加载中；`rows.length === 0` 时显示空状态；`error` 非空时显示错误。
- `canManage` 为 false 时：不显示「新建团队」「新建小组」按钮，不显示操作列。
- 创建团队：`form.type = 'team'`，不显示「所属团队」下拉。
- 创建小组：`form.type = 'group'`，显示「所属团队」下拉，必选。
- 编辑（改名）：只允许改 `name`，`type` 和 `parentId` 不可改。
- 分配成员：选择启用用户，提交 `assignUserToOrgUnit(unitId, userId)`。
- 表单校验：名称必填；创建小组时所属团队必选。

**WorkTypesView.vue**：
- `loading` 为 true 时显示加载中；`items.length === 0` 时显示空状态；`error` 非空时显示错误。
- `canManage` 为 false 时：显示「无权限配置工作类型（403）」，不显示表格和按钮。
- 系统类型（`isSystem === true`）：不显示「编辑」「删除」，只显示「启用/停用」。
- 自定义类型（`isSystem !== true`）：显示「编辑」「删除」「启用/停用」。
- 删除前调用 `confirmDanger` 二次确认。
- 表单校验：名称必填；分值 ≥ 0；默认人天 ≥ 0.5 且为 0.5 的整数倍；新建时编码和类别必填。

---

## 4 页面与交互定义

### 4.1 OrgUnitsView.vue

#### 4.1.1 页面结构

```
┌─────────────────────────────────────────────────────┐
│ 组织管理                     [新建团队] [更多▾]      │
│ 创建团队/小组并分配成员                              │
├─────────────────────────────────────────────────────┤
│ [el-alert 错误提示（如有）]                          │
│ [el-alert 用户加载错误（如有）]                      │
│                                                     │
│ el-table（组织单元列表）                             │
│   列：组织单元 | 类型 | 成员 | 操作                  │
│   行：团队（depth 0）→ 小组（depth 1，缩进）         │
│   操作列：更多▾（分配成员、改名）                    │
│                                                     │
│ 加载中：el-skeleton                                  │
│ 空状态：el-empty「暂无组织单元」                     │
└─────────────────────────────────────────────────────┘
```

#### 4.1.2 四态判断

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton`（表格骨架屏） |
| 错误 | `loading === false && error !== ''` | `el-alert type="error"` 显示 `error` |
| 空 | `loading === false && error === '' && rows.length === 0` | `el-empty description="暂无组织单元"` |
| 有数据 | `loading === false && error === '' && rows.length > 0` | `el-table` |

**用户列表错误**：`activeUsersError !== ''` 时，在表格上方显示 `el-alert type="warning"`，表格仍正常显示（成员列显示「暂无成员」）。

#### 4.1.3 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 新建团队 | 页头右侧 | 新建团队 | `canManage === true` | 打开「新建团队」弹窗 | — | — |
| 更多（新建小组） | 页头右侧「更多」下拉 | 新建小组 | `canManage === true` | 打开「新建小组」弹窗 | — | — |
| 更多（分配成员） | 每行操作列「更多」下拉 | 分配成员 | `canManage === true` | 打开「分配成员」弹窗 | — | — |
| 更多（改名） | 每行操作列「更多」下拉 | 改名 | `canManage === true` | 打开「修改组织单元」弹窗 | — | — |
| 保存 | 弹窗底部 | 保存 | 弹窗打开时 | 提交表单 | `ElMessage.success('保存成功')` | `ElMessage.error(错误信息)` |
| 取消 | 弹窗底部 | 取消 | 弹窗打开时 | 关闭弹窗 | — | — |
| 确定分配 | 分配弹窗底部 | 确定分配 | 弹窗打开时 | 提交分配 | `ElMessage.success('分配成功')` | `ElMessage.error(错误信息)` |

#### 4.1.4 弹窗定义

**新建/修改组织单元弹窗**（`el-dialog`）：
- 标题：`formTitle`（新建团队 / 新建小组 / 修改组织单元）
- 表单字段：
  - 名称：`el-input`，必填
  - 所属团队（仅创建小组时显示）：`el-select`，选项来自 `teamOptions`，必选
- 底部按钮：取消（`el-button`）、保存（`el-button type="primary"`，`loading="submitting"`，`:disabled="!formValid"`）

**分配成员弹窗**（`el-dialog`）：
- 标题：分配成员
- 提示文字：将启用用户归入「{{ assignTarget?.name }}」。
- 表单字段：
  - 选择用户：`el-select`，选项来自 `activeUsers`，显示 `displayName（username），当前：orgUnitName`
- 空状态：`activeUsers.length === 0` 时显示「暂无可分配的启用用户」
- 底部按钮：取消、确定分配（`type="primary"`，`loading="submitting"`，`:disabled="!assignValid"`）

#### 4.1.5 表格列定义

| 列 | 宽度 | 内容 |
|---|---|---|
| 组织单元 | 自适应 | 团队名（加粗）或小组名（缩进 18px，用 `el-table` 的 `indent` 或自定义渲染） |
| 类型 | 80px | `el-tag`：团队用 `type="primary"`（或自定义 class），小组用 `type="info"` |
| 成员 | 自适应 | 有成员：`N 人：张三、李四`；无成员：`暂无成员` |
| 操作 | 120px | `el-dropdown`「更多」菜单 |

---

### 4.2 WorkTypesView.vue

#### 4.2.1 页面结构

```
┌─────────────────────────────────────────────────────┐
│ 工作类型与分值                [新增工作类型]          │
│ 按类别维护工作类型、分值与验收方式                    │
├─────────────────────────────────────────────────────┤
│ [el-alert 无权限（如无 config.admin）]               │
│ [el-alert 错误提示（如有）]                          │
│                                                     │
│ 按类别分组：                                         │
│ ┌─ A 类 ─────────────────────────────────────────┐  │
│ │ el-table                                       │  │
│ │ 列：名称 | 类型编码 | 分值 | 默认人天 | 验收方式 │  │
│ │     | 状态 | 操作                               │  │
│ │ 操作列：更多▾（启用/停用、编辑、删除）           │  │
│ └────────────────────────────────────────────────┘  │
│ ┌─ B 类 ─────────────────────────────────────────┐  │
│ │ ...                                            │  │
│ └────────────────────────────────────────────────┘  │
│                                                     │
│ 加载中：el-skeleton                                  │
│ 空状态：el-empty「暂无工作类型」                     │
└─────────────────────────────────────────────────────┘
```

#### 4.2.2 四态判断

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 无权限 | `canManage === false` | `el-alert type="error"` 显示「无权限配置工作类型（403）」 |
| 加载中 | `canManage === true && loading === true` | `el-skeleton` |
| 错误 | `canManage === true && loading === false && error !== ''` | `el-alert type="error"` 显示 `error`，带「重试」按钮 |
| 空 | `canManage === true && loading === false && error === '' && items.length === 0` | `el-empty description="暂无工作类型"` |
| 有数据 | `canManage === true && loading === false && error === '' && items.length > 0` | 按类别分组的 `el-table` |

#### 4.2.3 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 新增工作类型 | 页头右侧 | 新增工作类型 | `canManage === true` | 打开「新增工作类型」弹窗 | — | — |
| 更多（启用/停用） | 每行操作列「更多」下拉 | 启用 / 停用 | `canManage === true` | 调用 `toggleActive` | `ElMessage.success('已启用' / '已停用')` | `ElMessage.error(错误信息)` |
| 更多（编辑） | 每行操作列「更多」下拉 | 编辑 | `canManage === true && item.isSystem !== true` | 打开「编辑工作类型」弹窗 | — | — |
| 更多（删除） | 每行操作列「更多」下拉 | 删除 | `canManage === true && item.isSystem !== true` | 调用 `confirmDanger` 二次确认后删除 | `ElMessage.success('删除成功')` | `ElMessage.error(错误信息)` |
| 保存 | 弹窗底部 | 保存 | 弹窗打开时 | 提交表单 | `ElMessage.success('保存成功')` | `ElMessage.error(错误信息)` |
| 取消 | 弹窗底部 | 取消 | 弹窗打开时 | 关闭弹窗 | — | — |

#### 4.2.4 弹窗定义

**新增/编辑工作类型弹窗**（`el-dialog`）：
- 标题：`editing ? '编辑工作类型' : '新增工作类型'`
- 表单字段：
  - 类型编码：`el-input`，编辑时 `disabled`
  - 类别：`el-input`，编辑时 `disabled`
  - 名称：`el-input`，必填
  - 分值：`el-input-number`（min=0），必填
  - 默认人天：`el-input-number`（min=0.5，step=0.5），必填
  - 验收方式：`el-select`，选项：抽检（sample）、全验（full）
- 底部按钮：取消、保存（`type="primary"`，`loading="saving"`，`:disabled="formInvalid"`）

#### 4.2.5 表格列定义

| 列 | 宽度 | 内容 |
|---|---|---|
| 名称 | 自适应 | `item.name` |
| 类型编码 | 100px | `item.code`，等宽字体 |
| 分值 | 80px | `item.fixedPoints` |
| 默认人天 | 80px | `item.defaultDays` |
| 验收方式 | 80px | `item.acceptMode === 'full' ? '全验' : '抽检'` |
| 状态 | 80px | `el-tag`：启用用 `type="success"`，停用用 `type="info"`；小圆点 + 文字 |
| 操作 | 100px | `el-dropdown`「更多」菜单 |

---

## 5 权限矩阵

### 5.1 OrgUnitsView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面访问 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 新建团队按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 user.manage） |
| 新建小组（更多菜单） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 user.manage） |
| 操作列（更多菜单） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 user.manage） |
| 表格数据 | 显示 | 显示 | 显示 | 显示 | 显示 |

> 说明：`canManage = hasPermission('user.manage')`。具体哪些角色有 `user.manage` 权限由后端权限配置决定，前端只按 `hasPermission` 结果隐藏/显示。

### 5.2 WorkTypesView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面访问 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 新增工作类型按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 config.admin） |
| 表格数据 | 隐藏（显示无权限提示） | 隐藏（显示无权限提示） | 隐藏（显示无权限提示） | 隐藏（显示无权限提示） | 显示（有 config.admin） |
| 操作列（更多菜单） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 config.admin） |

> 说明：`canManage = hasPermission('config.admin')`。无权限时整个表格区域替换为「无权限配置工作类型（403）」提示。

---

## 6 业务规则与边界情况

### 6.1 OrgUnitsView.vue

1. **层级展示**：团队（type=team）排在前面，按名称中文排序；小组（type=group）跟在所属团队后面，缩进显示；没有父团队的小组（parentId 为 null）排在最后，按名称中文排序。
2. **创建小组**：必须选择所属团队；`parent_id` 传数字。
3. **编辑（改名）**：只允许改名称，不允许改类型和所属团队。
4. **分配成员**：只显示启用（status=active）用户；用户列表分页拉取（每页 100 条，循环拉完）。
5. **成员显示**：成员按 `orgUnitId` 分组；显示格式为「N 人：姓名1、姓名2」。
6. **错误处理**：`listOrgUnits` 失败时显示错误 alert，不显示表格；`listUsers` 失败时显示警告 alert，表格仍显示但成员列显示「暂无成员」。
7. **提交中**：`submitting` 为 true 时，保存/确定分配按钮显示 loading，禁止重复提交。
8. **弹窗关闭**：关闭弹窗不重置 `error`（页面级错误保留）。

### 6.2 WorkTypesView.vue

1. **类别分组**：按 `category` 字段分组，类别按字母排序；类别显示中文标签（A 类、B 类、C 类、D 类、W4 类），未知类别显示原始值。
2. **系统类型**：`isSystem === true` 时，不显示「编辑」「删除」，只显示「启用/停用」。
3. **删除**：必须调用 `confirmDanger` 二次确认；确认后才调用 `deleteWorkType`。
4. **表单校验**：
   - 名称必填
   - 分值 ≥ 0
   - 默认人天 ≥ 0.5 且为 0.5 的整数倍
   - 新建时编码和类别必填
5. **编码处理**：新建时 `code` 和 `category` 会 `trim().toUpperCase()`。
6. **启用/停用**：调用 `updateWorkType(id, { isActive: !item.isActive })`，走 `/active` 端点。
7. **错误处理**：加载失败显示错误 alert 带重试按钮；提交失败用 `ElMessage.error` 显示错误信息。
8. **提交中**：`saving` 为 true 时，保存按钮显示 loading，禁止重复提交。

---

## 7 必须新增或更新的测试用例清单

### 7.1 OrgUnitsView.spec.ts

**测试环境变更**：
- mount 时 `global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）。
- 移除 `TeleportStub`，改用 `attachTo: document.body` 并从 `document.body` 查元素（或保留 TeleportStub，但需确认 el-dialog/el-dropdown 在 jsdom 中正常渲染）。
- `buttonByText` 辅助函数需要适配 Element Plus 按钮（`el-button` 渲染为 `<button>`，文本可能包含空格）。

**保留的用例**（用例名不变，断言意图不变）：

| 用例名 | 前置 | 触发方式 | 断言 |
|---|---|---|---|
| 渲染团队与小组树并显示成员 | mock listOrgUnits 返回 1 团队 + 1 小组；mock listUsers 返回 1 用户 | mount + flushPromises | 页面包含「平台组」「前端组」「张三」；存在子行（缩进行） |
| 创建团队调用 POST 且体字段正确 | mock listOrgUnits 返回数据 | 点击「新建团队」→ 在 el-dialog 的 el-input 输入「算法组」→ 点击「保存」 | `createOrgUnit` 被调用，参数为 `{ type: 'team', name: '算法组' }` |
| 创建小组带 parent_id | mock listOrgUnits 返回数据 | 点击「更多」→「新建小组」→ 输入名称 → 选择所属团队 → 点击「保存」 | `createOrgUnit` 被调用，参数为 `{ type: 'group', name: '后端组', parent_id: 1 }` |
| 分配成员调用 assign-user | mock listOrgUnits 返回数据；mock listUsers 返回 1 用户 | 点击行内「更多」→「分配成员」→ 选择用户 → 点击「确定分配」 | `assignUserToOrgUnit` 被调用，参数为 `(1, 10)` |
| 后端报错时显示 message | mock createOrgUnit reject ApiError | 打开新建弹窗 → 输入 → 保存 | 页面显示「名称已存在」 |

**新增用例**：

| 用例名 | 前置 | 触发方式 | 断言 |
|---|---|---|---|
| 无 user.manage 权限时隐藏新建按钮和操作列 | setupStore 权限不含 user.manage | mount + flushPromises | 页面不包含「新建团队」按钮；不包含「更多」操作列 |
| 加载中显示骨架屏 | mock listOrgUnits 返回 pending Promise | mount（不 flush） | 存在 el-skeleton |
| 空列表显示空状态 | mock listOrgUnits 返回空 items | mount + flushPromises | 页面包含「暂无组织单元」 |
| 用户列表加载失败显示警告但表格正常 | mock listUsers reject | mount + flushPromises | 页面包含警告信息；表格仍显示组织单元 |

### 7.2 WorkTypesView.spec.ts

**测试环境变更**：
- mount 时 `global.plugins` 加 `ElementPlus`。
- 移除 `TeleportStub`，改用 `attachTo: document.body`。
- `buttonByText` 辅助函数适配 Element Plus 按钮。
- 表格行选择器从 `tbody tr` 改为 `.el-table__body-wrapper tbody tr` 或 `.el-table__row`。

**保留的用例**（用例名不变，断言意图不变）：

| 用例名 | 前置 | 触发方式 | 断言 |
|---|---|---|---|
| 按类别分组渲染 19 项 | mock listWorkTypes 返回 ITEMS | mount + flushPromises | 表格行数为 19；页面包含「A 类」「B 类」「C 类」「D 类」「W4 类」 |
| 默认类型无编辑/删除，自定义类型有 | mock listWorkTypes 返回 ITEMS | mount + flushPromises | 系统类型行不包含「编辑」「删除」；自定义类型行包含「编辑」「删除」 |
| 停用默认类型调用 updateWorkType，删除自定义类型二次确认 | mock listWorkTypes 返回 ITEMS；mock confirmDanger 返回 true | 点击系统类型行「更多」→「停用」；点击自定义类型行「更多」→「删除」 | `updateWorkType` 被调用，参数为 `(1, { isActive: false })`；`confirmDanger` 被调用；`deleteWorkType` 被调用，参数为 `(100)` |
| 新增工作类型提交参数正确 | mock listWorkTypes 返回 ITEMS | 点击「新增工作类型」→ 填写表单 → 提交 | `createWorkType` 被调用，参数为 `{ code: 'CUSTOM_2', category: 'A', name: '新增类型', fixedPoints: 9, defaultDays: 1.5, acceptMode: 'sample' }` |
| ApiError 显示错误状态 | mock listWorkTypes reject ApiError | mount + flushPromises | 页面包含「无权访问工作类型」 |
| 无 config.admin 显示无权限 | mountView([]) | mount + flushPromises | 页面包含「无权限配置工作类型」 |

**新增用例**：

| 用例名 | 前置 | 触发方式 | 断言 |
|---|---|---|---|
| 加载中显示骨架屏 | mock listWorkTypes 返回 pending Promise | mount（不 flush） | 存在 el-skeleton |
| 空列表显示空状态 | mock listWorkTypes 返回空数组 | mount + flushPromises | 页面包含「暂无工作类型」 |
| 删除取消时不调用 deleteWorkType | mock confirmDanger 返回 false | 点击「更多」→「删除」 | `deleteWorkType` 未被调用 |
| 保存成功后显示成功提示 | mock createWorkType resolve | 打开弹窗 → 填写 → 保存 | 页面出现成功提示（ElMessage） |

---

## 8 明确不准动的地方

1. **API 层**：`apps/web/src/api/org-units.ts`、`apps/web/src/api/work-types.ts`、`apps/web/src/api/users.ts`、`apps/web/src/api/client.ts` 一律不改。
2. **确认工具**：`apps/web/src/utils/confirm.ts` 不改。
3. **权限 composable**：`apps/web/src/composables/usePermission.ts` 不改。
4. **stores**：`apps/web/src/stores/session.ts` 不改。
5. **路由和布局**：`apps/web/src/router/**`、`apps/web/src/layout/**` 不改。
6. **手写组件**：`apps/web/src/components/base/**`、`apps/web/src/components/form/**` 不删不改（别的页面还在用）。
7. **样式令牌**：`apps/web/src/styles/tokens.css` 不改。
8. **main.ts**：不改（Element Plus 已全量注册）。
9. **其他设置页**：不改。
10. **后端**：`apps/api/**`、`packages/shared/**` 不改。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **组件迁移**：`OrgUnitsView.vue` 和 `WorkTypesView.vue` 中不再 import 任何 `components/base/**` 或 `components/form/**` 的组件；grep 这两个文件确认无 `BaseButton`、`BaseModal`、`BaseEmpty`、`BaseLoading`、`BaseError`、`BaseTag`、`FormInput` 等 import。
2. **Element Plus 使用**：两个 `.vue` 文件中使用了 `el-table`、`el-dialog`、`el-form`、`el-button`、`el-dropdown`、`el-select`、`el-input`、`el-tag`、`el-empty`、`el-skeleton`、`el-alert` 等 Element Plus 组件；`ElMessage` 从 `'element-plus'` 导入。
3. **按钮规则**：每个区域只有一个 `type="primary"` 主按钮；行内次要操作在 `el-dropdown`「更多」菜单中；删除操作用 `type="danger"` 或 danger 文字并调用 `confirmDanger`。
4. **权限隐藏**：无权限按钮用 `v-if` 隐藏，不显示灰色禁用按钮；`WorkTypesView.vue` 无 `config.admin` 时显示「无权限配置工作类型（403）」。
5. **接口不变**：`git diff` 确认 `apps/web/src/api/**` 无改动；页面中无直接 `fetch` 调用。
6. **测试通过**：`pnpm test`（或对应测试命令）在 `OrgUnitsView.spec.ts` 和 `WorkTypesView.spec.ts` 上全部通过，无 skip/only/todo。
7. **测试用例保留**：两个 spec 文件中原有用例名全部保留，断言意图不变；新增用例覆盖四态和权限隐藏。
8. **无硬编码色值**：两个 `.vue` 文件的 `<style>` 中不出现 `#` 开头的十六进制色值或 `rgb(` 硬编码；颜色只用 CSS 变量（`var(--xxx)`）。
9. **中文显示**：页面上的类型、状态、验收方式等一律显示中文（团队/小组、启用/停用、全验/抽检），不显示英文枚举码。
10. **视觉验收**：总管在浏览器中用 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）截图确认页面观感符合 Plane 风格（中性灰底、白卡片、细边框、圆角、无阴影、indigo 主色）。