# TPL-01 第 0 轮 product 提示词（2026-12-15 18:28:56 北京时间）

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

# TPL-01 引入 pure-admin-thin 外框并挂入现有页面（路由、登录、会话衔接）
【用户 12/15 17:47 的决定】不再一页一页从头设计、从头写，直接抄一套成熟开源前端当底子：pure-admin-thin（MIT，github.com/pure-admin/pure-admin-thin，Vue3+Vite+Element Plus+TS+Pinia+Tailwind）。我们现有的页面挂进它的外框，业务改造照旧交给 DeepSeek。主题改靛蓝主色、中性灰，风格贴近已确认的设计稿 P-02（工作台）、P-03（我的计划）。任务列表和详情不再单独出设计稿，直接用模板样式。
【已由总管机械完成（不用你做）】模板文件已拷进 apps/web：src/{layout,store,style,plugins,directives,assets,utils(auth/http/...),router/utils.ts,router/modules/{error,remaining}.ts,config/index.ts,components/Re*,views/error,views/login-template}，build/、types/、public/platform-config.json（标题改为研发工作台，EpThemeColor=#4f46e5）、vite.config.ts（已去掉 mock 与 code-inspector，已加 /api 代理）、tsconfig（已放宽 strict，供模板代码用）、依赖已装。模板原样的 router/index.ts 与 main.ts 已覆盖了旧文件；旧的路由表原文在 docs/design/_legacy-router-index.ts.txt（参考资料里有，是旧文件原文）。
【本任务（TPL-01）：让模板外框能登录并显示我们现有的全部页面】逐项写规格：
1. 新建静态路由模块 apps/web/src/router/modules/rdw.ts（模板的 router/index.ts 会自动 import.meta.glob 收进 modules 目录）：把旧路由表里 AppShell 之下的每个页面（路径、name、组件、title、permission）搬成模板的路由格式，菜单分组按 docs/design/ui-guidelines.md「工作 / 审批与结算 / 协作 / 设置」做成一级菜单+子菜单（参考 docs/design/_template-ref/home.ts.txt 的写法：parent 路由 component 用模板的 Layout、meta.title/icon/rank、children）；详情/新建这类非菜单页 meta.showLink=false；每个页面的权限用 meta.roles=[旧的 permission 码]（模板守卫用 meta.roles 与 userInfo.roles 比较，这里把「用户有效权限码列表」当作 roles 存进去，所以菜单和路由权限自动生效，不用改模板守卫）。图标用模板的 iconify 离线写法（icon 字符串如 "ri/home-line"，以 home.ts.txt 为准；本项目只装了 @iconify-json/ri 与 ep 两个图标集）。菜单项与旧 config/menu.ts 一一对应，不得比原来多露菜单。
2. 登录：把 views/LoginView.vue 改成模板登录页的样子（参考 views/login-template/index.vue，也在参考资料里），但表单字段/校验/错误提示/「首次登录强制改密」等现有行为保持（以现有 LoginView.vue 与 LoginView.spec.ts 为准，保留全部用例名，只改选择器）；提交时仍调用现有 stores/session.ts 的 login（调用 api/auth.ts），成功后把用户信息写入模板的登录态：调用 utils/auth.ts 的 setToken（accessToken 写固定占位字符串 "session-cookie"，不放真实令牌；roles=session 里该用户的有效权限码数组；username、nickname=displayName；expires 设为未来 7 天），再跳首页。views/login-template 目录里的内容本任务只读参考，规格里写清完成后由总管删除。
3. 模板 store/modules/user.ts 的 loginByUsername、handRefreshToken 不再调用模板 mock 接口（api/user.ts 与 api/routes.ts 重写：getAsyncRoutes 直接返回 {success:true,data:[]} 不发请求；api/user.ts 只保留类型）；logOut 要同时调用现有 session store 的 logout（清服务端会话），再 removeToken 与跳登录。lay-navbar / useNav 里的退出按钮走这条路径。
4. 刷新页面恢复：模板守卫靠 localStorage 里的 userKey 判断已登录；而我们的 session store 在内存里。规格要写清：守卫放行后（已登录）若 session store 还没有用户信息，先调用现有 session 的恢复函数（以 stores/session.ts 现有函数为准，如 fetchMe/restore）；失败（401）则 removeToken 并跳 /login。接口 401 时现有 api/client.ts 的处理保持。
5. main.ts：以模板 main.ts 为基础，保留；去掉对已删除旧文件的引用；额外引入我们旧页面依赖的样式 styles/tokens.css、styles/themes.css、styles/base.css（先对照 base.css 里是否有全局选择器会破坏模板布局，规格里要列出判断：只引入不冲突的部分，冲突的部分写明如何处理，如把 base.css 里与 body/html/#app/a/button 等全局标签有关的规则去掉后另存为 styles/legacy-base.css，并只在 legacy 页面需要时用）；不再引入 styles/element-theme.css 和全量 ElementPlus 注册（模板有自己的 useElementPlus）。旧 stores/index.ts 的 createAppPinia 不再被 main 使用，但 stores/session.ts 等仍可用（模板的 pinia 实例是全局活动实例）。
6. 旧的 layouts/AppShell.vue 与 AppShell.spec.ts 由总管本任务之外删除；router/index.spec.ts 已被总管搬走（旧路由守卫测试作废），本任务新写 router/modules/rdw.spec.ts：断言旧路由表里每个页面都在 rdw 模块里且 permission/roles 一致、详情页 showLink=false、菜单分组与旧 menu.ts 一致。再给 user store 的登录/登出写 spec。
7. 不做：不改任何 views（除 LoginView）与 components（业务页面保持原样，下一步再逐页改造）；不改 api/client.ts、api/auth.ts、stores/session.ts；不改后端。
8. 验收：pnpm --filter @rdw/web typecheck/test/build 全绿（lint 对模板目录已忽略）；用 5 个演示账号能登录，侧栏菜单与旧版一致，所有旧页面能在新外框里打开。

## 参考资料（原文）
### docs/design/_legacy-router-index.ts.txt
~~~
import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
  type RouterHistory,
} from 'vue-router';
import AppShell from '../layouts/AppShell.vue';
import { useSessionStore } from '../stores/session';

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('../views/ForbiddenView.vue'),
    meta: { public: true, title: '无权限访问' },
  },
  {
    path: '/',
    component: AppShell,
    redirect: '/dashboard',
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: { title: '工作台', permission: 'workbench.view' },
      },
      {
        path: 'my-work',
        name: 'my-work',
        component: () => import('../views/MyWorkView.vue'),
        meta: { title: '我的计划与任务', permission: 'mywork.view' },
      },
      {
        path: 'team-plan',
        name: 'team-plan',
        component: () => import('../views/TeamPlanView.vue'),
        meta: { title: '团队计划', permission: 'team_plan.view' },
      },
      {
        path: 'tasks/new',
        name: 'task-new',
        component: () => import('../views/NewTaskView.vue'),
        meta: { title: '新建任务', permission: 'task.create' },
      },
      {
        path: 'tasks/:id',
        name: 'task-detail',
        component: () => import('../views/TaskDetailView.vue'),
        meta: { title: '任务详情', permission: 'mywork.view' },
      },
      {
        path: 'acceptance',
        name: 'acceptance',
        component: () => import('../views/AcceptanceView.vue'),
        meta: { title: '验收中心', permission: 'acceptance.review' },
      },
      {
        path: 'settlement',
        name: 'settlement',
        component: () => import('../views/SettlementView.vue'),
        meta: { title: '结算中心', permission: 'settlement.view' },
      },
      {
        path: 'my-points',
        name: 'my-points',
        component: () => import('../views/MyPointsView.vue'),
        meta: { title: '我的积分与结算', permission: 'points.view' },
      },
      {
        path: 'notifications',
        name: 'notifications',
        component: () => import('../views/NotificationsView.vue'),
        meta: { title: '消息中心', permission: 'notification.view' },
      },
      {
        path: 'suggestions',
        name: 'suggestions',
        component: () => import('../views/SuggestionsView.vue'),
        meta: { title: '工作建议', permission: 'suggestions.view' },
      },
      {
        path: 'support',
        name: 'support',
        component: () => import('../views/support/SupportListView.vue'),
        meta: { title: '支持中心', permission: 'support.view' },
      },
      {
        path: 'support/new',
        name: 'support-new',
        component: () => import('../views/support/SupportNewView.vue'),
        meta: { title: '新建支持单', permission: 'support.create' },
      },
      {
        path: 'support/:id',
        name: 'support-detail',
        component: () => import('../views/support/SupportDetailView.vue'),
        meta: { title: '支持单详情', permission: 'support.view' },
      },
      {
        path: 'content-demand',
        name: 'content-demand',
        component: () => import('../views/ContentDemandView.vue'),
        meta: { title: '内容需求', permission: 'content.request.view' },
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { title: '个人中心', requiresAuth: true },
      },
      {
        path: 'settings',
        component: () => import('../views/settings/SettingsLayout.vue'),
        meta: { title: '设置', permission: 'settings.view' },
        children: [
          {
            path: '',
            redirect: '/settings/users',
          },
          {
            path: 'users',
            name: 'settings-users',
            component: () => import('../views/settings/UsersView.vue'),
            meta: { title: '用户管理', permission: 'user.manage' },
          },
          {
            path: 'org-units',
            name: 'settings-org-units',
            component: () => import('../views/settings/OrgUnitsView.vue'),
            meta: { title: '组织管理', permission: 'user.manage' },
          },
          {
            path: 'roles',
            name: 'settings-roles',
            component: () => import('../views/settings/RolesView.vue'),
            meta: { title: '角色与权限', permission: 'role.manage' },
          },
          {
            path: 'work-types',
            name: 'settings-work-types',
            component: () => import('../views/settings/WorkTypesView.vue'),
            meta: { title: '工作类型', permission: 'config.admin' },
          },
          {
            path: 'params',
            name: 'settings-params',
            component: () => import('../views/settings/ParamsView.vue'),
            meta: { title: '规则参数', permission: 'config.admin' },
          },
          {
            path: 'calendar',
            name: 'settings-calendar',
            component: () => import('../views/settings/CalendarView.vue'),
            meta: { title: '工作日历', permission: 'config.admin' },
          },
          {
            path: 'init',
            name: 'settings-init',
            component: () => import('../views/settings/InitView.vue'),
            meta: { title: '初始化', permission: 'config.admin' },
          },
          {
            path: 'ai',
            name: 'settings-ai',
            component: () => import('../views/settings/AiSettingsView.vue'),
            meta: { title: 'AI 设置', permission: 'settings.ai' },
          },
        ],
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
];

