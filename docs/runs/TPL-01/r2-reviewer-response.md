# TPL-01 第 2 轮 reviewer 原始回复（2026-12-15 18:47:08 北京时间）

{
  "verdict": "needs_changes",
  "summary": "TPL-01 四项检查全部失败（lint/typecheck/test/build），且 D2/D3 会话衔接存在缺陷：登录态写入重复、刷新恢复依赖 localStorage 而非服务端会话、退出未清理模板登录态。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "rdw.ts 包含旧路由表全部页面，roles 与旧 permission 一致，菜单分组与旧 menu.ts 对应，rdw.spec.ts 有对应断言。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "user.ts 中 loginByUsername 调用 sessionStore.login 后，又用 setToken 写入模板登录态，但 LoginView.vue 的 handleSubmit 中再次调用 useUserStoreHook().SET_ISREMEMBERED 和 loginByUsername，登录态写入重复；且模板登录态中 roles 取的是 permissions 而非 roles，与 D2 要求不符。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "user.ts 的 logOut 中 finally 块清理了模板登录态，但 main.ts 中刷新恢复会话依赖 localStorage 中的模板登录态（sessionStore.user 为空时调用 fetchMe），而非服务端会话；且 user.spec.ts 中 logOut 测试期望 storageLocal().getItem(userKey) 为 undefined，但实际 removeToken 后为 null，测试失败。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint 失败（9 errors：vue/multi-word-component-names、no-explicit-any、no-unused-expressions）；typecheck 失败（build/utils.ts 导入 engines 错误、print.ts 未使用 @ts-expect-error、ForbiddenView.spec.ts 导入 createAppRouter 错误、LoginView.spec.ts 导入 defineComponent 错误）；test 失败（user.spec.ts 1 failed、ForbiddenView.spec.ts 和 LoginView.spec.ts 2 failed suites）；build 失败（vite.config.ts 导入 engines 错误）。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/store/modules/user.ts",
      "issue": "loginByUsername 中 roles 取的是 sessionStore.permissions 而非 sessionStore.roles，导致模板登录态中 roles 字段错误，与 D2 要求不符。",
      "fix": "将 `const roles = [...sessionStore.permissions];` 改为 `const roles = [...sessionStore.roles];`，并确保 permissions 字段单独取 sessionStore.permissions。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.vue",
      "issue": "handleSubmit 中先调用 useUserStoreHook().SET_ISREMEMBERED(loginForm.remember)，再调用 loginByUsername，而 loginByUsername 内部已经写入模板登录态，导致登录态写入重复。",
      "fix": "移除 handleSubmit 中的 SET_ISREMEMBERED 调用，或将其移入 loginByUsername 内部统一处理。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/main.ts",
      "issue": "刷新页面恢复会话依赖 localStorage 中的模板登录态（sessionStore.user 为空时调用 fetchMe），而非服务端会话，不符合 D3 要求。",
      "fix": "改为始终调用 sessionStore.fetchMe() 恢复服务端会话，若失败再清理模板登录态并跳转登录页。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/store/modules/user.spec.ts",
      "issue": "logOut 测试期望 storageLocal().getItem(userKey) 为 undefined，但实际 removeToken 后为 null，测试失败。",
      "fix": "将断言改为 `expect(storageLocal().getItem(userKey)).toBeNull()` 或调整 removeToken 实现使返回 undefined。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "从 vue-router 导入 defineComponent 错误，导致测试失败。",
      "fix": "从 vue 导入 defineComponent，或使用其他方式定义 StubComponent。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/ForbiddenView.spec.ts",
      "issue": "导入 createAppRouter 错误，router 模块没有该导出。",
      "fix": "改为默认导入 router 或使用正确的导出名。"
    },
    {
      "level": "P0",
      "file": "apps/web/build/utils.ts",
      "issue": "从 package.json 导入 engines 失败，导致 typecheck 和 build 失败。",
      "fix": "移除该导入或改为从正确位置获取 engines 信息。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/utils/print.ts",
      "issue": "多个 @ts-expect-error 指令未使用，导致 typecheck 失败。",
      "fix": "移除未使用的 @ts-expect-error 指令。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/router/modules/rdw.ts",
      "issue": "路由模块中 settings-org-units 的 showLink 为 false，但 rdw.spec.ts 中菜单分组测试期望设置分组可见子项包含组织管理，导致测试可能失败。",
      "fix": "检查旧 menu.ts 中组织管理是否隐藏，若隐藏则调整测试期望，否则移除 showLink: false。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/routes.ts",
      "issue": "getAsyncRoutes 返回空数组，但模板可能依赖该接口获取动态路由，导致路由无法加载。",
      "fix": "确认模板是否使用 getAsyncRoutes，若使用则需返回实际路由或调整模板逻辑。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/LoginView.vue",
      "issue": "登录表单使用 Element Plus 组件，但未在测试中正确 mock，可能导致测试不稳定。",
      "fix": "在测试中 mock Element Plus 组件或使用真实组件。"
    }
  ]
}