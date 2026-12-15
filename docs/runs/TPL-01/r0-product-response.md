# TPL-01 第 0 轮 product 原始回复（2026-12-15 18:28:56 北京时间）

# TPL-01 引入 pure-admin-thin 外框并挂入现有页面（路由、登录、会话衔接）详细规格

## 1 目标与范围

把已经拷入 `apps/web` 的 pure-admin-thin 模板外框跑起来，让现有全部业务页面在新外框里能登录、能按权限显示菜单、能打开。本任务只做「外框 + 路由 + 登录 + 会话衔接」，不改任何业务页面（除 LoginView）和业务组件。

**本任务明确不做：**
- 不改 `apps/web/src/api/client.ts`、`apps/web/src/api/auth.ts`、`apps/web/src/stores/session.ts`。
- 不改任何 `views`（除 `LoginView.vue`）与 `components` 下的业务组件。
- 不改后端。
- 不删除 `views/login-template` 目录（完成后由总管删除）。
- 不删除 `layouts/AppShell.vue` 与 `AppShell.spec.ts`（由总管本任务之外删除）。

**范围控制：** 本任务涉及新建 2 个文件、修改 5 个文件、重写 2 个文件，预计改动约 350 行。

---

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/router/modules/rdw.ts` | 新建 | 旧路由表全部页面搬成模板路由格式，含菜单分组 |
| `apps/web/src/router/modules/rdw.spec.ts` | 新建 | 路由模块测试 |
| `apps/web/src/views/LoginView.vue` | 重写 | 改成模板登录页外观，保留现有表单行为 |
| `apps/web/src/views/LoginView.spec.ts` | 修改 | 保留全部用例名，只改选择器与挂载方式 |
| `apps/web/src/store/modules/user.ts` | 修改 | 登录/登出/刷新 token 改为接现有 session store |
| `apps/web/src/api/user.ts` | 修改 | 只保留类型，删除 mock 接口调用 |
| `apps/web/src/api/routes.ts` | 修改 | `getAsyncRoutes` 直接返回空数组，不发请求 |
| `apps/web/src/main.ts` | 修改 | 去掉旧文件引用，引入旧页面依赖样式 |
| `apps/web/src/styles/legacy-base.css` | 新建 | 从 `base.css` 剥离出的不冲突部分 |

**明确不准动的文件/目录：**
- `apps/web/src/api/client.ts`
- `apps/web/src/api/auth.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/router/index.ts`（模板原样，不动）
- `apps/web/src/router/utils.ts`（模板原样，不动）
- `apps/web/src/store/modules/permission.ts`（模板原样，不动）
- `apps/web/src/utils/auth.ts`（模板原样，不动）
- `apps/web/src/layout/**`（模板原样，不动）
- `apps/web/src/views/login-template/**`（只读参考）
- `apps/web/src/views/**`（除 LoginView.vue）
- `apps/web/src/components/**`
- `apps/web/public/platform-config.json`

---

## 3 现有代码原文摘录

### 3.1 旧路由表（出处：`docs/design/_legacy-router-index.ts.txt`）

旧路由表 AppShell 之下的全部页面（路径、name、组件、title、permission）：

| path | name | component | title | permission |
|---|---|---|---|---|
| `dashboard` | `dashboard` | `../views/DashboardView.vue` | 工作台 | `workbench.view` |
| `my-work` | `my-work` | `../views/MyWorkView.vue` | 我的计划与任务 | `mywork.view` |
| `team-plan` | `team-plan` | `../views/TeamPlanView.vue` | 团队计划 | `team_plan.view` |
| `tasks/new` | `task-new` | `../views/NewTaskView.vue` | 新建任务 | `task.create` |
| `tasks/:id` | `task-detail` | `../views/TaskDetailView.vue` | 任务详情 | `mywork.view` |
| `acceptance` | `acceptance` | `../views/AcceptanceView.vue` | 验收中心 | `acceptance.review` |
| `settlement` | `settlement` | `../views/SettlementView.vue` | 结算中心 | `settlement.view` |
| `my-points` | `my-points` | `../views/MyPointsView.vue` | 我的积分与结算 | `points.view` |
| `notifications` | `notifications` | `../views/NotificationsView.vue` | 消息中心 | `notification.view` |
| `suggestions` | `suggestions` | `../views/SuggestionsView.vue` | 工作建议 | `suggestions.view` |
| `support` | `support` | `../views/support/SupportListView.vue` | 支持中心 | `support.view` |
| `support/new` | `support-new` | `../views/support/SupportNewView.vue` | 新建支持单 | `support.create` |
| `support/:id` | `support-detail` | `../views/support/SupportDetailView.vue` | 支持单详情 | `support.view` |
| `content-demand` | `content-demand` | `../views/ContentDemandView.vue` | 内容需求 | `content.request.view` |
| `profile` | `profile` | `../views/ProfileView.vue` | 个人中心 | 无（requiresAuth: true） |
| `settings/users` | `settings-users` | `../views/settings/UsersView.vue` | 用户管理 | `user.manage` |
| `settings/org-units` | `settings-org-units` | `../views/settings/OrgUnitsView.vue` | 组织管理 | `user.manage` |
| `settings/roles` | `settings-roles` | `../views/settings/RolesView.vue` | 角色与权限 | `role.manage` |
| `settings/work-types` | `settings-work-types` | `../views/settings/WorkTypesView.vue` | 工作类型 | `config.admin` |
| `settings/params` | `settings-params` | `../views/settings/ParamsView.vue` | 规则参数 | `config.admin` |
| `settings/calendar` | `settings-calendar` | `../views/settings/CalendarView.vue` | 工作日历 | `config.admin` |
| `settings/init` | `settings-init` | `../views/settings/InitView.vue` | 初始化 | `config.admin` |
| `settings/ai` | `settings-ai` | `../views/settings/AiSettingsView.vue` | AI 设置 | `settings.ai` |

### 3.2 旧菜单分组（出处：`docs/design/ui-guidelines.md` 第 3 节）

- **工作**：工作台、我的计划与任务、团队计划、新建任务
- **审批与结算**：验收中心、结算中心、我的积分与结算
- **协作**：支持中心、内容需求、工作建议、消息中心
- **设置**：用户管理、角色与权限、组织、工作类型、规则参数、工作日历、初始化、AI 设置

### 3.3 旧菜单项（出处：`apps/web/src/config/menu.ts`）

菜单项与旧路由一一对应，其中 `hidden: true` 的项：`task-detail`（任务详情）、`support/new`（新建支持单）。`profile`（个人中心）无 permission。`settings` 父项 permission 为 `settings.view`，子项各自有 permission。

### 3.4 模板路由格式（出处：`docs/design/_template-ref/home.ts.txt`）

```ts
const { VITE_HIDE_HOME } = import.meta.env;
const Layout = () => import("@/layout/index.vue");

export default {
  path: "/",
  name: "Home",
  component: Layout,
  redirect: "/welcome",
  meta: {
    icon: "ep/home-filled",
    title: "首页",
    rank: 0
  },
  children: [
    {
      path: "/welcome",
      name: "Welcome",
      component: () => import("@/views/welcome/index.vue"),
      meta: {
        title: "首页",
        showLink: VITE_HIDE_HOME === "true" ? false : true
      }
    }
  ]
} satisfies RouteConfigsTable;
```

### 3.5 模板 remaining 路由（出处：`docs/design/_template-ref/remaining.ts.txt`）

模板已有 `/login`、`/access-denied`、`/server-error`、`/redirect` 路由，本任务不重复定义这些路径。

### 3.6 现有 session store（出处：`apps/web/src/stores/session.ts`）

```ts
export const useSessionStore = defineStore('session', {
  state: () => ({
    user: null as SessionUser | null,
    roles: [] as RoleCode[],
    permissions: [] as string[],
    scopes: {} as Record<string, string>,
    loading: false,
  }),
  getters: {
    isLoggedIn: (state) => state.user !== null,
  },
  actions: {
    async fetchMe(): Promise<void> { /* 调 getMeApi，解析后写入 state；失败清空并 throw */ },
    async login(payload: LoginPayload): Promise<void> { /* 调 loginApi + getMeApi，成功后 router.push('/') */ },
    async logout(): Promise<void> { /* 调 logoutApi，清空 state，router.push('/login') */ },
    hasPermission(code: string): boolean { /* permissions.includes(code) || permissions.includes('*') */ },
  },
});
```

**关键点：** `session.login()` 成功后内部会 `router.push('/')`。本任务登录页调用 `session.login()` 后，需要额外把用户信息写入模板登录态（`utils/auth.ts` 的 `setToken`），再跳首页。由于 `session.login()` 内部已经跳 `/`，登录页在 `await session.login()` 之后执行 `setToken` 再手动跳首页即可（`session.login()` 的跳转发生在 `setToken` 之前，但 `setToken` 是同步的，跳转后守卫会读到正确的 localStorage）。

### 3.7 现有 auth API（出处：`apps/web/src/api/auth.ts`）

```ts
export interface LoginPayload {
  username: string;
  password: string;
  remember?: boolean;
}