export function createAppRouter(history: RouterHistory) {
  const router = createRouter({
    history,
    routes,
  });

  router.beforeEach(async (to) => {
    const sessionStore = useSessionStore();

    if (to.meta.public === true) {
      return true;
    }

    if (!sessionStore.isLoggedIn) {
      try {
        await sessionStore.fetchMe();
      } catch {
        return { path: '/login', query: { redirect: to.fullPath } };
      }

      if (!sessionStore.isLoggedIn) {
        return { path: '/login', query: { redirect: to.fullPath } };
      }
    }

    if (typeof to.meta.permission === 'string' && !sessionStore.hasPermission(to.meta.permission)) {
      return { path: '/403' };
    }

    return true;
  });

  return router;
}

export const router = createAppRouter(createWebHistory());

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    public?: boolean;
    permission?: string;
    requiresAuth?: boolean;
  }
}

~~~

### docs/design/ui-guidelines.md
~~~
# 研发工作台 UI 设计规范（改版用）

日期：2026-12-15。用户 12/15 决定：前端不再强制与老板提供的原型一致，改为现代 SaaS 后台风格；后端接口、请求参数和返回字段不变。
说明：按 12/11 流程第 3 步应先出 UI 设计稿；本次交付时间紧，用本规范和逐页截图审核代替设计稿（偏差已记入 progress.md）。

## 1. 调研来源

| 项目 | 技术栈 | 借鉴点 |
|---|---|---|
| Vben Admin 5（约 3.4 万星） | Vue3 + shadcn 风格 + Tailwind，monorepo | 布局拆成 layout-ui / menu-ui / tabs-ui；侧栏可折叠、折叠后只显示图标并带 tooltip；顶栏放面包屑、全屏、主题、用户下拉；语义化 CSS 变量（background / foreground / card / border / primary / muted）支持明暗两套 |
| Soybean Admin（约 1.5 万星） | Vue3 + Naive UI + UnoCSS | 布局模块化：global-sider、global-header、global-breadcrumb、global-tab、global-content；主题变量分层（primary/info/success/warning/error 各 50–950 色阶，container 与 layout 两种背景）；一键切换明暗；卡片式内容区 |
| vue-pure-admin（约 2.1 万星） | Vue3 + Element Plus | 侧栏 + 顶栏 + 多标签页；表格工具栏（刷新、密度、列设置）；通知下拉；整体紧凑、信息密度高 |
| Art Design Pro（约 6 千星） | Vue3 + Element Plus + Tailwind | 强调视觉与体验：圆角卡片、统计卡片（数值 + 趋势 + 图标）、待办列表、表格头部工具条、流畅的主题切换动画；工作台由「统计卡 + 图表 + 待办」组成 |
| shadcn-vue | Vue3 + Tailwind，复制源码式组件 | 中性色为主、细边框、少阴影；Button / Badge / Card / Table / Empty / Skeleton / Toast / Dialog 的简洁样式；Badge 用浅底深字表示状态 |

结论：这些后台的共同点是「左侧分组导航 + 顶栏（面包屑、通知、用户）+ 中性背景上的圆角卡片 + 表格工具条 + 明暗主题」。本项目按这个方向改，不引入新组件库（现有基础组件已覆盖，避免依赖变动带来的不稳定），但组件外观对齐 shadcn 风格。

## 2. 设计令牌（CSS 变量）

- 背景：页面底色用中性浅灰（如 #f8fafc / zinc-50），卡片和侧栏用白色；深色主题用 zinc-950 底、zinc-900 卡片。
- 文字：主文字 zinc-900，次要文字 zinc-500，弱化文字 zinc-400；深色主题反过来。
- 主色：只用一个主色（建议 zinc-900 黑或 blue-600），用于主按钮、选中菜单、链接；状态色：成功 green、警告 amber、危险 red、信息 blue，均用「浅底 + 深字」。
- 边框：1px 细边框（zinc-200），阴影最多用于弹层（下拉、对话框、toast）。
- 圆角：卡片 12px，按钮和输入框 8px，徽标胶囊形。
- 间距：4 / 8 / 12 / 16 / 24 / 32。页面内边距 24px，卡片内边距 16–20px。
- 字号：正文 14px，辅助 12px，页面标题 20px，卡片标题 16px，数字卡数值 28px。字体：Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif（不加载外部字体）。
- 动效：150–200ms，颜色和透明度过渡，不做大幅位移。

## 3. 布局外壳

- 左侧导航宽 240px，可折叠到 64px（只显示图标，悬停显示名称）；折叠状态记在 localStorage。
- 导航按分组排列，分组标题小号灰字：「工作」（工作台、我的计划与任务、团队计划、新建任务）、「审批与结算」（验收中心、结算中心、我的积分与结算）、「协作」（支持中心、内容需求、工作建议、消息中心）、「设置」（用户管理、角色与权限、组织、工作类型、规则参数、工作日历、初始化、AI 设置）。菜单项 = 线性图标 + 文字，当前项用浅底 + 主色文字。菜单仍按角色和权限显示，不能比原来多露菜单。
- 顶栏高 56px：左侧折叠按钮 + 面包屑；右侧消息铃铛（带未读数）、明暗切换、用户菜单（姓名、角色、退出）。
- 内容区左右 24px 内边距；页面顶部统一用 PageHeader（标题 + 一句说明 + 右侧主操作）。
- 原右上角四套主题（青春 / 极蓝 / 暖砂 / 夜里）改为浅色、深色两种；旧的 data-theme 值要兼容映射，避免本地已存的旧值导致样式丢失。

## 4. 基础组件

- Button：primary（主色底白字）、secondary（白底细边框）、ghost（无底）、danger；尺寸 sm / md；加载中显示 spinner 并禁用。
- Card：白底、细边框、圆角 12px、无阴影；可带标题栏和右侧操作。
- Badge：状态徽标，浅底深字，按状态映射颜色（草稿灰、进行中蓝、待验收琥珀、已验收绿、退回/阻塞红、已关闭灰）。
- Table：表头吸顶、表头浅灰底、行悬停浅底、数字右对齐、操作列放行内文字按钮或「…」菜单；上方是筛选条（搜索、下拉、日期），下方是分页。
- EmptyState：图标 + 原因说明 + 下一步按钮（例如「暂无任务」+「新建任务」）。
- Skeleton：列表和卡片加载时显示灰色骨架块。
- Toast：右上角弹出，成功绿、失败红，3 秒自动消失。
- 对话框：危险操作（删除、驳回、作废、发布结算）必须二次确认，确认按钮用 danger。

## 5. 工作台

- 每个角色顶部一排关键数字卡（3–5 张）：标题、数值、单位，必要时附一句说明；卡片可点击进入对应列表。
- 下方左侧「我待处理」列表（待验收、待评估、待确认等，按角色不同），右侧「本月任务 / 通知」。
- BOSS 和经理看到全公司 / 团队范围的数据；工程师看到本人数据；销售看到支持单和内容需求。

## 6. 表单

- 标签在输入框上方，必填标红星；错误信息显示在字段下方。
- 表单底部操作区右对齐：取消（secondary）+ 提交（primary）。
- 日期范围继续使用现有 DateRangePicker。

## 7. 可用性要求

- 支持中心：内部人员（非销售）默认打开「内部支持」标签；销售默认「我提交的支持单」。
- 空状态不能只写「暂无数据」，要说明原因并给下一步。
- 权限不足时不显示按钮，而不是点了才报错；接口 403 的提示要说明是权限问题。
- 所有可点击元素有 hover 和 focus-visible 样式。

## 8. 审核要求

- 每批截 5 个角色的首页和关键页面，检查错位、遮挡、空白、文字溢出、深色主题对比度。
- 四项检查、冒烟测试、浏览器完整演示全部通过后才合入；按钮文字变化时同步更新 rd-ui 演示脚本。

~~~

### docs/design/_template-ref/home.ts.txt
~~~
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

~~~

### docs/design/_template-ref/login-index.vue.txt
~~~
<script setup lang="ts">
import Motion from "./utils/motion";
import { useRouter } from "vue-router";
import { message } from "@/utils/message";
import { loginRules } from "./utils/rule";
import { ref, reactive, toRaw } from "vue";
import { debounce } from "@pureadmin/utils";
import { useNav } from "@/layout/hooks/useNav";
import { useEventListener } from "@vueuse/core";
import type { FormInstance } from "element-plus";
import { useLayout } from "@/layout/hooks/useLayout";
import { useUserStoreHook } from "@/store/modules/user";
import { initRouter, getTopMenu } from "@/router/utils";
import { bg, avatar, illustration } from "./utils/static";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { useDataThemeChange } from "@/layout/hooks/useDataThemeChange";

import dayIcon from "@/assets/svg/day.svg?component";
import darkIcon from "@/assets/svg/dark.svg?component";
import Lock from "~icons/ri/lock-fill";
import User from "~icons/ri/user-3-fill";

defineOptions({
  name: "Login"
});

const router = useRouter();
const loading = ref(false);
const disabled = ref(false);
const ruleFormRef = ref<FormInstance>();

const { initStorage } = useLayout();
initStorage();

const { dataTheme, overallStyle, dataThemeChange } = useDataThemeChange();
dataThemeChange(overallStyle.value);
const { title } = useNav();

const ruleForm = reactive({
  username: "admin",
  password: "admin123"
});

const onLogin = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  await formEl.validate(valid => {
    if (valid) {
      loading.value = true;
      useUserStoreHook()
        .loginByUsername({
          username: ruleForm.username,
          password: ruleForm.password
        })
        .then(res => {
          if (res.success) {
            // 获取后端路由
            return initRouter().then(() => {
              disabled.value = true;
              router
                .push(getTopMenu(true).path)
                .then(() => {
                  message("登录成功", { type: "success" });
                })
                .finally(() => (disabled.value = false));
            });
          } else {
            message("登录失败", { type: "error" });
          }
        })
        .finally(() => (loading.value = false));
    }
  });
};

