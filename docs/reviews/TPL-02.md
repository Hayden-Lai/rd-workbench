# 审核报告 TPL-02 TPL-02 修复 TPL-01 遗留的两个 spec 文件

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.2276
- 敏感类别：认证/会话衔接

## 最后一轮审核员结论
- verdict：**needs_changes**　测试文件修改后 lint/typecheck/build 通过，但 test 仍失败：LoginView.spec.ts 中 5 个用例因 mock 结构错误（mockSessionLogin 未被调用）而失败，且新增的刷新恢复用例断言 mock 固定值，未真正验证会话恢复，与 DoD D2/D3 会话语义不一致。
### P0（2）
- `apps/web/src/views/LoginView.spec.ts` 测试失败：mockSessionLogin 未被调用。vi.mock('@/stores/session') 中 useSessionStore 返回的 store 对象覆盖了 login 方法，但 LoginView.vue 实际调用的是 useUserStoreHook().loginByUsername，而 mockLoginByUsername 的实现中调用了 mockSessionLogin。由于 mockLoginByUsername 在 beforeEach 中被 mockReset 后重新 mockImplementation，但 mockSessionLogin 的 mockResolvedValue 在 beforeEach 中设置，理论上应生效。实际失败原因可能是 vi.mock 的工厂函数中 useSessionStore 返回的 store 对象未正确绑定 mockSessionLogin，或 mockLoginByUsername 的实现未正确调用 mockSessionLogin。需检查 mock 结构，确保 mockSessionLogin 被正确调用。 → 修正 vi.mock('@/stores/session') 的工厂函数，确保 useSessionStore 返回的 store 对象中的 login 方法引用 mockSessionLogin；或直接在 mockLoginByUsername 的实现中调用 mockSessionLogin，并确保 mockSessionLogin 在 beforeEach 中正确重置和设置返回值。
- `apps/web/src/views/LoginView.spec.ts` 新增的刷新恢复用例断言 mockFetchMe 被调用和 sessionStore.isLoggedIn 为 false，但 mockFetchMe 被 mockResolvedValue(undefined)，sessionStore.isLoggedIn 是 mock 的固定值 false，未真正验证会话恢复逻辑。 → 修改 mock 结构，使 sessionStore.fetchMe 在调用后更新 store 状态（如设置 user），并断言刷新后 sessionStore.isLoggedIn 为 true 或 user 被正确恢复；或直接测试 session store 的 fetchMe 逻辑，而非 mock 固定值。
### P1（2）
- `apps/web/src/views/LoginView.spec.ts` 错误用例（AUTH_INVALID_CREDENTIALS、AUTH_LOCKED）仍通过 mockLoginByUsername 断言，与 DoD D2 会话语义不一致。D2 要求登录走现有 session store，测试应断言 session store 的 login 被调用并抛出错误，而非 mockLoginByUsername。 → 将错误用例的断言改为 mockSessionLogin 被调用并抛出对应 ApiError，移除对 mockLoginByUsername 的依赖。
- `apps/web/src/views/LoginView.spec.ts` remember 用例中 mockLoginByUsername 的默认实现调用了 mockSessionLogin，但测试断言 mockSessionLogin 被调用时失败，说明 mock 结构未正确生效。 → 检查 vi.mock 工厂函数中 useSessionStore 的返回值，确保 login 方法正确引用 mockSessionLogin；或简化 mock 结构，直接 mock useUserStoreHook 的 loginByUsername 调用 session store。
### P2（1）
- `apps/web/src/store/modules/user.spec.ts` 断言从 toBeUndefined 改为 toBeFalsy，虽然修复了 null 问题，但 toBeFalsy 也接受空字符串、0 等值，可能削弱断言强度。 → 建议使用 toBeNull() 或 toBeUndefined() 明确期望值，避免过度宽松。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：❌ 失败
- build：✅ 通过

