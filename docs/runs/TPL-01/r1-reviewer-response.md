# TPL-01 第 1 轮 reviewer 原始回复（2026-12-15 18:40:32 北京时间）

{
  "verdict": "needs_changes",
  "summary": "TPL-01 实现存在多项 P0/P1 问题：四项检查全部失败（lint/typecheck/test/build），且 D2/D3 的会话衔接逻辑存在缺陷（登录态写入重复、刷新恢复依赖 localStorage 而非服务端会话、退出未清理模板登录态）。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "rdw.ts 包含旧路由表全部页面，roles 与旧 permission 一致，菜单分组与旧 menu.ts 对应，rdw.spec.ts 有对应断言。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "LoginView.vue 和 user.ts 中登录后写入模板登录态，但存在重复写入逻辑（LoginView 直接调用 setToken，user.ts 的 loginByUsername 也调用 setToken），且未验证真实令牌是否被写入。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "user.ts 的 logOut 调用 sessionStore.logout() 后清理模板登录态，但 LoginView.vue 中未调用 logOut，且 main.ts 中刷新恢复会话依赖 localStorage 而非服务端会话，未验证刷新页面可恢复会话。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint、typecheck、test、build 全部失败，存在 any 类型、组件命名、未使用表达式、模块导入错误等问题。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/main.ts",
      "issue": "刷新页面恢复会话逻辑依赖 localStorage 中的 userKey，而非服务端会话。若 localStorage 被清除或过期，会话无法恢复，不符合 D3 要求。",
      "fix": "改为在应用启动时调用 sessionStore.fetchMe() 恢复会话，若失败则跳转登录页。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.vue",
      "issue": "登录成功后直接调用 setToken 写入模板登录态，与 user.ts 的 loginByUsername 重复写入，且未通过 user store 统一管理登录态。",
      "fix": "移除 LoginView.vue 中的 writeTemplateSession 和 setToken 调用，改为调用 useUserStoreHook().loginByUsername() 完成登录和登录态写入。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/store/modules/user.ts",
      "issue": "logOut 方法中调用 sessionStore.logout() 后未清理模板登录态（removeToken 已调用，但未重置 user store 状态），且未处理 sessionStore.logout() 失败的情况。",
      "fix": "在 logOut 中调用 removeToken 后，重置 user store 状态（avatar、username、nickname、roles、permissions），并确保 sessionStore.logout() 失败时也能清理本地登录态。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/api/routes.ts",
      "issue": "getAsyncRoutes 返回空数组，导致模板无法获取动态路由，可能影响路由注册和菜单渲染。",
      "fix": "根据实际需求实现 getAsyncRoutes，或移除该函数并调整模板路由加载逻辑。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "测试中 mock 了 @/router/utils 的 initRouter 和 getTopMenu，但未 mock @/store/modules/user 的 useUserStoreHook，导致测试可能失败。",
      "fix": "在测试中 mock useUserStoreHook 或使用真实的 user store。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/main.ts",
      "issue": "导入 storageLocal、removeToken、userKey 等模板工具，但未处理模板登录态与 session store 的同步，可能导致登录态不一致。",
      "fix": "统一登录态管理，避免在 main.ts 中直接操作 localStorage。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/LoginView.vue",
      "issue": "使用 Element Plus 组件替换原生表单，但未处理表单验证失败时的错误提示，且未保留原有 data-testid 属性。",
      "fix": "确保表单验证失败时显示错误提示，并保留 data-testid 属性以兼容现有测试。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/store/modules/user.ts",
      "issue": "loginByUsername 中调用 sessionStore.login() 后，未处理 sessionStore.user 为 null 的情况，且未验证 sessionStore.login() 是否成功。",
      "fix": "在 sessionStore.login() 后检查 sessionStore.user 是否存在，若不存在则抛出错误。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/user.ts",
      "issue": "删除了 getLogin 和 refreshTokenApi 函数，但模板中可能仍引用这些函数，导致编译错误。",
      "fix": "检查模板中是否引用这些函数，若引用则保留或替换为新的实现。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/router/modules/rdw.ts",
      "issue": "路由 meta 中使用 roles 字段，但模板可能使用 auths 字段进行权限过滤，导致权限控制失效。",
      "fix": "确认模板权限过滤逻辑，统一使用 roles 或 auths 字段。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/styles/legacy-base.css",
      "issue": "新增 legacy-base.css 文件，但未在 main.ts 中引入，可能导致旧页面样式丢失。",
      "fix": "在 main.ts 中引入 legacy-base.css。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/LoginView.vue",
      "issue": "使用 Element Plus 组件替换原生表单，但未保留原有样式类名，可能导致样式不一致。",
      "fix": "保留原有样式类名或调整样式以匹配模板。"
    }
  ]
}