const immediateDebounce: any = debounce(
  formRef => onLogin(formRef),
  1000,
  true
);

useEventListener(document, "keydown", ({ code }) => {
  if (
    ["Enter", "NumpadEnter"].includes(code) &&
    !disabled.value &&
    !loading.value
  )
    immediateDebounce(ruleFormRef.value);
});
</script>

<template>
  <div class="select-none">
    <img :src="bg" class="wave" />
    <div class="flex-c absolute right-5 top-3">
      <!-- 主题 -->
      <el-switch
        v-model="dataTheme"
        inline-prompt
        :active-icon="dayIcon"
        :inactive-icon="darkIcon"
        @change="dataThemeChange"
      />
    </div>
    <div class="login-container">
      <div class="img">
        <component :is="toRaw(illustration)" />
      </div>
      <div class="login-box">
        <div class="login-form">
          <avatar class="avatar" />
          <Motion>
            <h2 class="outline-hidden">{{ title }}</h2>
          </Motion>

          <el-form
            ref="ruleFormRef"
            :model="ruleForm"
            :rules="loginRules"
            size="large"
          >
            <Motion :delay="100">
              <el-form-item
                :rules="[
                  {
                    required: true,
                    message: '请输入账号',
                    trigger: 'blur'
                  }
                ]"
                prop="username"
              >
                <el-input
                  v-model="ruleForm.username"
                  clearable
                  placeholder="账号"
                  :prefix-icon="useRenderIcon(User)"
                />
              </el-form-item>
            </Motion>

            <Motion :delay="150">
              <el-form-item prop="password">
                <el-input
                  v-model="ruleForm.password"
                  clearable
                  show-password
                  placeholder="密码"
                  :prefix-icon="useRenderIcon(Lock)"
                />
              </el-form-item>
            </Motion>

            <Motion :delay="250">
              <el-button
                class="w-full mt-4!"
                size="default"
                type="primary"
                :loading="loading"
                :disabled="disabled"
                @click="onLogin(ruleFormRef)"
              >
                登录
              </el-button>
            </Motion>
          </el-form>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url("@/style/login.css");
</style>

<style lang="scss" scoped>
:deep(.el-input-group__append, .el-input-group__prepend) {
  padding: 0;
}
</style>

~~~

### docs/design/_template-ref/remaining.ts.txt
~~~
const Layout = () => import("@/layout/index.vue");

export default [
  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/login/index.vue"),
    meta: {
      title: "登录",
      showLink: false
    }
  },
  // 全屏403（无权访问）页面
  {
    path: "/access-denied",
    name: "AccessDenied",
    component: () => import("@/views/error/403.vue"),
    meta: {
      title: "403",
      showLink: false
    }
  },
  // 全屏500（服务器出错）页面
  {
    path: "/server-error",
    name: "ServerError",
    component: () => import("@/views/error/500.vue"),
    meta: {
      title: "500",
      showLink: false
    }
  },
  {
    path: "/redirect",
    component: Layout,
    meta: {
      title: "加载中...",
      showLink: false
    },
    children: [
      {
        path: "/redirect/:path(.*)",
        name: "Redirect",
        component: () => import("@/layout/redirect.vue")
      }
    ]
  }
] satisfies Array<RouteConfigsTable>;

~~~

### apps/web/src/config/menu.ts
~~~
export interface MenuItem {
  key: string;
  label: string;
  icon?: string;
  path: string;
  permission?: string;
  children?: MenuItem[];
  hidden?: boolean;
}

export const menuItems: MenuItem[] = [
  {
    key: 'dashboard',
    label: '工作台',
    path: '/dashboard',
    permission: 'workbench.view',
  },
  {
    key: 'my-work',
    label: '我的计划与任务',
    path: '/my-work',
    permission: 'mywork.view',
  },
  {
    key: 'team-plan',
    label: '团队计划',
    path: '/team-plan',
    permission: 'team_plan.view',
  },
  {
    key: 'task-create',
    label: '新建任务',
    path: '/tasks/new',
    permission: 'task.create',
  },
  {
    key: 'task-detail',
    label: '任务详情',
    path: '/tasks/:id',
    permission: 'mywork.view',
    hidden: true,
  },
  {
    key: 'acceptance',
    label: '验收中心',
    path: '/acceptance',
    permission: 'acceptance.review',
  },
  {
    key: 'settlement',
    label: '结算中心',
    path: '/settlement',
    permission: 'settlement.view',
  },
  {
    key: 'my-points',
    label: '我的积分与结算',
    path: '/my-points',
    permission: 'points.view',
  },
  {
    key: 'notifications',
    label: '消息中心',
    path: '/notifications',
    permission: 'notification.view',
  },
  {
    key: 'suggestions/view',
    label: '工作建议',
    path: '/suggestions',
    permission: 'suggestions.view',
  },
  {
    key: 'support/view',
    label: '支持中心',
    path: '/support',
    permission: 'support.view',
  },
  {
    key: 'content-demand',
    label: '内容需求',
    path: '/content-demand',
    permission: 'content.request.view',
  },
  {
    key: 'support/new',
    label: '新建支持单',
    path: '/support/new',
    permission: 'support.create',
    hidden: true,
  },
  {
    key: 'profile',
    label: '个人中心',
    path: '/profile',
  },
  {
    key: 'settings',
    label: '设置',
    path: '/settings/users',
    permission: 'settings.view',
    children: [
      {
        key: 'settings-users',
        label: '用户管理',
        path: '/settings/users',
        permission: 'user.manage',
      },
      {
        key: 'settings-roles',
        label: '角色与权限',
        path: '/settings/roles',
        permission: 'role.manage',
      },
      {
        key: 'settings-work-types',
        label: '工作类型',
        path: '/settings/work-types',
        permission: 'config.admin',
      },
      {
        key: 'settings-params',
        label: '规则参数',
        path: '/settings/params',
        permission: 'config.admin',
      },
      {
        key: 'settings-calendar',
        label: '工作日历',
        path: '/settings/calendar',
        permission: 'config.admin',
      },
      {
        key: 'settings-init',
        label: '初始化',
        path: '/settings/init',
        permission: 'config.admin',
      },
      {
        key: 'settings-ai',
        label: 'AI 设置',
        path: '/settings/ai',
        permission: 'settings.ai',
      },
    ],
  },
];

~~~

### apps/web/src/stores/session.ts
~~~
import type { RoleCode } from '@rdw/shared';
import { defineStore } from 'pinia';
import {
  getMe as getMeApi,
  login as loginApi,
  logout as logoutApi,
  type LoginPayload,
  type LoginResponse,
  type MeResponse,
} from '../api/auth';

export interface SessionUser {
  id: number;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}

const ROLE_CODES: readonly string[] = ['boss', 'manager', 'group_leader', 'engineer', 'sales_ops'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === 'string' && ROLE_CODES.includes(value);
}

function parseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

function parseScopes(value: unknown): Record<string, string> {
  if (!isRecord(value)) {
    return {};
  }
  const scopes: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string') {
      scopes[key] = item;
    }
  }
  return scopes;
}

function parseSessionUser(value: unknown): SessionUser {
  if (!isRecord(value)) {
    throw new Error('无效的用户响应');
  }

  const id = value.id;
  const username = value.username;
  const displayName = value.displayName;
  const mustChangePassword = value.mustChangePassword;

  if (
    typeof id !== 'number' ||
    typeof username !== 'string' ||
    typeof displayName !== 'string' ||
    typeof mustChangePassword !== 'boolean'
  ) {
    throw new Error('无效的用户字段');
  }

  return { id, username, displayName, mustChangePassword };
}

function parseMeResponse(value: unknown): {
  user: SessionUser;
  roles: RoleCode[];
  permissions: string[];
  scopes: Record<string, string>;
} {
  if (!isRecord(value) || !isRecord(value.user)) {
    throw new Error('无效的 /auth/me 响应');
  }

  return {
    user: parseSessionUser(value.user),
    roles: Array.isArray(value.roles) ? value.roles.filter(isRoleCode) : [],
    permissions: parseStringArray(value.permissions),
    scopes: parseScopes(value.scopes),
  };
}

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
    async fetchMe(): Promise<void> {
      this.loading = true;
      try {
        const data: MeResponse = await getMeApi();
        const parsed = parseMeResponse(data);
        this.user = parsed.user;
        this.roles = parsed.roles;
        this.permissions = parsed.permissions;
        this.scopes = parsed.scopes;
      } catch (error) {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
        throw error;
      } finally {
        this.loading = false;
      }
    },
    async login(payload: LoginPayload): Promise<void> {
      this.loading = true;
      try {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};

        const loginResponse: LoginResponse = await loginApi(payload);
        this.user = parseSessionUser(loginResponse.user);

        if (Array.isArray(loginResponse.roles)) {
          this.roles = loginResponse.roles.filter(isRoleCode);
        }

        const meData: MeResponse = await getMeApi();
        const parsed = parseMeResponse(meData);
        this.user = parsed.user;
        this.roles = parsed.roles;
        this.permissions = parsed.permissions;
        this.scopes = parsed.scopes;
      } catch (error) {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
        throw error;
      } finally {
        this.loading = false;
      }

      const { router } = await import('../router');
      await router.push('/');
    },
    async logout(): Promise<void> {
      try {
        await logoutApi();
      } catch {
        // 即使服务端登出失败也清理本地状态，避免残留登录态。
      } finally {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
      }

      try {
        const { router } = await import('../router');
        await router.push('/login');
      } catch {
        // 路由跳转失败不抛出，避免本地清理后被误判为登出失败。
      }
    },
    hasPermission(code: string): boolean {
      return this.permissions.includes(code) || this.permissions.includes('*');
    },
  },
});

~~~

### apps/web/src/api/auth.ts
~~~
import { get, post } from './client';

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

~~~

