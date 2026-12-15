# TPL-02 第 0 轮 reviewer 原始回复（2026-12-15 18:57:50 北京时间）

{
  "verdict": "needs_changes",
  "summary": "LoginView.spec.ts 的 6 个用例因选择器与实际 DOM 不匹配而失败，且测试期望与 DoD D2/D3 的会话语义不一致；user.spec.ts 的断言修改符合规格。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "本任务未修改 rdw.ts 或 rdw.spec，且 diff 中无相关文件；无法验证。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "LoginView.spec.ts 仍 mock 模板 store 的 loginByUsername，未验证现有 session store 的 login 被调用；测试失败。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "user.spec.ts 验证了 sessionLogout 调用，但 LoginView.spec.ts 未覆盖刷新恢复会话；测试失败。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "test 失败：LoginView.spec.ts 7 tests | 6 failed；lint/typecheck/build 通过。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "6 个用例失败：选择器 div[data-testid=\"username\"] input 找不到。实际 LoginView.vue 中 data-testid 直接放在 el-input 组件上，渲染后属性在 input 元素上，而不是包裹 div。",
      "fix": "将 submitLogin 和 no prefilled 用例中的选择器改为 'input[data-testid=\"username\"]' 和 'input[data-testid=\"password\"]'；或根据实际渲染 DOM 调整选择器。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "测试仍 mock 模板 store 的 loginByUsername，未验证现有 session store 的 login 被调用，与 DoD D2「登录走现有 session store」矛盾。",
      "fix": "改为 mock @/stores/session 的 useSessionStore，断言 sessionLogin 被调用，并验证模板登录态写入（storageLocal userKey）。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "login success 用例中 mockLoginByUsername 的实现直接写入 storageLocal，绕过了真实 user store 的 setToken 逻辑，无法验证「写入模板登录态」的真实行为。",
      "fix": "让 mock 的 loginByUsername 调用真实 user store 的 loginByUsername 或直接断言 session store 登录后模板登录态被正确写入。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "DoD D3 要求「刷新页面可恢复会话」，但测试未覆盖刷新场景。",
      "fix": "增加用例：登录后重新挂载组件或重新创建 store，验证会话从 session store 恢复。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/store/modules/user.spec.ts",
      "issue": "toBeFalsy() 同时接受 null 和 undefined，虽然规格允许，但更精确的 toBeNull() 能更好表达 responsive-storage 的返回契约。",
      "fix": "可改为 toBeNull()，但非必须。"
    }
  ]
}