# TPL-02 第 3 轮 reviewer 原始回复（2026-12-15 19:01:49 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试文件修改后 lint/typecheck/build 通过，但 test 仍失败：LoginView.spec.ts 中 5 个用例因 mock 结构错误（mockSessionLogin 未被调用）而失败，且新增的刷新恢复用例断言 mock 固定值，未真正验证会话恢复，与 DoD D2/D3 会话语义不一致。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "本任务未涉及 rdw.ts 路由表修改，rdw.spec 未在本次 diff 中；D1 为 TPL-01 遗留验证项，本次仅修复两个 spec 文件，未破坏相关路由。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "LoginView.spec.ts 中 mockLoginByUsername 的实现调用了 mockSessionLogin，但测试断言 mockSessionLogin 被调用时失败（expected spy to be called），说明 mock 结构未正确生效；且错误用例仍通过 mockLoginByUsername 断言，与 D2 会话语义不一致。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "新增的刷新恢复用例仅断言 mockFetchMe 被调用和 sessionStore.isLoggedIn 为 false（mock 固定值），未真正验证会话恢复；退出清理模板登录态的断言在 user.spec.ts 中已修复，但 LoginView.spec.ts 未覆盖退出场景。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint、typecheck、build 通过，但 test 失败（5 个用例失败），不满足全绿要求。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "测试失败：mockSessionLogin 未被调用。vi.mock('@/stores/session') 中 useSessionStore 返回的 store 对象覆盖了 login 方法，但 LoginView.vue 实际调用的是 useUserStoreHook().loginByUsername，而 mockLoginByUsername 的实现中调用了 mockSessionLogin。由于 mockLoginByUsername 在 beforeEach 中被 mockReset 后重新 mockImplementation，但 mockSessionLogin 的 mockResolvedValue 在 beforeEach 中设置，理论上应生效。实际失败原因可能是 vi.mock 的工厂函数中 useSessionStore 返回的 store 对象未正确绑定 mockSessionLogin，或 mockLoginByUsername 的实现未正确调用 mockSessionLogin。需检查 mock 结构，确保 mockSessionLogin 被正确调用。",
      "fix": "修正 vi.mock('@/stores/session') 的工厂函数，确保 useSessionStore 返回的 store 对象中的 login 方法引用 mockSessionLogin；或直接在 mockLoginByUsername 的实现中调用 mockSessionLogin，并确保 mockSessionLogin 在 beforeEach 中正确重置和设置返回值。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "新增的刷新恢复用例断言 mockFetchMe 被调用和 sessionStore.isLoggedIn 为 false，但 mockFetchMe 被 mockResolvedValue(undefined)，sessionStore.isLoggedIn 是 mock 的固定值 false，未真正验证会话恢复逻辑。",
      "fix": "修改 mock 结构，使 sessionStore.fetchMe 在调用后更新 store 状态（如设置 user），并断言刷新后 sessionStore.isLoggedIn 为 true 或 user 被正确恢复；或直接测试 session store 的 fetchMe 逻辑，而非 mock 固定值。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "错误用例（AUTH_INVALID_CREDENTIALS、AUTH_LOCKED）仍通过 mockLoginByUsername 断言，与 DoD D2 会话语义不一致。D2 要求登录走现有 session store，测试应断言 session store 的 login 被调用并抛出错误，而非 mockLoginByUsername。",
      "fix": "将错误用例的断言改为 mockSessionLogin 被调用并抛出对应 ApiError，移除对 mockLoginByUsername 的依赖。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "remember 用例中 mockLoginByUsername 的默认实现调用了 mockSessionLogin，但测试断言 mockSessionLogin 被调用时失败，说明 mock 结构未正确生效。",
      "fix": "检查 vi.mock 工厂函数中 useSessionStore 的返回值，确保 login 方法正确引用 mockSessionLogin；或简化 mock 结构，直接 mock useUserStoreHook 的 loginByUsername 调用 session store。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/store/modules/user.spec.ts",
      "issue": "断言从 toBeUndefined 改为 toBeFalsy，虽然修复了 null 问题，但 toBeFalsy 也接受空字符串、0 等值，可能削弱断言强度。",
      "fix": "建议使用 toBeNull() 或 toBeUndefined() 明确期望值，避免过度宽松。"
    }
  ]
}