### apps/web/src/router/index.ts
~~~
// import "@/utils/sso";
import Cookies from "js-cookie";
import { getConfig } from "@/config";
import NProgress from "@/utils/progress";
import { buildHierarchyTree } from "@/utils/tree";
import remainingRouter from "./modules/remaining";
import { useMultiTagsStoreHook } from "@/store/modules/multiTags";
import { usePermissionStoreHook } from "@/store/modules/permission";
import {
  isUrl,
  openLink,
  cloneDeep,
  isAllEmpty,
  storageLocal
} from "@pureadmin/utils";
import {
  ascending,
  getTopMenu,
  initRouter,
  isOneOfArray,
  getHistoryMode,
  findRouteByPath,
  handleAliveRoute,
  formatTwoStageRoutes,
  formatFlatteningRoutes
} from "./utils";
import {
  type Router,
  type RouteRecordRaw,
  type RouteComponent,
  createRouter
} from "vue-router";
import {
  type DataInfo,
  userKey,
  removeToken,
  multipleTabsKey
} from "@/utils/auth";

/** 自动导入全部静态路由，无需再手动引入！匹配 src/router/modules 目录（任何嵌套级别）中具有 .ts 扩展名的所有文件，除了 remaining.ts 文件
 * 如何匹配所有文件请看：https://github.com/mrmlnc/fast-glob#basic-syntax
 * 如何排除文件请看：https://cn.vitejs.dev/guide/features.html#negative-patterns
 */
const modules: Record<string, any> = import.meta.glob(
  ["./modules/**/*.ts", "!./modules/**/remaining.ts"],
  {
    eager: true
  }
);

/** 原始静态路由（未做任何处理） */
const routes = [];

Object.keys(modules).forEach(key => {
  routes.push(modules[key].default);
});

/** 导出处理后的静态路由（三级及以上的路由全部拍成二级） */
export const constantRoutes: Array<RouteRecordRaw> = formatTwoStageRoutes(
  formatFlatteningRoutes(buildHierarchyTree(ascending(routes.flat(Infinity))))
);

/** 初始的静态路由，用于退出登录时重置路由 */
const initConstantRoutes: Array<RouteRecordRaw> = cloneDeep(constantRoutes);

/** 用于渲染菜单，保持原始层级 */
export const constantMenus: Array<RouteComponent> = ascending(
  routes.flat(Infinity)
).concat(...remainingRouter);

/** 不参与菜单的路由 */
export const remainingPaths = Object.keys(remainingRouter).map(v => {
  return remainingRouter[v].path;
});

/** 创建路由实例 */
export const router: Router = createRouter({
  history: getHistoryMode(import.meta.env.VITE_ROUTER_HISTORY),
  routes: constantRoutes.concat(...(remainingRouter as any)),
  strict: true,
  scrollBehavior(to, from, savedPosition) {
    return new Promise(resolve => {
      if (savedPosition) {
        return savedPosition;
      } else {
        if (from.meta.saveSrollTop) {
          const top: number =
            document.documentElement.scrollTop || document.body.scrollTop;
          resolve({ left: 0, top });
        }
      }
    });
  }
});

/** 记录已经加载的页面路径 */
const loadedPaths = new Set<string>();

/** 重置已加载页面记录 */
export function resetLoadedPaths() {
  loadedPaths.clear();
}

/** 重置路由 */
export function resetRouter() {
  router.clearRoutes();
  for (const route of initConstantRoutes.concat(...(remainingRouter as any))) {
    router.addRoute(route);
  }
  router.options.routes = formatTwoStageRoutes(
    formatFlatteningRoutes(buildHierarchyTree(ascending(routes.flat(Infinity))))
  );
  usePermissionStoreHook().clearAllCachePage();
  resetLoadedPaths();
}

/** 路由白名单 */
const whiteList = ["/login"];

const { VITE_HIDE_HOME } = import.meta.env;

