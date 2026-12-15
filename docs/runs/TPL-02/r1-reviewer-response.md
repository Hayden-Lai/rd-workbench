# TPL-02 第 1 轮 reviewer 原始回复（2026-12-15 18:59:06 北京时间）

{
  "verdict": "needs_changes",
  "summary": "LoginView.spec.ts 中两个错误用例通过 vi.mocked(...).mockReturnValue 覆盖已 mock 的模块导出，导致 TypeError，测试失败；且测试期望与 DoD D2/D3 的会话语义不一致。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "本任务未涉及 rdw.ts 路由表，D1 由 TPL-01 验证，不在本次 diff 范围内。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "LoginView.spec.ts 中 mock 的 loginByUsername 内部调用 mockSessionLogin 并写入模板登录态，但错误用例试图用 vi.mocked(...).mockReturnValue 覆盖已 mock 的 useUserStoreHook，导致测试失败；且测试未真正验证登录走 session store。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "刷新恢复会话的测试仅断言 mock 的 session store isLoggedIn 为 true，未验证真实会话恢复逻辑；退出清理模板登录态在 user.spec.ts 中仅改为 toBeFalsy，未验证服务端会话与模板登录态同时清理。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "test 检查失败：LoginView.spec.ts 2 个用例失败，TypeError: vi.mocked(...).mockReturnValue is not a function。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "错误用例中 vi.mocked((await import('@/store/modules/user')).useUserStoreHook).mockReturnValue(...) 对已通过 vi.mock 工厂 mock 的模块导出调用 mockReturnValue，但该导出不是 vi.fn()，导致 TypeError，测试失败。",
      "fix": "删除错误用例中的 vi.mocked(...).mockReturnValue 覆盖逻辑，改为在 vi.mock 工厂中直接使用可变的 mockLoginByUsername（如 vi.hoisted 中定义 mockLoginByUsername，并在 beforeEach 中 mockReset/mockRejectedValue），或使用 mockImplementation 动态改变行为。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "测试期望与 DoD D2/D3 会话语义不一致：登录成功用例仅断言 mockSessionLogin 被调用，未验证模板登录态写入；刷新恢复用例仅断言 mock 的 isLoggedIn 为 true，未验证真实会话恢复。",
      "fix": "根据 DoD D2/D3 调整测试断言：登录成功用例应验证 session store 的 login 被调用且模板登录态写入（如 storageLocal 中 userKey 存在）；刷新恢复用例应模拟真实 session store 的 fetchMe 或重新创建 store 后验证会话恢复。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/store/modules/user.spec.ts",
      "issue": "将 toBeUndefined 改为 toBeFalsy 虽然修复了 null 断言，但语义上更推荐 toBeNull 以明确期望值。",
      "fix": "改为 expect(storageLocal().getItem(userKey)).toBeNull()。"
    }
  ]
}