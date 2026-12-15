# TPL-02 第 2 轮 reviewer 原始回复（2026-12-15 19:00:21 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试文件修改后四项检查通过，但 LoginView.spec.ts 中新增的刷新恢复用例断言的是 mock 的固定值，未真正验证会话恢复；且错误用例仍通过 mockLoginByUsername 断言，与 D2/D3 会话语义不一致。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "本任务未修改 rdw.ts 或 rdw.spec，D1 由 TPL-01 遗留验证，不在本次 diff 范围内。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "LoginView.spec.ts 中 mockLoginByUsername 实现调用 mockSessionLogin 并写入模板登录态，断言 mockSessionLogin 被调用且 localStorage 写入 roles/permissions/username。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "user.spec.ts 断言 sessionLogout 调用、localStorage 清理、router.push('/login')、resetRouter 调用，覆盖退出清理；但 LoginView.spec.ts 新增的刷新恢复用例仅断言 mock 的 isLoggedIn 为 true，未验证真实 session store 状态恢复。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 均通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P1",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "新增的刷新恢复用例断言的是 vi.mock 中硬编码的 isLoggedIn: true，未验证真实 session store 在刷新后能否恢复会话，测试通过也无法证明 D3 的刷新恢复能力。",
      "fix": "移除对 @/stores/session 的 mock 或改为使用真实 session store，在刷新后调用 fetchMe 或检查真实状态，断言会话确实恢复；若无法在单测中模拟真实刷新，应改为验证 session store 的持久化机制或明确标注该用例为集成测试范围。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/LoginView.spec.ts",
      "issue": "login errors 用例仍通过 mockLoginByUsername 断言调用参数，但 D2 要求登录走 session store，测试期望与 DoD 会话语义不一致。",
      "fix": "将错误用例改为断言 mockSessionLogin 被调用并抛出对应 ApiError，或调整 mockLoginByUsername 实现使其在调用 mockSessionLogin 后抛出错误，确保测试验证的是 session store 的登录流程。"
    }
  ]
}