router.beforeEach((to: ToRouteType, _from, next) => {
  to.meta.loaded = loadedPaths.has(to.path);

  if (!to.meta.loaded) {
    NProgress.start();
  }

  if (to.meta?.keepAlive) {
    handleAliveRoute(to, "add");
    // 页面整体刷新和点击标签页刷新
    if (_from.name === undefined || _from.name === "Redirect") {
      handleAliveRoute(to);
    }
  }
  const userInfo = storageLocal().getItem<DataInfo<number>>(userKey);
  const externalLink = isUrl(to?.name as string);
  if (!externalLink) {
    to.matched.some(item => {
      if (!item.meta.title) return "";
      const Title = getConfig().Title;
      if (Title) document.title = `${item.meta.title} | ${Title}`;
      else document.title = item.meta.title as string;
    });
  }
  /** 如果已经登录并存在登录信息后不能跳转到路由白名单，而是继续保持在当前页面 */
  function toCorrectRoute() {
    whiteList.includes(to.fullPath) ? next(_from.fullPath) : next();
  }
  if (Cookies.get(multipleTabsKey) && userInfo) {
    // 无权限跳转403页面
    if (to.meta?.roles && !isOneOfArray(to.meta?.roles, userInfo?.roles)) {
      next({ path: "/error/403" });
    }
    // 开启隐藏首页后在浏览器地址栏手动输入首页welcome路由则跳转到404页面
    if (VITE_HIDE_HOME === "true" && to.fullPath === "/welcome") {
      next({ path: "/error/404" });
    }
    if (_from?.name) {
      // name为超链接
      if (externalLink) {
        openLink(to?.name as string);
        NProgress.done();
      } else {
        toCorrectRoute();
      }
    } else {
      // 刷新
      if (
        usePermissionStoreHook().wholeMenus.length === 0 &&
        to.path !== "/login"
      ) {
        initRouter().then((router: Router) => {
          if (!useMultiTagsStoreHook().getMultiTagsCache) {
            const { path } = to;
            const route = findRouteByPath(
              path,
              router.options.routes[0].children
            );
            getTopMenu(true);
            // query、params模式路由传参数的标签页不在此处处理
            if (route && route.meta?.title) {
              if (isAllEmpty(route.parentId) && route.meta?.backstage) {
                // 此处为动态顶级路由（目录）
                const { path, name, meta } = route.children[0];
                useMultiTagsStoreHook().handleTags("push", {
                  path,
                  name,
                  meta
                });
              } else {
                const { path, name, meta } = route;
                useMultiTagsStoreHook().handleTags("push", {
                  path,
                  name,
                  meta
                });
              }
            }
          }
          // 确保动态路由完全加入路由列表并且不影响静态路由（注意：动态路由刷新时router.beforeEach可能会触发两次，第一次触发动态路由还未完全添加，第二次动态路由才完全添加到路由列表，如果需要在router.beforeEach做一些判断可以在to.name存在的条件下去判断，这样就只会触发一次）
          if (isAllEmpty(to.name)) router.push(to.fullPath);
        });
      }
      toCorrectRoute();
    }
  } else {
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

router.afterEach(to => {
  loadedPaths.add(to.path);
  NProgress.done();
});

export default router;

~~~

### apps/web/src/router/utils.ts
~~~
import {
  type RouterHistory,
  type RouteRecordRaw,
  type RouteComponent,
  createWebHistory,
  createWebHashHistory
} from "vue-router";
import { router } from "./index";
import { isProxy, toRaw } from "vue";
import { useTimeoutFn } from "@vueuse/core";
import {
  isString,
  cloneDeep,
  isAllEmpty,
  intersection,
  storageLocal,
  isIncludeAllChildren
} from "@pureadmin/utils";
import { getConfig } from "@/config";
import { buildHierarchyTree } from "@/utils/tree";
import { userKey, type DataInfo } from "@/utils/auth";
import { type menuType, routerArrays } from "@/layout/types";
import { useMultiTagsStoreHook } from "@/store/modules/multiTags";
import { usePermissionStoreHook } from "@/store/modules/permission";
const IFrame = () => import("@/layout/frame.vue");
// https://cn.vitejs.dev/guide/features.html#glob-import
const modulesRoutes = import.meta.glob("/src/views/**/*.{vue,tsx}");

// 动态路由
import { getAsyncRoutes } from "@/api/routes";

function handRank(routeInfo: any) {
  const { name, path, parentId, meta } = routeInfo;
  return isAllEmpty(parentId)
    ? isAllEmpty(meta?.rank) ||
      (meta?.rank === 0 && name !== "Home" && path !== "/")
      ? true
      : false
    : false;
}

/** 按照路由中meta下的rank等级升序来排序路由 */
function ascending(arr: any[]) {
  arr.forEach((v, index) => {
    // 当rank不存在时，根据顺序自动创建，首页路由永远在第一位
    if (handRank(v)) v.meta.rank = index + 2;
  });
  return arr.sort(
    (a: { meta: { rank: number } }, b: { meta: { rank: number } }) => {
      return a?.meta.rank - b?.meta.rank;
    }
  );
}

/** 过滤meta中showLink为false的菜单 */
function filterTree(data: RouteComponent[]) {
  const newTree = cloneDeep(data).filter(
    (v: { meta: { showLink: boolean } }) => v.meta?.showLink !== false
  );
  newTree.forEach(
    (v: { children }) => v.children && (v.children = filterTree(v.children))
  );
  return newTree;
}

/** 过滤children长度为0的的目录，当目录下没有菜单时，会过滤此目录，目录没有赋予roles权限，当目录下只要有一个菜单有显示权限，那么此目录就会显示 */
function filterChildrenTree(data: RouteComponent[]) {
  const newTree = cloneDeep(data).filter((v: any) => v?.children?.length !== 0);
  newTree.forEach(
    (v: { children }) => v.children && (v.children = filterTree(v.children))
  );
  return newTree;
}

/** 判断两个数组彼此是否存在相同值 */
function isOneOfArray(a: Array<string>, b: Array<string>) {
  return Array.isArray(a) && Array.isArray(b)
    ? intersection(a, b).length > 0
      ? true
      : false
    : true;
}

/** 从localStorage里取出当前登录用户的角色roles，过滤无权限的菜单 */
function filterNoPermissionTree(data: RouteComponent[]) {
  const currentRoles =
    storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [];
  const newTree = cloneDeep(data).filter((v: any) =>
    isOneOfArray(v.meta?.roles, currentRoles)
  );
  newTree.forEach(
    (v: any) => v.children && (v.children = filterNoPermissionTree(v.children))
  );
  return filterChildrenTree(newTree);
}

/** 通过指定 `key` 获取父级路径集合，默认 `key` 为 `path` */
function getParentPaths(value: string, routes: RouteRecordRaw[], key = "path") {
  // 深度遍历查找
  function dfs(routes: RouteRecordRaw[], value: string, parents: string[]) {
    for (let i = 0; i < routes.length; i++) {
      const item = routes[i];
      // 返回父级path
      if (item[key] === value) return parents;
      // children不存在或为空则不递归
      if (!item.children || !item.children.length) continue;
      // 往下查找时将当前path入栈
      parents.push(item.path);

      if (dfs(item.children, value, parents).length) return parents;
      // 深度遍历查找未找到时当前path 出栈
      parents.pop();
    }
    // 未找到时返回空数组
    return [];
  }

  return dfs(routes, value, []);
}

/** 查找对应 `path` 的路由信息 */
function findRouteByPath(path: string, routes: RouteRecordRaw[]) {
  let res = routes.find((item: { path: string }) => item.path == path);
  if (res) {
    return isProxy(res) ? toRaw(res) : res;
  } else {
    for (let i = 0; i < routes.length; i++) {
      if (
        routes[i].children instanceof Array &&
        routes[i].children.length > 0
      ) {
        res = findRouteByPath(path, routes[i].children);
        if (res) {
          return isProxy(res) ? toRaw(res) : res;
        }
      }
    }
    return null;
  }
}

/** 动态路由注册完成后，再添加全屏404（页面不存在）页面，避免刷新动态路由页面时误跳转到404页面 */
function addPathMatch() {
  if (!router.hasRoute("pathMatch")) {
    router.addRoute({
      path: "/:pathMatch(.*)*",
      name: "PageNotFound",
      component: () => import("@/views/error/404.vue"),
      meta: {
        title: "404",
        showLink: false
      }
    });
  }
}

/** 处理动态路由（后端返回的路由） */
function handleAsyncRoutes(routeList) {
  if (routeList.length === 0) {
    usePermissionStoreHook().handleWholeMenus(routeList);
  } else {
    formatFlatteningRoutes(addAsyncRoutes(routeList)).map(
      (v: RouteRecordRaw) => {
        // 防止重复添加路由
        if (
          router.options.routes[0].children.findIndex(
            value => value.path === v.path
          ) !== -1
        ) {
          return;
        } else {
          // 切记将路由push到routes后还需要使用addRoute，这样路由才能正常跳转
          router.options.routes[0].children.push(v);
          // 最终路由进行升序
          ascending(router.options.routes[0].children);
          if (!router.hasRoute(v?.name)) router.addRoute(v);
          const flattenRouters: any = router
            .getRoutes()
            .find(n => n.path === "/");
          // 保持router.options.routes[0].children与path为"/"的children一致，防止数据不一致导致异常
          flattenRouters.children = router.options.routes[0].children;
          router.addRoute(flattenRouters);
        }
      }
    );
    usePermissionStoreHook().handleWholeMenus(routeList);
  }
  if (!useMultiTagsStoreHook().getMultiTagsCache) {
    useMultiTagsStoreHook().handleTags("equal", [
      ...routerArrays,
      ...usePermissionStoreHook().flatteningRoutes.filter(
        v => v?.meta?.fixedTag
      )
    ]);
  }
  addPathMatch();
}

/** 初始化路由（`new Promise` 写法防止在异步请求中造成无限循环）*/
function initRouter() {
  if (getConfig()?.CachingAsyncRoutes) {
    // 开启动态路由缓存本地localStorage
    const key = "async-routes";
    const asyncRouteList = storageLocal().getItem(key) as any;
    if (asyncRouteList && asyncRouteList?.length > 0) {
      return new Promise(resolve => {
        handleAsyncRoutes(asyncRouteList);
        resolve(router);
      });
    } else {
      return new Promise(resolve => {
        getAsyncRoutes().then(({ data }) => {
          handleAsyncRoutes(cloneDeep(data));
          storageLocal().setItem(key, data);
          resolve(router);
        });
      });
    }
  } else {
    return new Promise(resolve => {
      getAsyncRoutes().then(({ data }) => {
        handleAsyncRoutes(cloneDeep(data));
        resolve(router);
      });
    });
  }
}

/**
 * 将多级嵌套路由处理成一维数组
 * @param routesList 传入路由
 * @returns 返回处理后的一维路由
 */
function formatFlatteningRoutes(routesList: RouteRecordRaw[]) {
  if (routesList.length === 0) return routesList;
  let hierarchyList = buildHierarchyTree(routesList);
  for (let i = 0; i < hierarchyList.length; i++) {
    if (hierarchyList[i].children) {
      hierarchyList = hierarchyList
        .slice(0, i + 1)
        .concat(hierarchyList[i].children, hierarchyList.slice(i + 1));
    }
  }
  return hierarchyList;
}

/**
 * 一维数组处理成多级嵌套数组（三级及以上的路由全部拍成二级，keep-alive 只支持到二级缓存）
 * https://github.com/pure-admin/vue-pure-admin/issues/67
 * @param routesList 处理后的一维路由菜单数组
 * @returns 返回将一维数组重新处理成规定路由的格式
 */
function formatTwoStageRoutes(routesList: RouteRecordRaw[]) {
  if (routesList.length === 0) return routesList;
  const newRoutesList: RouteRecordRaw[] = [];
  routesList.forEach((v: RouteRecordRaw) => {
    if (v.path === "/") {
      newRoutesList.push({
        component: v.component,
        name: v.name,
        path: v.path,
        redirect: v.redirect,
        meta: v.meta,
        children: []
      });
    } else {
      newRoutesList[0]?.children.push({ ...v });
    }
  });
  return newRoutesList;
}

/** 处理缓存路由（添加、删除、刷新） */
function handleAliveRoute({ name }: ToRouteType, mode?: string) {
  switch (mode) {
    case "add":
      usePermissionStoreHook().cacheOperate({
        mode: "add",
        name
      });
      break;
    case "delete":
      usePermissionStoreHook().cacheOperate({
        mode: "delete",
        name
      });
      break;
    case "refresh":
      usePermissionStoreHook().cacheOperate({
        mode: "refresh",
        name
      });
      break;
    default:
      usePermissionStoreHook().cacheOperate({
        mode: "delete",
        name
      });
      useTimeoutFn(() => {
        usePermissionStoreHook().cacheOperate({
          mode: "add",
          name
        });
      }, 100);
  }
}

/** 过滤后端传来的动态路由 重新生成规范路由 */
function addAsyncRoutes(arrRoutes: Array<RouteRecordRaw>) {
  if (!arrRoutes || !arrRoutes.length) return;
  const modulesRoutesKeys = Object.keys(modulesRoutes);
  arrRoutes.forEach((v: RouteRecordRaw) => {
    // 将backstage属性加入meta，标识此路由为后端返回路由
    v.meta.backstage = true;
    // 父级的redirect属性取值：如果子级存在且父级的redirect属性不存在，默认取第一个子级的path；如果子级存在且父级的redirect属性存在，取存在的redirect属性，会覆盖默认值
    if (v?.children && v.children.length && !v.redirect)
      v.redirect = v.children[0].path;
    // 父级的name属性取值：如果子级存在且父级的name属性不存在，默认取第一个子级的name；如果子级存在且父级的name属性存在，取存在的name属性，会覆盖默认值（注意：测试中发现父级的name不能和子级name重复，如果重复会造成重定向无效（跳转404），所以这里给父级的name起名的时候后面会自动加上`Parent`，避免重复）
    if (v?.children && v.children.length && !v.name)
      v.name = (v.children[0].name as string) + "Parent";
    if (v.meta?.frameSrc) {
      v.component = IFrame;
    } else {
      // 对后端传component组件路径和不传做兼容（如果后端传component组件路径，那么path可以随便写，如果不传，component组件路径会跟path保持一致）
      const index = v?.component
        ? modulesRoutesKeys.findIndex(ev => ev.includes(v.component as any))
        : modulesRoutesKeys.findIndex(ev => ev.includes(v.path));
      v.component = modulesRoutes[modulesRoutesKeys[index]];
    }
    if (v?.children && v.children.length) {
      addAsyncRoutes(v.children);
    }
  });
  return arrRoutes;
}

/** 获取路由历史模式 https://next.router.vuejs.org/zh/guide/essentials/history-mode.html */
function getHistoryMode(routerHistory): RouterHistory {
  // len为1 代表只有历史模式 为2 代表历史模式中存在base参数 https://next.router.vuejs.org/zh/api/#%E5%8F%82%E6%95%B0-1
  const historyMode = routerHistory.split(",");
  const leftMode = historyMode[0];
  const rightMode = historyMode[1];
  // no param
  if (historyMode.length === 1) {
    if (leftMode === "hash") {
      return createWebHashHistory("");
    } else if (leftMode === "h5") {
      return createWebHistory("");
    }
  } //has param
  else if (historyMode.length === 2) {
    if (leftMode === "hash") {
      return createWebHashHistory(rightMode);
    } else if (leftMode === "h5") {
      return createWebHistory(rightMode);
    }
  }
}

/** 获取当前页面按钮级别的权限 */
function getAuths(): Array<string> {
  return router.currentRoute.value.meta.auths as Array<string>;
}

/** 是否有按钮级别的权限（根据路由`meta`中的`auths`字段进行判断）*/
function hasAuth(value: string | Array<string>): boolean {
  if (!value) return false;
  /** 从当前路由的`meta`字段里获取按钮级别的所有自定义`code`值 */
  const metaAuths = getAuths();
  if (!metaAuths) return false;
  const isAuths = isString(value)
    ? metaAuths.includes(value)
    : isIncludeAllChildren(value, metaAuths);
  return isAuths ? true : false;
}

function handleTopMenu(route) {
  if (route?.children && route.children.length > 1) {
    if (route.redirect) {
      return route.children.filter(cur => cur.path === route.redirect)[0];
    } else {
      return route.children[0];
    }
  } else {
    return route;
  }
}

/** 获取所有菜单中的第一个菜单（顶级菜单）*/
function getTopMenu(tag = false): menuType {
  const topMenu = handleTopMenu(
    usePermissionStoreHook().wholeMenus[0]?.children[0]
  );
  tag && useMultiTagsStoreHook().handleTags("push", topMenu);
  return topMenu;
}

export {
  hasAuth,
  getAuths,
  ascending,
  filterTree,
  initRouter,
  getTopMenu,
  addPathMatch,
  isOneOfArray,
  getHistoryMode,
  addAsyncRoutes,
  getParentPaths,
  findRouteByPath,
  handleAliveRoute,
  formatTwoStageRoutes,
  formatFlatteningRoutes,
  filterNoPermissionTree
};

~~~

### apps/web/src/store/modules/user.ts
~~~
import { defineStore } from "pinia";
import {
  type userType,
  store,
  router,
  resetRouter,
  routerArrays,
  storageLocal
} from "../utils";
import {
  type UserResult,
  type RefreshTokenResult,
  getLogin,
  refreshTokenApi
} from "@/api/user";
import { useMultiTagsStoreHook } from "./multiTags";
import { type DataInfo, setToken, removeToken, userKey } from "@/utils/auth";

export const useUserStore = defineStore("pure-user", {
  state: (): userType => ({
    // 头像
    avatar: storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "",
    // 用户名
    username: storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "",
    // 昵称
    nickname: storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "",
    // 页面级别权限
    roles: storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [],
    // 按钮级别权限
    permissions:
      storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [],
    // 是否勾选了登录页的免登录
    isRemembered: false,
    // 登录页的免登录存储几天，默认7天
    loginDay: 7
  }),
  actions: {
    /** 存储头像 */
    SET_AVATAR(avatar: string) {
      this.avatar = avatar;
    },
    /** 存储用户名 */
    SET_USERNAME(username: string) {
      this.username = username;
    },
    /** 存储昵称 */
    SET_NICKNAME(nickname: string) {
      this.nickname = nickname;
    },
    /** 存储角色 */
    SET_ROLES(roles: Array<string>) {
      this.roles = roles;
    },
    /** 存储按钮级别权限 */
    SET_PERMS(permissions: Array<string>) {
      this.permissions = permissions;
    },
    /** 存储是否勾选了登录页的免登录 */
    SET_ISREMEMBERED(bool: boolean) {
      this.isRemembered = bool;
    },
    /** 设置登录页的免登录存储几天 */
    SET_LOGINDAY(value: number) {
      this.loginDay = Number(value);
    },
    /** 登入 */
    async loginByUsername(data) {
      return new Promise<UserResult>((resolve, reject) => {
        getLogin(data)
          .then(data => {
            if (data?.success) setToken(data.data);
            resolve(data);
          })
          .catch(error => {
            reject(error);
          });
      });
    },
    /** 前端登出（不调用接口） */
    logOut() {
      this.username = "";
      this.roles = [];
      this.permissions = [];
      removeToken();
      useMultiTagsStoreHook().handleTags("equal", [...routerArrays]);
      resetRouter();
      router.push("/login");
    },
    /** 刷新`token` */
    async handRefreshToken(data) {
      return new Promise<RefreshTokenResult>((resolve, reject) => {
        refreshTokenApi(data)
          .then(data => {
            if (data) {
              setToken(data.data);
              resolve(data);
            }
          })
          .catch(error => {
            reject(error);
          });
      });
    }
  }
});

export function useUserStoreHook() {
  return useUserStore(store);
}

~~~

### apps/web/src/store/modules/permission.ts
~~~
import { defineStore } from "pinia";
import {
  type cacheType,
  store,
  ascending,
  getKeyList,
  filterTree,
  constantMenus,
  filterNoPermissionTree,
  formatFlatteningRoutes
} from "../utils";
import { useMultiTagsStoreHook } from "./multiTags";

export const usePermissionStore = defineStore("pure-permission", {
  state: () => ({
    // 静态路由生成的菜单
    constantMenus,
    // 整体路由生成的菜单（静态、动态）
    wholeMenus: [],
    // 整体路由（一维数组格式）
    flatteningRoutes: [],
    // 缓存页面keepAlive
    cachePageList: []
  }),
  actions: {
    /** 组装整体路由生成的菜单 */
    handleWholeMenus(routes: any[]) {
      this.wholeMenus = filterNoPermissionTree(
        filterTree(ascending(this.constantMenus.concat(routes)))
      );
      this.flatteningRoutes = formatFlatteningRoutes(
        this.constantMenus.concat(routes) as any
      );
    },
    /** 监听缓存页面是否存在于标签页，不存在则删除 */
    clearCache() {
      let cacheLength = this.cachePageList.length;
      const nameList = getKeyList(useMultiTagsStoreHook().multiTags, "name");
      while (cacheLength > 0) {
        nameList.findIndex(v => v === this.cachePageList[cacheLength - 1]) ===
          -1 &&
          this.cachePageList.splice(
            this.cachePageList.indexOf(this.cachePageList[cacheLength - 1]),
            1
          );
        cacheLength--;
      }
    },
    cacheOperate({ mode, name }: cacheType) {
      const delIndex = this.cachePageList.findIndex(v => v === name);
      switch (mode) {
        case "refresh":
          this.cachePageList = this.cachePageList.filter(v => v !== name);
          this.clearCache();
          break;
        case "add":
          this.cachePageList.push(name);
          break;
        case "delete":
          delIndex !== -1 && this.cachePageList.splice(delIndex, 1);
          this.clearCache();
          break;
      }
    },
    /** 清空缓存页面 */
    clearAllCachePage() {
      this.wholeMenus = [];
      this.cachePageList = [];
    }
  }
});

export function usePermissionStoreHook() {
  return usePermissionStore(store);
}

~~~

### apps/web/src/utils/auth.ts
~~~
import Cookies from "js-cookie";
import { useUserStoreHook } from "@/store/modules/user";
import { storageLocal, isString, isIncludeAllChildren } from "@pureadmin/utils";

export interface DataInfo<T> {
  /** token */
  accessToken: string;
  /** `accessToken`的过期时间（时间戳） */
  expires: T;
  /** 用于调用刷新accessToken的接口时所需的token */
  refreshToken: string;
  /** 头像 */
  avatar?: string;
  /** 用户名 */
  username?: string;
  /** 昵称 */
  nickname?: string;
  /** 当前登录用户的角色 */
  roles?: Array<string>;
  /** 当前登录用户的按钮级别权限 */
  permissions?: Array<string>;
}

export const userKey = "user-info";
export const TokenKey = "authorized-token";
/**
 * 通过`multiple-tabs`是否在`cookie`中，判断用户是否已经登录系统，
 * 从而支持多标签页打开已经登录的系统后无需再登录。
 * 浏览器完全关闭后`multiple-tabs`将自动从`cookie`中销毁，
 * 再次打开浏览器需要重新登录系统
 * */
export const multipleTabsKey = "multiple-tabs";

/** 获取`token` */
export function getToken(): DataInfo<number> {
  // 此处与`TokenKey`相同，此写法解决初始化时`Cookies`中不存在`TokenKey`报错
  return Cookies.get(TokenKey)
    ? JSON.parse(Cookies.get(TokenKey))
    : storageLocal().getItem(userKey);
}

/**
 * @description 设置`token`以及一些必要信息并采用无感刷新`token`方案
 * 无感刷新：后端返回`accessToken`（访问接口使用的`token`）、`refreshToken`（用于调用刷新`accessToken`的接口时所需的`token`，`refreshToken`的过期时间（比如30天）应大于`accessToken`的过期时间（比如2小时））、`expires`（`accessToken`的过期时间）
 * 将`accessToken`、`expires`、`refreshToken`这三条信息放在key值为authorized-token的cookie里（过期自动销毁）
 * 将`avatar`、`username`、`nickname`、`roles`、`permissions`、`refreshToken`、`expires`这七条信息放在key值为`user-info`的localStorage里（利用`multipleTabsKey`当浏览器完全关闭后自动销毁）
 */
export function setToken(data: DataInfo<Date>) {
  let expires = 0;
  const { accessToken, refreshToken } = data;
  const { isRemembered, loginDay } = useUserStoreHook();
  expires = new Date(data.expires).getTime(); // 如果后端直接设置时间戳，将此处代码改为expires = data.expires，然后把上面的DataInfo<Date>改成DataInfo<number>即可
  const cookieString = JSON.stringify({ accessToken, expires, refreshToken });

  expires > 0
    ? Cookies.set(TokenKey, cookieString, {
        expires: (expires - Date.now()) / 86400000
      })
    : Cookies.set(TokenKey, cookieString);

  Cookies.set(
    multipleTabsKey,
    "true",
    isRemembered
      ? {
          expires: loginDay
        }
      : {}
  );

  function setUserKey({ avatar, username, nickname, roles, permissions }) {
    useUserStoreHook().SET_AVATAR(avatar);
    useUserStoreHook().SET_USERNAME(username);
    useUserStoreHook().SET_NICKNAME(nickname);
    useUserStoreHook().SET_ROLES(roles);
    useUserStoreHook().SET_PERMS(permissions);
    storageLocal().setItem(userKey, {
      refreshToken,
      expires,
      avatar,
      username,
      nickname,
      roles,
      permissions
    });
  }

  if (data.username && data.roles) {
    const { username, roles } = data;
    setUserKey({
      avatar: data?.avatar ?? "",
      username,
      nickname: data?.nickname ?? "",
      roles,
      permissions: data?.permissions ?? []
    });
  } else {
    const avatar =
      storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "";
    const username =
      storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "";
    const nickname =
      storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "";
    const roles =
      storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [];
    const permissions =
      storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [];
    setUserKey({
      avatar,
      username,
      nickname,
      roles,
      permissions
    });
  }
}

/** 删除`token`以及key值为`user-info`的localStorage信息 */
export function removeToken() {
  Cookies.remove(TokenKey);
  Cookies.remove(multipleTabsKey);
  storageLocal().removeItem(userKey);
}

/** 格式化token（jwt格式） */
export const formatToken = (token: string): string => {
  return "Bearer " + token;
};

/** 是否有按钮级别的权限（根据登录接口返回的`permissions`字段进行判断）*/
export const hasPerms = (value: string | Array<string>): boolean => {
  if (!value) return false;
  const allPerms = "*:*:*";
  const { permissions } = useUserStoreHook();
  if (!permissions) return false;
  if (permissions.length === 1 && permissions[0] === allPerms) return true;
  const isAuths = isString(value)
    ? permissions.includes(value)
    : isIncludeAllChildren(value, permissions);
  return isAuths ? true : false;
};

~~~

### apps/web/src/api/user.ts
~~~
import { http } from "@/utils/http";

export type UserResult = {
  success: boolean;
  data: {
    /** 头像 */
    avatar: string;
    /** 用户名 */
    username: string;
    /** 昵称 */
    nickname: string;
    /** 当前登录用户的角色 */
    roles: Array<string>;
    /** 按钮级别权限 */
    permissions: Array<string>;
    /** `token` */
    accessToken: string;
    /** 用于调用刷新`accessToken`的接口时所需的`token` */
    refreshToken: string;
    /** `accessToken`的过期时间（格式'xxxx/xx/xx xx:xx:xx'） */
    expires: Date;
  };
};

export type RefreshTokenResult = {
  success: boolean;
  data: {
    /** `token` */
    accessToken: string;
    /** 用于调用刷新`accessToken`的接口时所需的`token` */
    refreshToken: string;
    /** `accessToken`的过期时间（格式'xxxx/xx/xx xx:xx:xx'） */
    expires: Date;
  };
};

/** 登录 */
export const getLogin = (data?: object) => {
  return http.request<UserResult>("post", "/login", { data });
};

/** 刷新`token` */
export const refreshTokenApi = (data?: object) => {
  return http.request<RefreshTokenResult>("post", "/refresh-token", { data });
};

~~~

### apps/web/src/api/routes.ts
~~~
import { http } from "@/utils/http";

type Result = {
  success: boolean;
  data: Array<any>;
};

export const getAsyncRoutes = () => {
  return http.request<Result>("get", "/get-async-routes");
};

~~~

### apps/web/src/main.ts
~~~
import App from "./App.vue";
import router from "./router";
import { setupStore } from "@/store";
import { getPlatformConfig } from "./config";
import { MotionPlugin } from "@vueuse/motion";
// import { useEcharts } from "@/plugins/echarts";
import { createApp, type Directive } from "vue";
import { useElementPlus } from "@/plugins/elementPlus";
import { injectResponsiveStorage } from "@/utils/responsive";

import Table from "@pureadmin/table";
// import PureDescriptions from "@pureadmin/descriptions";

// 引入重置样式
import "./style/reset.scss";
// 导入公共样式
import "./style/index.scss";
// 一定要在main.ts中导入tailwind.css，防止vite每次hmr都会请求src/style/index.scss整体css文件导致热更新慢的问题
import "./style/tailwind.css";
import "element-plus/dist/index.css";
// 导入字体图标
import "./assets/iconfont/iconfont.js";
import "./assets/iconfont/iconfont.css";

const app = createApp(App);

// 自定义指令
import * as directives from "@/directives";
Object.keys(directives).forEach(key => {
  app.directive(key, (directives as { [key: string]: Directive })[key]);
});

// 全局注册@iconify/vue图标库
import {
  IconifyIconOffline,
  IconifyIconOnline,
  FontIcon
} from "./components/ReIcon";
app.component("IconifyIconOffline", IconifyIconOffline);
app.component("IconifyIconOnline", IconifyIconOnline);
app.component("FontIcon", FontIcon);

// 全局注册按钮级别权限组件
import { Auth } from "@/components/ReAuth";
import { Perms } from "@/components/RePerms";
app.component("Auth", Auth);
app.component("Perms", Perms);

// 全局注册vue-tippy
import "tippy.js/dist/tippy.css";
import "tippy.js/themes/light.css";
import VueTippy from "vue-tippy";
app.use(VueTippy);

getPlatformConfig(app).then(async config => {
  setupStore(app);
  app.use(router);
  await router.isReady();
  injectResponsiveStorage(app, config);
  app.use(MotionPlugin).use(useElementPlus).use(Table);
  // .use(PureDescriptions)
  // .use(useEcharts);
  app.mount("#app");
});

~~~

### apps/web/src/views/LoginView.vue
~~~
<script setup lang="ts">
import { ref } from 'vue';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';

const sessionStore = useSessionStore();

const username = ref('');
const password = ref('');
const remember = ref(false);
const submitting = ref(false);
const errorMessage = ref('');

function toLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'AUTH_INVALID_CREDENTIALS':
        return '账号或密码错误';
      case 'AUTH_LOCKED': {
        const minutes =
          typeof error.details?.minutes === 'number' ? error.details.minutes : undefined;
        return minutes === undefined
          ? '账号已锁定，请稍后再试'
          : `账号已锁定，请 ${minutes} 分钟后再试`;
      }
      case 'AUTH_MUST_CHANGE_PASSWORD':
        return '首次登录需修改密码';
      default:
        return error.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return '登录失败，请稍后重试';
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';

  if (username.value.trim() === '' || password.value === '') {
    errorMessage.value = '请输入用户名和密码';
    return;
  }

  submitting.value = true;
  try {
    await sessionStore.login({
      username: username.value.trim(),
      password: password.value,
      remember: remember.value,
    });
  } catch (error) {
    errorMessage.value = toLoginError(error);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="login-view">
    <section class="login-view__brand" aria-label="品牌区">
      <div class="login-view__brand-mark" aria-hidden="true"></div>
      <h1>研发工作台</h1>
      <p>月度工作与积分管理</p>
    </section>

    <section class="login-view__panel" aria-label="登录">
      <div class="login-view__form-wrap">
        <h2>登录</h2>
        <form class="login-view__form" @submit.prevent="handleSubmit">
          <div class="login-view__field">
            <label for="login-username">用户名</label>
            <input
              id="login-username"
              v-model="username"
              data-testid="username"
              name="username"
              type="text"
              autocomplete="username"
            />
          </div>

          <div class="login-view__field">
            <label for="login-password">密码</label>
            <input
              id="login-password"
              v-model="password"
              data-testid="password"
              name="password"
              type="password"
              autocomplete="current-password"
            />
          </div>

          <label class="login-view__remember">
            <input v-model="remember" data-testid="remember" type="checkbox" />
            <span>保持登录</span>
          </label>

          <p v-if="errorMessage" class="login-view__error" role="alert">
            {{ errorMessage }}
          </p>

          <button type="submit" class="login-view__submit" :disabled="submitting">
            {{ submitting ? '登录中…' : '登录' }}
          </button>
        </form>
      </div>

      <div
        class="login-view__wecom"
        aria-disabled="true"
        style="pointer-events: none"
      >
        <div class="login-view__wecom-icon" aria-hidden="true"></div>
        <p>企业微信扫码登录（未启用）</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-view {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(340px, 0.9fr) minmax(420px, 1.1fr);
  background: var(--bg);
  color: var(--fg);
}

.login-view__brand {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: 64px;
  background: var(--surface);
  border-right: 1px solid var(--border);
}

.login-view__brand-mark {
  width: 42px;
  height: 42px;
  border-radius: var(--r-lg);
  background: var(--accent);
}

.login-view__brand h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.login-view__brand p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.login-view__panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 48px;
}

.login-view__form-wrap {
  width: min(400px, 100%);
}

.login-view__form-wrap h2 {
  margin: 0 0 20px;
  font-size: 20px;
  font-weight: 600;
}

.login-view__form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.login-view__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.login-view__field label {
  color: var(--muted);
  font-size: 12px;
}

.login-view__field input {
  width: 100%;
  height: 38px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 13px;
}

.login-view__field input:focus {
  outline: none;
  border-color: var(--accent);
}

.login-view__remember {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--fg-2);
  font-size: 12px;
  cursor: pointer;
}

.login-view__remember input {
  width: 14px;
  height: 14px;
}

.login-view__error {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.5;
}

.login-view__submit {
  width: 100%;
  height: 38px;
  border: none;
  border-radius: var(--r-md);
  background: var(--accent);
  color: var(--accent-on);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background var(--motion) var(--ease),
    opacity var(--motion) var(--ease);
}

.login-view__submit:hover {
  background: var(--accent-hover);
}

.login-view__submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.login-view__wecom {
  width: min(400px, 100%);
  padding: 14px;
  border: 1px dashed var(--border);
  border-radius: var(--r-lg);
  background: var(--surface-2);
  color: var(--muted);
  text-align: center;
  user-select: none;
}

.login-view__wecom-icon {
  width: 28px;
  height: 28px;
  margin: 0 auto 8px;
  border-radius: var(--r-md);
  background: var(--surface);
  border: 1px solid var(--border);
}

.login-view__wecom p {
  margin: 0;
  font-size: 12px;
}
</style>

~~~

### apps/web/src/views/LoginView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Router } from 'vue-router';
import { ApiError } from '../api/client';
import * as authApi from '../api/auth';
import { router } from '../router';
import { useSessionStore } from '../stores/session';
import LoginView from './LoginView.vue';

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}));