export interface LoginUser {
  id: number;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}

export interface LoginResponse {
  user: LoginUser;
  roles?: string[];
}

export interface MeResponse {
  user: LoginUser;
  roles?: string[];
  permissions?: string[];
  scopes?: Record<string, string>;
}

export function login(payload: LoginPayload): Promise<LoginResponse> {
  return post<LoginResponse>('/auth/login', { body: payload });
}

export function logout(): Promise<void> {
  return post<void>('/auth/logout');
}

export function getMe(): Promise<MeResponse> {
  return get<MeResponse>('/auth/me');
}
```

### 3.8 模板 user store（出处：`apps/web/src/store/modules/user.ts`）

```ts
export const useUserStore = defineStore("pure-user", {
  state: (): userType => ({
    avatar: storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "",
    username: storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "",
    nickname: storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "",
    roles: storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [],
    permissions: storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [],
    isRemembered: false,
    loginDay: 7
  }),
  actions: {
    SET_AVATAR(avatar: string) { this.avatar = avatar; },
    SET_USERNAME(username: string) { this.username = username; },
    SET_NICKNAME(nickname: string) { this.nickname = nickname; },
    SET_ROLES(roles: Array<string>) { this.roles = roles; },
    SET_PERMS(permissions: Array<string>) { this.permissions = permissions; },
    SET_ISREMEMBERED(bool: boolean) { this.isRemembered = bool; },
    SET_LOGINDAY(value: number) { this.loginDay = Number(value); },
    async loginByUsername(data) { /* 调 getLogin，成功后 setToken(data.data) */ },
    logOut() { /* 清空 state，removeToken，resetRouter，router.push("/login") */ },
    async handRefreshToken(data) { /* 调 refreshTokenApi，成功后 setToken(data.data) */ }
  }
});
```

### 3.9 模板 auth 工具（出处：`apps/web/src/utils/auth.ts`）

```ts
export interface DataInfo<T> {
  accessToken: string;
  expires: T;
  refreshToken: string;
  avatar?: string;
  username?: string;
  nickname?: string;
  roles?: Array<string>;
  permissions?: Array<string>;
}