## 失败检查的输出（最后一轮，摘要）
### test
```
【关键报错行】
 ❯ src/views/LoginView.spec.ts (8 tests | 5 failed) 291ms
   × login errors > AUTH_INVALID_CREDENTIALS 显示账号或密码错误且不泄露账号是否存在 56ms
     → expected "spy" to be called with arguments: [ { username: 'alice', …(2) } ]
   × login errors > AUTH_LOCKED 显示剩余分钟数 29ms
   × remember > 勾选保持登录后提交参数包含 remember: true 41ms
   × remember > 不勾选保持登录时提交参数为 remember: false 27ms
   × login success > 刷新页面后可从 session store 恢复会话 26ms
     → expected "spy" to be called at least once
 Test Files  1 failed | 56 passed (57)
      Tests  5 failed | 269 passed (274)
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/views/LoginView.spec.ts > login errors > AUTH_INVALID_CREDENTIALS 显示账号或密码错误且不泄露账号是否存在
AssertionError: expected "spy" to be called with arguments: [ { username: 'alice', …(2) } ]
 FAIL  src/views/LoginView.spec.ts > login errors > AUTH_LOCKED 显示剩余分钟数
 FAIL  src/views/LoginView.spec.ts > remember > 勾选保持登录后提交参数包含 remember: true
 FAIL  src/views/LoginView.spec.ts > remember > 不勾选保持登录时提交参数为 remember: false
 FAIL  src/views/LoginView.spec.ts > login success > 刷新页面后可从 session store 恢复会话
AssertionError: expected "spy" to be called at least once
【输出末尾】
    261|       password: 'secret',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/5]⎯

 FAIL  src/views/LoginView.spec.ts > login success > 刷新页面后可从 session store 恢复会话
AssertionError: expected "spy" to be called at least once
 ❯ src/views/LoginView.spec.ts:321:25
    319|     // 刷新后 session store 应通过 fetchMe 恢复会话
    320|     const sessionStore = useSessionStore(pinia);
    321|     expect(mockFetchMe).toHaveBeenCalled();
       |                         ^
    322|     expect(sessionStore.isLoggedIn).toBe(false);
    323|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[5/5]⎯
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "LoginView.spec.ts 的 6 个用例因选择器与实际 DOM 不匹配而失败，且测试期望与 DoD D2/D3 的会话语义不一致；user.spec.ts 的断言修改符合规格。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/TPL-02/r0-frontend-prompt.md：v-html"]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "LoginView.spec.ts 中两个错误用例通过 vi.mocked(...).mockReturnValue 覆盖已 mock 的模块导出，导致 TypeError，测试失败；且测试期望与 DoD D2/D3 的会话语义不一致。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/TPL-02/r0-frontend-prompt.md：v-html", "docs/runs/TPL-02/r0-reviewer-prompt.md：v-html", "docs/runs/TPL-02/r1-frontend-prompt.md：v-html", "docs/runs/TPL-02/r1-frontend-response.md：v-html"]}
- 第 2 轮：{"verdict": "needs_changes", "summary": "测试文件修改后四项检查通过，但 LoginView.spec.ts 中新增的刷新恢复用例断言的是 mock 的固定值，未真正验证会话恢复；且错误用例仍通过 mockLoginByUsername 断言，与 D2/D3 会话语义不一致。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true}, "violations": [], "scan": ["docs/runs/TPL-02/r0-frontend-prompt.md：v-html", "docs/runs/TPL-02/r0-reviewer-prompt.md：v-html", "docs/runs/TPL-02/r1-frontend-prompt.md：v-html", "docs/runs/TPL-02/r1-frontend-response.md：v-html", "docs/runs/TPL-02/r1-reviewer-prompt.md：v-html", "docs/runs/TPL-02/r2-frontend-prompt.md：v-html"]}
- 第 3 轮：{"verdict": "needs_changes", "summary": "测试文件修改后 lint/typecheck/build 通过，但 test 仍失败：LoginView.spec.ts 中 5 个用例因 mock 结构错误（mockSessionLogin 未被调用）而失败，且新增的刷新恢复用例断言 mock 固定值，未真正验证会话恢复，与 DoD D2/D3 会话语义不一致。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/TPL-02/r0-frontend-prompt.md：v-html", "docs/runs/TPL-02/r0-reviewer-prompt.md：v-html", "docs/runs/TPL-02/r1-frontend-prompt.md：v-html", "docs/runs/TPL-02/r1-frontend-response.md：v-html", "docs/runs/TPL-02/r1-reviewer-prompt.md：v-html", "docs/runs/TPL-02/r2-frontend-prompt.md：v-html", 

## 改动文件
```
apps/web/src/store/modules/user.spec.ts  |    2 +-
 apps/web/src/views/LoginView.spec.ts     |  155 +-
 docs/runs/LIVE.md                        |    3 +
 docs/runs/TPL-02/r0-frontend-prompt.md   | 4329 ++++++++++++++++++++++++++
 docs/runs/TPL-02/r0-frontend-response.md |  382 +++
 docs/runs/TPL-02/r0-reviewer-prompt.md   | 4879 ++++++++++++++++++++++++++++++
 docs/runs/TPL-02/r0-reviewer-response.md |   61 +
 docs/runs/TPL-02/r1-frontend-prompt.md   | 4757 +++++++++++++++++++++++++++++
 docs/runs/TPL-02/r1-frontend-response.md |  423 +++
 docs/runs/TPL-02/r1-reviewer-prompt.md   | 4838 +++++++++++++++++++++++++++++
 docs/runs/TPL-02/r1-reviewer-response.md |   49 +
 docs/runs/TPL-02/r2-frontend-prompt.md   | 4831 +++++++++++++++++++++++++++++
 docs/runs/TPL-02/r2-frontend-response.md |  413 +++
 docs/runs/TPL-02/r2-reviewer-prompt.md   | 4819 +++++++++++++++++++++++++++++
 docs/runs/TPL-02/r2-reviewer-response.md |   43 +
 docs/runs/TPL-02/r3-frontend-prompt.md   | 4783 +++++++++++++++++++++++++++++
 docs/runs/TPL-02/r3-frontend-response.md |  447 +++
 17 files changed, 35168 insertions(+), 46 deletions(-)
```