const loginUser = {
  id: 1,
  username: 'alice',
  displayName: '爱丽丝',
  mustChangePassword: false,
};

let pinia: ReturnType<typeof createPinia>;

async function waitForPath(targetRouter: Router, path: string): Promise<void> {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    if (targetRouter.currentRoute.value.path === path) {
      return;
    }
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 20));
  }

  await targetRouter.isReady();
  expect(targetRouter.currentRoute.value.path).toBe(path);
}

function mountLoginView() {
  return mount(LoginView, { global: { plugins: [pinia, router] } });
}

async function submitLogin(
  wrapper: ReturnType<typeof mountLoginView>,
  username: string,
  password: string,
  remember: boolean,
): Promise<void> {
  await wrapper.find('input[data-testid="username"]').setValue(username);
  await wrapper.find('input[data-testid="password"]').setValue(password);
  if (remember) {
    await wrapper.find('input[data-testid="remember"]').setValue(true);
  }
  await wrapper.find('form').trigger('submit');
}

beforeEach(async () => {
  vi.resetAllMocks();
  pinia = createPinia();
  setActivePinia(pinia);

  const sessionStore = useSessionStore();
  sessionStore.$reset();

  if (router.currentRoute.value.path !== '/login') {
    await router.replace('/login');
  }
  await router.isReady();
});

