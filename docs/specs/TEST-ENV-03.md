# TEST-ENV-03 测试环境：结算页测试打开「更多」菜单后等待下拉项渲染

## 背景与根因（总管已在临时副本上验证）
TEST-ENV-02 已去掉两个结算页 spec 里的 stubs: { teleport: true }。之后 SettlementView.spec.ts 的「选月后用解析出的数字 id 调 getSettlement」通过，但 settlement.spec.ts 仍有 2 个用例失败：
- 「生成草稿→检查异常→发布流程」
- 「草稿状态显示发布主按钮和更多菜单」
都失败在 await openMoreMenu(wrapper) 之后 expect(generate).toBeDefined()，找不到 .el-dropdown-menu__item。

根因不是 Teleport，而是渲染时机：SettlementActions.vue 的 el-dropdown 设了 :persistent="false"，菜单在点击「更多」后才创建，并且要等一小段异步延迟才出现在 DOM 里。总管在临时副本里，在 openMoreMenu 之后等待约 400ms 再 flushPromises，两个文件的失败用例全部通过（菜单项「生成草稿」「检查异常」都能找到）。浏览器里结算页正常。

## 要做的修改（只改测试文件）
修改下面 2 个文件里的辅助函数 openMoreMenu：在 await trigger.trigger('click') 和 await flushPromises() 之后，等待下拉菜单项出现，例如：
  await new Promise((resolve) => setTimeout(resolve, 50));
  await flushPromises();
或者用 vi.waitFor 轮询直到 wrapper 里出现 .el-dropdown-menu__item（最多约 1000ms；若该用例本来就没有「更多」菜单则不要因此报错，可在超时后直接返回）。
- apps/web/src/components/settlement/settlement.spec.ts
- apps/web/src/views/SettlementView.spec.ts
其他内容一律不动。

## 不要做
不改任何 .vue 或其他实现文件；不删用例名；不用 skip/only；不新增打桩；不重新加回 teleport 打桩。

## 验收
apps/web 全量 vitest 通过且无 Unhandled Errors；lint、typecheck、build 通过。