export const userKey = "user-info";
export const TokenKey = "authorized-token";
export const multipleTabsKey = "multiple-tabs";

export function setToken(data: DataInfo<Date>) { /* 写 cookie + localStorage + user store */ }
export function removeToken() { /* 清 cookie + localStorage */ }
```

**关键点：** `setToken` 内部会调用 `useUserStoreHook()` 的 SET_* 方法，把 `username`、`nickname`、`roles`、`permissions` 写入模板 user store 和 localStorage。`setToken` 要求 `data.username` 和 `data.roles` 都存在才会走「写入用户信息」分支。

### 3.10 模板 user API（出处：`apps/web/src/api/user.ts`）

```ts
export type UserResult = {
  success: boolean;
  data: {
    avatar: string;
    username: string;
    nickname: string;
    roles: Array<string>;
    permissions: Array<string>;
    accessToken: string;
    refreshToken: string;
    expires: Date;
  };
};

export type RefreshTokenResult = {
  success: boolean;
  data: {
    accessToken: string;
    refreshToken: string;
    expires: Date;
  };
};

export const getLogin = (data?: object) => {
  return http.request<UserResult>("post", "/login", { data });
};

export const refreshTokenApi = (data?: object) => {
  return http.request<RefreshTokenResult>("post", "/refresh-token", { data });
};
```

### 3.11 模板 routes API（出处：`apps/web/src/api/routes.ts`）

```ts
import { http } from "@/utils/http";

type Result = {
  success: boolean;
  data: Array<any>;
};