describe('wecom disabled', () => {
  it('扫码区灰显标注未启用且不可点击', () => {
    const wrapper = mountLoginView();
    const wecom = wrapper.find('.login-view__wecom');

    expect(wecom.exists()).toBe(true);
    expect(wecom.text()).toContain('未启用');
    expect(wecom.attributes('aria-disabled')).toBe('true');
    expect(wecom.attributes('style')).toContain('pointer-events: none');
  });
});

describe('login errors', () => {
  it('AUTH_INVALID_CREDENTIALS 显示账号或密码错误且不泄露账号是否存在', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: '账号或密码错误',
        status: 401,
      }),
    );

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'wrong', false);
    await flushPromises();

    expect(wrapper.text()).toContain('账号或密码错误');
    expect(wrapper.text()).not.toContain('账号不存在');
    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'wrong',
      remember: false,
    });
  });

  it('AUTH_LOCKED 显示剩余分钟数', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError({
        code: 'AUTH_LOCKED',
        message: '账号已锁定，请稍后再试',
        status: 401,
        details: { minutes: 15 },
      }),
    );

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'wrong', false);
    await flushPromises();

    expect(wrapper.text()).toContain('账号已锁定，请 15 分钟后再试');
    expect(wrapper.text()).not.toContain('账号不存在');
  });
});

