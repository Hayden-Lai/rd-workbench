# TPL-02 修复 TPL-01 遗留的两个测试文件（仅改 spec，不改实现）

背景：TPL-01 已接线并通过构建，实际运行正常。两个由 DeepSeek 写的测试文件仍有缺陷，需修复。实现文件（LoginView.vue、user.ts 等）已由总管合入，禁止修改。

## 缺陷 1：apps/web/src/views/LoginView.spec.ts
- typecheck 报错：`src/views/LoginView.spec.ts(7,3): error TS2305: Module '"vue-router"' has no exported member 'defineComponent'.`
- `defineComponent` 应从 'vue' 导入，不是 'vue-router'。同时核对该文件其余导入是否来自正确模块。

## 缺陷 2：apps/web/src/store/modules/user.spec.ts
- 失败用例：「pure-user store 登录/登出 > logOut 先调 session store 的 logout 再清理模板登录态」。
- 第 100 行 `expect(storageLocal().getItem(userKey)).toBeUndefined()` 实际得到 `null`（responsive-storage 的 getItem 对不存在的键返回 null）。
- 断言改为接受“无值”即可（例如 `toBeFalsy()` 或 `toBeNull()`），不得削弱对 sessionLogout 调用次数、router.push("/login")、resetRouter 的断言。

## 验收
- apps/web 下 vue-tsc 无错误；vitest 全部通过（含这两个文件）；eslint 干净。
- 只输出这两个测试文件，不得修改其他文件。