export const getAsyncRoutes = () => {
  return http.request<Result>("get", "/get-async-routes");
};
```

### 3.12 模板路由守卫（出处：`apps/web/src/router/index.ts`）

守卫逻辑（原文摘录关键部分）：

```ts
router.beforeEach((to: ToRouteType, _from, next) => {
  // ...
  const userInfo = storageLocal().getItem<DataInfo<number>>(userKey);
  // ...
  if (Cookies.get(multipleTabsKey) && userInfo) {
    // 已登录
    if (to.meta?.roles && !isOneOfArray(to.meta?.roles, userInfo?.roles)) {
      next({ path: "/error/403" });
    }
    // ...
    if (_from?.name) {
      // 正常导航
      toCorrectRoute();
    } else {
      // 刷新页面
      if (usePermissionStoreHook().wholeMenus.length === 0 && to.path !== "/login") {
        initRouter().then((router: Router) => {
          // ...
        });
      }
      toCorrectRoute();
    }
  } else {
    // 未登录
    if (to.path !== "/login") {
      if (whiteList.indexOf(to.path) !== -1) {
        next();
      } else {
        removeToken();
        next({ path: "/login" });
      }
    } else {
      next();
    }
  }
});
```

**关键点：**
- 模板守卫靠 `Cookies.get(multipleTabsKey)` 和 `storageLocal().getItem(userKey)` 判断已登录。
- 权限判断用 `to.meta?.roles` 与 `userInfo?.roles` 比较（`isOneOfArray` 取交集）。
- 刷新页面时若 `wholeMenus.length === 0` 会调 `initRouter()`（内部调 `getAsyncRoutes`）。
- 无权限跳 `/error/403`（模板的 403 页面路径）。

### 3.13 模板登录页（出处：`docs/design/_template-ref/login-index.vue.txt`）

模板登录页结构：左侧插画 + 右侧登录表单（用户名、密码、登录按钮），顶部右侧明暗切换。表单用 `el-form` + `el-input`，登录按钮 `el-button type="primary"`。登录成功后调 `initRouter()` 再 `router.push(getTopMenu(true).path)`。

### 3.14 现有 LoginView（出处：`apps/web/src/views/LoginView.vue`）

现有登录页行为：
- 表单字段：`username`、`password`、`remember`（保持登录复选框）。
- 提交前校验：用户名或密码为空时显示「请输入用户名和密码」。
- 提交调 `sessionStore.login({ username, password, remember })`。
- 错误映射（`toLoginError`）：
  - `AUTH_INVALID_CREDENTIALS` → 「账号或密码错误」
  - `AUTH_LOCKED` → 「账号已锁定，请 X 分钟后再试」（有 details.minutes 时）
  - `AUTH_MUST_CHANGE_PASSWORD` → 「首次登录需修改密码」
  - 其他 → `error.message` 或「登录失败，请稍后重试」
- 提交中按钮禁用，文案「登录中…」。
- 企业微信扫码区灰显标注「未启用」，`aria-disabled="true"`，`pointer-events: none`。

### 3.15 现有 LoginView.spec.ts（出处：`apps/web/src/views/LoginView.spec.ts`）

现有测试用例名（**必须全部保留**）：
1. `wecom disabled > 扫码区灰显标注未启用且不可点击`
2. `login errors > AUTH_INVALID_CREDENTIALS 显示账号或密码错误且不泄露账号是否存在`
3. `login errors > AUTH_LOCKED 显示剩余分钟数`
4. `remember > 勾选保持登录后提交参数包含 remember: true`
5. `remember > 不勾选保持登录时提交参数为 remember: false`
6. `no prefilled > 用户名密码初始为空且页面不含快速进入或演示视角入口`

现有测试用选择器：`input[data-testid="username"]`、`input[data-testid="password"]`、`input[data-testid="remember"]`、`form`、`.login-view__wecom`。

### 3.16 现有 base.css（出处：`apps/web/src/styles/base.css`）

全局选择器规则：`*`、`html`、`body`、`button`、`input`、`select`、`textarea`、`a`、`svg`、`:focus-visible`、`::selection`、`h1`、`h2`、`h3`、`p`。

**冲突判断：** 模板有自己的 `reset.scss` 和 `index.scss`，`base.css` 中以下规则会与模板冲突，不能全局引入：
- `* { box-sizing: border-box; }`（模板 reset 已有，重复无害但保留会覆盖模板的 box-sizing 策略）
- `html { background: var(--bg); }`（模板有自己的背景变量体系）
- `body { margin: 0; ... }`（模板 reset 已处理，且 `font-family`、`font-size`、`line-height` 会覆盖模板设置）
- `button { cursor: pointer; background: none; border: 0; padding: 0; }`（会破坏 Element Plus 按钮样式）
- `input:-webkit-autofill ...`（会覆盖模板输入框样式）
- `a { color: var(--accent); text-decoration: none; }`（会覆盖模板链接样式）
- `a:hover { text-decoration: underline; }`
- `svg { display: block; }`（会破坏模板内联图标布局）
- `:focus-visible { outline: 2px solid var(--accent); ... }`（会覆盖模板焦点样式）
- `::selection { ... }`
- `h1, h2, h3, p { margin: 0; }`（会破坏模板标题段落间距）
- `h1 { font-size: 24px; ... }`、`h2 { ... }`、`h3 { ... }`（会覆盖模板标题样式）

**不冲突、可保留的规则：** `.skip`、`.hidden`、`.sr`、`.ic`、`.ic-sm`、`.ic-lg`、`.tnum`、`.mono`、`.serif`、`.eyebrow`、`.eyebrow .dot`、`.page-sub`。

### 3.17 模板 main.ts（出处：`apps/web/src/main.ts`）

模板 main.ts 已引入：`./style/reset.scss`、`./style/index.scss`、`./style/tailwind.css`、`element-plus/dist/index.css`、iconfont、ReIcon 组件、Auth/Perms 组件、VueTippy。**没有**引入旧项目的 `styles/tokens.css`、`styles/themes.css`、`styles/base.css`、`styles/element-theme.css`，也没有全量注册 ElementPlus（用 `useElementPlus` 按需注册）。

### 3.18 模板 useNav 退出登录（出处：`apps/web/src/layout/hooks/useNav.ts`）

```ts
function logout() {
  useUserStoreHook().logOut();
}
```

退出按钮在顶栏用户下拉里，点击调 `useUserStoreHook().logOut()`。

---

## 4 页面与交互定义

### 4.1 登录页（`views/LoginView.vue`）

**布局：** 采用模板登录页外观（参考 `views/login-template/index.vue`）：左侧品牌插画区 + 右侧登录表单卡片。保留现有「企业微信扫码登录（未启用）」灰显区块。

**表单字段：**
| 字段 | 类型 | 校验 | 说明 |
|---|---|---|---|
| 用户名 | `el-input` | 必填，blur 触发「请输入账号」 | 保留 `data-testid="username"` |
| 密码 | `el-input` show-password | 必填 | 保留 `data-testid="password"` |
| 保持登录 | `el-checkbox` | 无 | 保留 `data-testid="remember"` |

**按钮清单：**
| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 登录 | 表单底部 | 提交中「登录中…」，否则「登录」 | 始终 | 校验通过后调 `sessionStore.login()`，成功后写模板登录态并跳首页 | 「登录成功」 | 表单下方红色错误文案（按 `toLoginError` 映射） |

**四态：**
- **加载中：** `submitting === true`，登录按钮 loading 且禁用，文案「登录中…」。
- **错误：** `errorMessage !== ''`，表单下方显示红色错误文案（`role="alert"`）。
- **空/有数据：** 登录页无列表数据，不适用。

**登录成功流程（关键）：**
1. `await sessionStore.login({ username, password, remember })`。
2. 成功后从 `sessionStore` 读取 `user`、`permissions`。
3. 调 `setToken`（来自 `@/utils/auth`）：
   ```ts
   setToken({
     accessToken: "session-cookie",  // 固定占位字符串，不放真实令牌
     refreshToken: "session-cookie",
     expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),  // 未来 7 天
     username: sessionStore.user.username,
     nickname: sessionStore.user.displayName,
     roles: sessionStore.permissions,  // 有效权限码数组当作 roles 存
     permissions: sessionStore.permissions,
   });
   ```
4. 跳首页：`router.push('/dashboard')`。
5. 显示「登录成功」提示。

**注意：** `session.login()` 内部已经 `router.push('/')`，但此时 `setToken` 还没执行，守卫会因 localStorage 无 userKey 而跳 `/login`。所以登录页必须在 `await session.login()` 之后**同步**执行 `setToken`，再手动 `router.push('/dashboard')`。`session.login()` 内部的跳转发生在 `setToken` 之前，会被守卫拦回 `/login`，但随后登录页手动跳 `/dashboard` 时 localStorage 已就绪，守卫放行。这是可接受的时序（登录页在 `await` 返回后立即同步执行 `setToken`，中间没有异步间隙）。

**「首次登录强制改密」：** 现有 `session.login()` 会正常完成（后端登录接口返回 `mustChangePassword` 字段），登录页不额外处理改密跳转（保持现有行为：`AUTH_MUST_CHANGE_PASSWORD` 错误码显示「首次登录需修改密码」）。如果后端在登录接口直接返回成功但 `mustChangePassword: true`，现有代码没有强制跳改密页的逻辑，本任务不新增。

### 4.2 侧栏菜单

**数据来源：** `rdw.ts` 路由模块的 `meta.roles` + 模板 `permission store` 的 `filterNoPermissionTree`。

**菜单分组（一级菜单 + 子菜单）：**

| 一级菜单 | icon | rank | 子菜单 | 路径 | roles（权限码） |
|---|---|---|---|---|---|
| 工作 | `ri/dashboard-line` | 1 | 工作台 | `/dashboard` | `workbench.view` |
| | | | 我的计划与任务 | `/my-work` | `mywork.view` |
| | | | 团队计划 | `/team-plan` | `team_plan.view` |
| | | | 新建任务 | `/tasks/new` | `task.create` |
| 审批与结算 | `ri/check-double-line` | 2 | 验收中心 | `/acceptance` | `acceptance.review` |
| | | | 结算中心 | `/settlement` | `settlement.view` |
| | | | 我的积分与结算 | `/my-points` | `points.view` |
| 协作 | `ri/team-line` | 3 | 支持中心 | `/support` | `support.view` |
| | | | 内容需求 | `/content-demand` | `content.request.view` |
| | | | 工作建议 | `/suggestions` | `suggestions.view` |
| | | | 消息中心 | `/notifications` | `notification.view` |
| 设置 | `ri/settings-3-line` | 4 | 用户管理 | `/settings/users` | `user.manage` |
| | | | 角色与权限 | `/settings/roles` | `role.manage` |
| | | | 组织管理 | `/settings/org-units` | `user.manage` |
| | | | 工作类型 | `/settings/work-types` | `config.admin` |
| | | | 规则参数 | `/settings/params` | `config.admin` |
| | | | 工作日历 | `/settings/calendar` | `config.admin` |
| | | | 初始化 | `/settings/init` | `config.admin` |
| | | | AI 设置 | `/settings/ai` | `settings.ai` |

**非菜单页（`meta.showLink: false`）：**
- 任务详情 `/tasks/:id`（name: `task-detail`，roles: `mywork.view`）
- 新建支持单 `/support/new`（name: `support-new`，roles: `support.create`）
- 支持单详情 `/support/:id`（name: `support-detail`，roles: `support.view`）
- 个人中心 `/profile`（name: `profile`，无 roles，所有登录用户可访问）

**菜单显示规则：** 模板 `filterNoPermissionTree` 用 `meta.roles` 与 localStorage 中 userKey 的 `roles` 取交集。本任务把「用户有效权限码数组」当作 roles 存入，所以菜单自动按权限显示。一级菜单（父路由）不设 `meta.roles`，只要有一个子菜单有权限就显示该分组（模板 `filterChildrenTree` 会过滤空目录）。

**四态：**
- **加载中：** 菜单由静态路由生成，无异步加载，不适用。
- **错误：** 不适用。
- **空：** 用户无任何权限时，侧栏无菜单项（模板行为）。
- **有数据：** 按权限显示对应分组和菜单项。

### 4.3 刷新页面恢复会话

**场景：** 用户已登录（localStorage 有 userKey），刷新页面。模板守卫放行，但 `session store` 在内存里是空的。

**处理：** 在模板守卫放行后（已登录分支），若 `session store` 还没有用户信息，先调 `sessionStore.fetchMe()` 恢复；失败（401）则 `removeToken()` 并跳 `/login`。

**实现位置：** 不改模板 `router/index.ts`。在 `rdw.ts` 模块里导出一个 `ensureSession` 函数，并在 `main.ts` 的 `router.isReady()` 之后、`app.mount` 之前调用一次；同时在 `store/modules/user.ts` 的 `loginByUsername` 成功后调用。刷新场景由模板守卫的 `initRouter()` 触发（`getAsyncRoutes` 返回空数组后 `handleWholeMenus` 会用静态路由重建菜单），此时 `session store` 仍为空，需要在 `initRouter` 完成后恢复。

**具体方案（不修改模板守卫）：** 在 `main.ts` 中，`router.isReady()` 之后判断：若 `storageLocal().getItem(userKey)` 存在且 `sessionStore.user === null`，则 `await sessionStore.fetchMe()`；失败则 `removeToken()` 并 `router.replace('/login')`。这样刷新页面时，模板守卫先放行（localStorage 有值），随后 main.ts 恢复 session。业务页面挂载时 session store 已就绪。

**边界：** `fetchMe()` 失败（401）时，`api/client.ts` 的现有 401 处理保持不动；main.ts 额外做 `removeToken()` + 跳 `/login`。

### 4.4 退出登录

**入口：** 顶栏用户下拉「退出」按钮（模板 `useNav` 的 `logout`）。

**流程（修改 `store/modules/user.ts` 的 `logOut`）：**
1. 调 `useSessionStore().logout()`（清服务端会话 + 清 session store + 跳 `/login`）。
2. 再执行模板原有清理：清空 user store state、`removeToken()`、`resetRouter()`、`router.push('/login')`。

**注意：** `session.logout()` 内部已经 `router.push('/login')`，模板 `logOut` 最后再 `router.push('/login')` 是幂等的，不冲突。

---

## 5 权限矩阵

| 功能/区块 | 销售（sales_ops） | 工程师（engineer） | 组长（group_leader） | 经理（manager） | BOSS |
|---|---|---|---|---|---|
| 登录页 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 工作台菜单 | 按权限码（无 workbench.view 则隐藏） | 显示 | 显示 | 显示 | 显示 |
| 我的计划与任务 | 隐藏（无 mywork.view） | 显示 | 显示 | 显示 | 显示 |
| 团队计划 | 隐藏（无 team_plan.view） | 隐藏 | 显示 | 显示 | 显示 |
| 新建任务 | 隐藏（无 task.create） | 显示 | 显示 | 显示 | 显示 |
| 验收中心 | 隐藏（无 acceptance.review） | 显示 | 显示 | 显示 | 显示 |
| 结算中心 | 隐藏（无 settlement.view） | 隐藏 | 显示 | 显示 | 显示 |
| 我的积分与结算 | 隐藏（无 points.view） | 显示 | 显示 | 显示 | 显示 |
| 消息中心 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 工作建议 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 支持中心 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 内容需求 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 个人中心 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 设置分组 | 隐藏（无 settings.view 且子项无权限） | 隐藏 | 隐藏 | 按子项权限 | 按子项权限 |
| 用户管理 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（user.manage） |
| 角色与权限 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（role.manage） |
| 组织管理 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（user.manage） |
| 工作类型/规则参数/工作日历/初始化 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（config.admin） |
| AI 设置 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（settings.ai） |
| 退出登录按钮 | 显示 | 显示 | 显示 | 显示 | 显示 |

**说明：** 菜单显示完全由 `meta.roles`（权限码）驱动，模板守卫和菜单过滤自动生效。具体每个账号有哪些权限码由后端 `/auth/me` 返回，本任务不硬编码角色→权限映射。

---

## 6 业务规则与边界情况

1. **权限码当 roles 存：** `setToken` 的 `roles` 字段存「用户有效权限码数组」（`sessionStore.permissions`），不是角色码（boss/manager 等）。模板守卫和菜单过滤用 `meta.roles`（也是权限码）与它比较，语义一致。
2. **accessToken 占位：** 写固定字符串 `"session-cookie"`，不放真实令牌。真实会话由 cookie 维持（现有 `api/client.ts` 的机制）。
3. **expires：** 设为未来 7 天（`new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)`）。
4. **refreshToken：** 同样写 `"session-cookie"` 占位。`handRefreshToken` 不再调模板 mock 接口，直接返回一个 resolved Promise（或保留函数签名但内部不做事）。
5. **getAsyncRoutes：** 直接返回 `{ success: true, data: [] }`，不发 HTTP 请求。模板 `initRouter` 拿到空数组后 `handleWholeMenus([])` 会用静态路由（含 rdw.ts）重建菜单。
6. **api/user.ts：** 只保留 `UserResult`、`RefreshTokenResult` 类型定义，删除 `getLogin`、`refreshTokenApi` 的 mock 实现（或保留函数但标注不再使用）。`store/modules/user.ts` 的 `loginByUsername` 不再调 `getLogin`。
7. **loginByUsername 新逻辑：** 改为调 `useSessionStore().login(data)`，成功后从 session store 读用户信息写 `setToken`，返回 `{ success: true, data: {...} }` 形状（保持模板调用方兼容）。
8. **handRefreshToken 新逻辑：** 不调任何接口，直接返回 `Promise.resolve({ success: true, data: { accessToken: "session-cookie", refreshToken: "session-cookie", expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } })`。
9. **logOut 新逻辑：** 先 `await useSessionStore().logout()`，再执行模板原有清理（清 state、removeToken、resetRouter、push /login）。
10. **刷新恢复失败：** `fetchMe()` 抛错（401）时，`removeToken()` 并 `router.replace('/login')`。`api/client.ts` 的 401 处理保持不动。
11. **旧路由 403 页面：** 旧路由表有 `/403`（ForbiddenView），模板有 `/error/403`。本任务不迁移 ForbiddenView，模板守卫无权限时跳 `/error/403`（模板页面）。
12. **旧 catch-all：** 旧路由 `/:pathMatch(.*)*` redirect 到 `/dashboard`。模板 `router/utils.ts` 的 `addPathMatch` 会加 404 页面。本任务不重复定义 catch-all。
13. **样式冲突：** `base.css` 中全局标签选择器（`*`、`html`、`body`、`button`、`input`、`a`、`svg`、`h1/h2/h3/p`、`:focus-visible`、`::selection`、autofill）会破坏模板布局，**不能全局引入**。把这些规则剥离后，剩余的工具类（`.skip`、`.hidden`、`.sr`、`.ic*`、`.tnum`、`.mono`、`.serif`、`.eyebrow*`、`.page-sub`）另存为 `styles/legacy-base.css`，在 main.ts 引入。旧业务页面如果依赖被剥离的全局规则，后续逐页改造时再处理（本任务不改业务页面）。
14. **tokens.css / themes.css：** 这两个文件定义旧项目的 CSS 变量（`--bg`、`--fg`、`--accent` 等）。模板有自己的变量体系。本任务在 main.ts 引入这两个文件，让旧业务页面里的 `var(--bg)` 等引用不失效。如果 tokens.css 里有与模板变量同名的定义，以引入顺序为准（tokens.css 在模板样式之后引入会覆盖模板变量，需在规格中明确：**tokens.css 和 themes.css 在模板样式之后引入**，这样旧页面的变量引用生效，模板自身的变量在模板样式里已定义，旧页面变量覆盖只影响旧页面用到的变量名）。
15. **element-theme.css 不引入：** 模板用 `useElementPlus` 按需注册 + `element-plus/dist/index.css`，旧项目的 `element-theme.css` 不再引入。
16. **全量 ElementPlus 不注册：** main.ts 保持模板的 `useElementPlus` 按需注册，不额外 `app.use(ElementPlus)`。
17. **旧 stores/index.ts 的 createAppPinia：** 不再被 main.ts 使用。模板的 `setupStore(app)` 创建全局 pinia 实例。`stores/session.ts` 的 `useSessionStore()` 在组件里调用时用全局活动实例，无需改 session.ts。
18. **菜单不得比旧版多露：** rdw.ts 的菜单项与旧 `config/menu.ts` 一一对应。旧 menu.ts 中 `hidden: true` 的项（task-detail、support/new）在 rdw.ts 中 `showLink: false`。旧 menu.ts 没有的项（如 support-detail）也不出现在菜单里（`showLink: false`）。
19. **profile 无权限码：** 旧路由 `profile` 只有 `requiresAuth: true`，无 permission。rdw.ts 中 profile 路由不设 `meta.roles`，所有登录用户可访问，但 `showLink: false`（旧 menu.ts 中 profile 有菜单项，但 ui-guidelines 的分组里没有个人中心；按「菜单项与旧 config/menu.ts 一一对应」原则，profile 在旧 menu.ts 里是顶级菜单项，需要保留。**待确认问题见第 9 节**）。

---

## 7 必须新增或更新的测试用例清单

### 7.1 `apps/web/src/router/modules/rdw.spec.ts`（新建）

```ts
describe('rdw 路由模块', () => {
  it('包含旧路由表中 AppShell 之下的全部页面', () => {
    // 前置：导入 rdw 模块默认导出
    // 断言：扁平化后每个旧页面的 path 和 name 都在 rdw 模块中
  });

  it('每个页面的 meta.roles 与旧 permission 一致', () => {
    // 断言：dashboard 的 roles 含 'workbench.view'，my-work 含 'mywork.view'，以此类推
  });

  it('详情页和新建页 showLink 为 false', () => {
    // 断言：task-detail、support-new、support-detail 的 meta.showLink === false
  });

  it('菜单分组与旧 menu.ts 一致', () => {
    // 断言：一级菜单为 工作/审批与结算/协作/设置 四组，子菜单项与旧 menu.ts 非 hidden 项一一对应
  });

  it('菜单项不比旧 menu.ts 多', () => {
    // 断言：rdw 模块中 showLink !== false 的叶子路由数量 === 旧 menu.ts 中 hidden !== true 的叶子项数量
  });
});
```

### 7.2 `apps/web/src/store/modules/user.spec.ts`（新建）

```ts
describe('pure-user store 登录/登出', () => {
  it('loginByUsername 调用 session store 的 login 并写入模板登录态', async () => {
    // 前置：mock session store 的 login 成功，session store 有 user 和 permissions
    // 触发：await useUserStoreHook().loginByUsername({ username, password })
    // 断言：session.login 被调用；localStorage userKey 的 roles === permissions；accessToken === 'session-cookie'
  });

  it('logOut 先调 session store 的 logout 再清理模板登录态', async () => {
    // 前置：mock session store 的 logout
    // 触发：await useUserStoreHook().logOut()
    // 断言：session.logout 被调用；localStorage userKey 被移除；router 跳 /login
  });

  it('handRefreshToken 不发请求直接返回成功', async () => {
    // 前置：无
    // 触发：await useUserStoreHook().handRefreshToken({})
    // 断言：返回 success: true；不调用任何 http 请求
  });
});
```

### 7.3 `apps/web/src/views/LoginView.spec.ts`（修改）

**保留全部 6 个用例名**，修改点：
- 选择器从 `input[data-testid="username"]` 改为 `input[data-testid="username"]`（保持不变，因为新模板仍保留 data-testid）。
- 挂载方式：模板登录页用了 `el-form`，测试挂载需要注册 Element Plus 组件（或 mock）。建议在测试里 `global.plugins` 加 Element Plus 的 `ElForm`、`ElFormItem`、`ElInput`、`ElButton`、`ElCheckbox`（按需导入）。
- `submitLogin` 的触发方式：从 `wrapper.find('form').trigger('submit')` 改为点击登录按钮 `wrapper.find('button[type="submit"], .el-button').trigger('click')` 或保留 form submit（模板 el-form 也支持 submit 事件，但 el-button 默认 type 不是 submit，需要设置 `native-type="submit"` 或测试里直接点按钮）。
- `wecom disabled` 用例：新模板保留 `.login-view__wecom` 区块（或等价选择器），断言不变。
- `no prefilled` 用例：新模板用户名密码初始为空（模板默认值 `admin/admin123` 要改成空字符串），断言不变。

**新增用例：**
```ts
describe('login success', () => {
  it('登录成功后写入模板登录态并跳转首页', async () => {
    // 前置：mock authApi.login 和 getMe 成功
    // 触发：填写表单并提交
    // 断言：localStorage userKey 存在且 roles === permissions；router 跳 /dashboard
  });
});
```

---

## 8 明确不准动的地方

- `apps/web/src/api/client.ts`：现有 401 处理、请求封装保持不动。
- `apps/web/src/api/auth.ts`：`login`、`logout`、`getMe` 函数签名和实现保持不动。
- `apps/web/src/stores/session.ts`：state、getters、actions 全部保持不动。
- `apps/web/src/router/index.ts`：模板守卫逻辑保持不动。
- `apps/web/src/router/utils.ts`：模板工具函数保持不动。
- `apps/web/src/store/modules/permission.ts`：保持不动。
- `apps/web/src/utils/auth.ts`：`setToken`、`removeToken`、`getToken` 等保持不动。
- `apps/web/src/layout/**`：模板布局组件保持不动。
- `apps/web/src/views/**`（除 LoginView.vue）：业务页面保持不动。
- `apps/web/src/components/**`：业务组件保持不动。
- `apps/web/public/platform-config.json`：保持不动。
- `apps/web/src/views/login-template/**`：只读参考，不修改，完成后由总管删除。

---

## 9 待确认问题

1. **个人中心（profile）是否出现在侧栏菜单？** 旧 `config/menu.ts` 中 profile 是顶级菜单项（无 permission），但 `ui-guidelines.md` 的分组里没有「个人中心」。按「菜单项与旧 config/menu.ts 一一对应」原则应保留，但放哪个分组不明确。**建议：** 个人中心不放进侧栏菜单（`showLink: false`），通过顶栏用户下拉进入（模板顶栏有用户菜单）。如果产品要求侧栏也显示，需要明确分组位置。

2. **组织管理（settings/org-units）在旧 menu.ts 中没有对应菜单项**（旧 menu.ts 的 settings children 里没有 org-units），但旧路由表里有这个页面。按「菜单项与旧 menu.ts 一一对应，不得比原来多露菜单」原则，org-units 应 `showLink: false`（可通过用户管理页跳转）。**建议：** org-units 设 `showLink: false`，roles 为 `user.manage`。

3. **tokens.css / themes.css 的引入顺序和变量冲突**：如果这两个文件定义了与模板同名的 CSS 变量（如 `--bg`、`--fg`），在模板样式之后引入会覆盖模板变量，可能影响模板布局。需要确认这两个文件里具体定义了哪些变量，是否与模板变量重名。**建议：** 先检查 tokens.css 和 themes.css 的变量清单，只引入旧页面实际用到的、且与模板不冲突的变量；冲突的变量用 `:where()` 或限定作用域处理。

4. **登录页「保持登录」复选框**：模板登录页没有这个字段，现有 LoginView 有。按「表单字段/校验/错误提示等现有行为保持」原则，新登录页要保留「保持登录」复选框。模板 `setToken` 的 `isRemembered` 逻辑（`useUserStoreHook().isRemembered`）需要与这个复选框联动：勾选时 `SET_ISREMEMBERED(true)`，不勾选时 `false`。**建议：** 登录页在提交前调 `useUserStoreHook().SET_ISREMEMBERED(remember)`。

5. **登录成功后的跳转目标**：现有 `session.login()` 内部跳 `/`（redirect 到 `/dashboard`）。模板登录页跳 `getTopMenu(true).path`（第一个有权限的菜单）。**建议：** 统一跳 `/dashboard`（旧行为），如果用户无 `workbench.view` 权限，跳第一个有权限的菜单（用 `getTopMenu(true).path`）。

---

## 10 DoD（每条可直接对照代码或命令判定）

1. `apps/web/src/router/modules/rdw.ts` 存在，包含旧路由表 AppShell 之下的全部 23 个页面（路径、name、组件、title、permission 与旧表一致）。
2. rdw.ts 中每个页面的 `meta.roles` 等于旧路由的 `permission` 码（profile 除外，无 roles）。
3. rdw.ts 中 `task-detail`、`support-new`、`support-detail` 的 `meta.showLink === false`。
4. rdw.ts 的一级菜单为「工作 / 审批与结算 / 协作 / 设置」四组，子菜单项与旧 `config/menu.ts` 非 hidden 项一一对应，没有多露菜单。
5. `apps/web/src/views/LoginView.vue` 使用模板登录页外观（el-form + el-input + el-button），保留 `data-testid="username"`、`data-testid="password"`、`data-testid="remember"` 三个选择器。
6. LoginView.vue 保留 `toLoginError` 的全部错误映射（AUTH_INVALID_CREDENTIALS / AUTH_LOCKED / AUTH_MUST_CHANGE_PASSWORD / 默认）。
7. LoginView.vue 登录成功后调 `setToken`，`accessToken === "session-cookie"`，`roles === sessionStore.permissions`，`username === sessionStore.user.username`，`nickname === sessionStore.user.displayName`，`expires` 为未来 7 天。
8. `apps/web/src/store/modules/user.ts` 的 `loginByUsername` 调 `useSessionStore().login()`，不再调 `getLogin`。
9. `apps/web/src/store/modules/user.ts` 的 `logOut` 先 `await useSessionStore().logout()` 再执行模板清理。
10. `apps/web/src/store/modules/user.ts` 的 `handRefreshToken` 不发 HTTP 请求，直接返回成功。
11. `apps/web/src/api/routes.ts` 的 `getAsyncRoutes` 直接返回 `{ success: true, data: [] }`，无 `http.request` 调用。
12. `apps/web/src/api/user.ts` 只保留类型定义，无 `http.request` 调用。
13. `apps/web/src/main.ts` 不引入 `styles/element-theme.css`，不注册全量 ElementPlus，不引用已删除的旧文件。
14. `apps/web/src/main.ts` 引入 `styles/tokens.css`、`styles/themes.css`、`styles/legacy-base.css`（legacy-base.css 不含全局标签选择器规则）。
15. `apps/web/src/styles/legacy-base.css` 存在，只含 `.skip`、`.hidden`、`.sr`、`.ic*`、`.tnum`、`.mono`、`.serif`、`.eyebrow*`、`.page-sub` 等工具类，不含 `*`、`html`、`body`、`button`、`input`、`a`、`svg`、`h1/h2/h3/p`、`:focus-visible`、`::selection` 选择器。
16. `apps/web/src/router/modules/rdw.spec.ts` 存在，断言旧路由全部页面在 rdw 模块中、permission/roles 一致、详情页 showLink=false、菜单分组与旧 menu.ts 一致。
17. `apps/web/src/store/modules/user.spec.ts` 存在，覆盖 loginByUsername / logOut / handRefreshToken 三个用例。
18. `apps/web/src/views/LoginView.spec.ts` 保留全部 6 个原有用例名，测试通过。
19. `pnpm --filter @rdw/web typecheck` 通过。
20. `pnpm --filter @rdw/web test` 通过。
21. `pnpm --filter @rdw/web build` 通过。
22. 用 5 个演示账号登录，侧栏菜单与旧版一致，所有旧页面能在新外框里打开。