describe('remember', () => {
  it('勾选保持登录后提交参数包含 remember: true', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', true);
    await waitForPath(router, '/dashboard');

    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: true,
    });
  });

  it('不勾选保持登录时提交参数为 remember: false', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', false);
    await waitForPath(router, '/dashboard');

    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: false,
    });
  });
});

describe('no prefilled', () => {
  it('用户名密码初始为空且页面不含快速进入或演示视角入口', () => {
    const wrapper = mountLoginView();

    const usernameInput = wrapper.get('input[data-testid="username"]').element as HTMLInputElement;
    const passwordInput = wrapper.get('input[data-testid="password"]').element as HTMLInputElement;

    expect(usernameInput.value).toBe('');
    expect(passwordInput.value).toBe('');

    const html = wrapper.html();
    expect(html).not.toContain(['快速', '进入'].join(''));
    expect(html).not.toContain(['演示', '视角'].join(''));
  });
});

~~~

### apps/web/src/styles/base.css
~~~
/* base.css —— 基础样式（元素重置与默认样式，来自 docs/design/proto/components.css，UI-01 调整字号） */

* {
  box-sizing: border-box;
}

html {
  background: var(--bg);
}

body {
  margin: 0;
  min-height: 100vh;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

button,
input,
select,
textarea {
  font: inherit;
  color: inherit;
}

button {
  cursor: pointer;
  background: none;
  border: 0;
  padding: 0;
}

input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus,
textarea:-webkit-autofill,
select:-webkit-autofill {
  -webkit-text-fill-color: var(--fg);
  -webkit-box-shadow: 0 0 0 1000px var(--surface) inset;
  caret-color: var(--fg);
  transition: background-color 9999s ease-out 0s;
}

a {
  color: var(--accent);
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}

svg {
  display: block;
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 4px;
}

.sidebar :focus-visible {
  outline-color: var(--accent-on-dark);
}

::selection {
  background: var(--accent-soft);
  color: var(--fg);
}

.skip {
  position: absolute;
  left: -9999px;
  top: 8px;
  z-index: 200;
  background: var(--surface);
  border: 1px solid var(--border);
  padding: 8px 12px;
  border-radius: 8px;
}

.skip:focus {
  left: 8px;
}

.hidden {
  display: none !important;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.ic {
  width: 18px;
  height: 18px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}

.ic-sm {
  width: 15px;
  height: 15px;
}

.ic-lg {
  width: 22px;
  height: 22px;
}

.tnum {
  font-variant-numeric: tabular-nums;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.serif {
  font-family: var(--font-serif);
  font-variant-numeric: tabular-nums;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  letter-spacing: 0.075em;
  color: var(--muted);
  font-weight: 500;
}

.eyebrow .dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

h1,
h2,
h3,
p {
  margin: 0;
}

h1 {
  font-size: 24px;
  line-height: 1.28;
  font-weight: 650;
  letter-spacing: -0.015em;
}

h2 {
  font-size: 18px;
  line-height: 1.35;
  font-weight: 600;
  letter-spacing: -0.01em;
}

h3 {
  font-size: 14px;
  line-height: 1.4;
  font-weight: 600;
}

.page-sub {
  margin-top: 6px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}

~~~

### apps/web/src/composables/usePermission.ts
~~~
import { computed } from 'vue';
import { useSessionStore } from '../stores/session';

export function usePermission() {
  const sessionStore = useSessionStore();
  const permissions = computed(() => sessionStore.permissions);

  function hasPermission(code: string): boolean {
    return sessionStore.hasPermission(code);
  }

  return { hasPermission, permissions };
}

~~~

### apps/web/src/layout/hooks/useNav.ts
~~~
import { storeToRefs } from "pinia";
import { getConfig } from "@/config";
import { emitter } from "@/utils/mitt";
import Avatar from "@/assets/user.jpg";
import { getTopMenu } from "@/router/utils";
import { useFullscreen } from "@vueuse/core";
import type { routeMetaType } from "../types";
import { useRouter, useRoute } from "vue-router";
import { router, remainingPaths } from "@/router";
import { computed, type CSSProperties } from "vue";
import { useAppStoreHook } from "@/store/modules/app";
import { useUserStoreHook } from "@/store/modules/user";
import { useGlobal, isAllEmpty } from "@pureadmin/utils";
import { usePermissionStoreHook } from "@/store/modules/permission";
import ExitFullscreen from "~icons/ri/fullscreen-exit-fill";
import Fullscreen from "~icons/ri/fullscreen-fill";

const errorInfo =
  "The current routing configuration is incorrect, please check the configuration";

export function useNav() {
  const route = useRoute();
  const pureApp = useAppStoreHook();
  const routers = useRouter().options.routes;
  const { isFullscreen, toggle } = useFullscreen();
  const { wholeMenus } = storeToRefs(usePermissionStoreHook());
  /** 平台`layout`中所有`el-tooltip`的`effect`配置，默认`light` */
  const tooltipEffect = getConfig()?.TooltipEffect ?? "light";

  const getDivStyle = computed((): CSSProperties => {
    return {
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      overflow: "hidden"
    };
  });

  /** 头像（如果头像为空则使用 src/assets/user.jpg ） */
  const userAvatar = computed(() => {
    return isAllEmpty(useUserStoreHook()?.avatar)
      ? Avatar
      : useUserStoreHook()?.avatar;
  });

  /** 昵称（如果昵称为空则显示用户名） */
  const username = computed(() => {
    return isAllEmpty(useUserStoreHook()?.nickname)
      ? useUserStoreHook()?.username
      : useUserStoreHook()?.nickname;
  });

  const avatarsStyle = computed(() => {
    return username.value ? { marginRight: "10px" } : "";
  });

  const isCollapse = computed(() => {
    return !pureApp.getSidebarStatus;
  });

  const device = computed(() => {
    return pureApp.getDevice;
  });

  const { $storage, $config } = useGlobal<GlobalPropertiesApi>();
  const layout = computed(() => {
    return $storage?.layout?.layout;
  });

  const title = computed(() => {
    return $config.Title;
  });

  /** 动态title */
  function changeTitle(meta: routeMetaType) {
    const Title = getConfig().Title;
    if (Title) document.title = `${meta.title} | ${Title}`;
    else document.title = meta.title;
  }

  /** 退出登录 */
  function logout() {
    useUserStoreHook().logOut();
  }

  function backTopMenu() {
    router.push(getTopMenu()?.path);
  }

  function onPanel() {
    emitter.emit("openPanel");
  }

  function toggleSideBar() {
    pureApp.toggleSideBar();
  }

  function handleResize(menuRef) {
    menuRef?.handleResize();
  }

  function resolvePath(route) {
    if (!route.children) return console.error(errorInfo);
    const httpReg = /^http(s?):\/\//;
    const routeChildPath = route.children[0]?.path;
    if (httpReg.test(routeChildPath)) {
      return route.path + "/" + routeChildPath;
    } else {
      return routeChildPath;
    }
  }

  function menuSelect(indexPath: string) {
    if (wholeMenus.value.length === 0 || isRemaining(indexPath)) return;
    emitter.emit("changLayoutRoute", indexPath);
  }

  /** 判断路径是否参与菜单 */
  function isRemaining(path: string) {
    return remainingPaths.includes(path);
  }

  /** 获取`logo` */
  function getLogo() {
    return new URL("/logo.svg", import.meta.url).href;
  }

  return {
    route,
    title,
    device,
    layout,
    logout,
    routers,
    $storage,
    isFullscreen,
    Fullscreen,
    ExitFullscreen,
    toggle,
    backTopMenu,
    onPanel,
    getDivStyle,
    changeTitle,
    toggleSideBar,
    menuSelect,
    handleResize,
    resolvePath,
    getLogo,
    isCollapse,
    pureApp,
    username,
    userAvatar,
    avatarsStyle,
    tooltipEffect
  };
}

~~~

### apps/web/public/platform-config.json
~~~
{
  "Version": "6.2.0",
  "Title": "研发工作台",
  "FixedHeader": true,
  "HiddenSideBar": false,
  "MultiTagsCache": false,
  "KeepAlive": false,
  "Layout": "vertical",
  "Theme": "light",
  "DarkMode": false,
  "OverallStyle": "light",
  "Grey": false,
  "Weak": false,
  "HideTabs": false,
  "HideFooter": true,
  "Stretch": false,
  "SidebarStatus": true,
  "EpThemeColor": "#4f46e5",
  "ShowLogo": true,
  "ShowModel": "smart",
  "MenuArrowIconNoTransition": false,
  "CachingAsyncRoutes": false,
  "TooltipEffect": "light",
  "ResponsiveStorageNameSpace": "responsive-",
  "MenuSearchHistory": 6
}
~~~