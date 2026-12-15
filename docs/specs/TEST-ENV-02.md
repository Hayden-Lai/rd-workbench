# TEST-ENV-02 测试环境：去掉结算页测试里的 teleport 打桩

## 背景与根因（总管已验证）
EP-07 结算中心第 3 轮版本有 3 个用例失败：
- apps/web/src/components/settlement/settlement.spec.ts：「生成草稿→检查异常→发布流程」「草稿状态显示发布主按钮和更多菜单」，都失败在点击「更多」后 expect(generate).toBeDefined()，找不到 .el-dropdown-menu__item。
- apps/web/src/views/SettlementView.spec.ts：「选月后用解析出的数字 id 调 getSettlement」，另有 1 个 Unhandled Error。

这两个 spec 的 mount 配置里有 stubs: { teleport: true }（小写 teleport）。Element Plus 的 el-dropdown / el-select / el-dialog 依赖真正的 Teleport，把它打桩后 jsdom 里下拉菜单不渲染或触发递归更新。这和 TEST-ENV-01 修掉的是同一个问题（见 docs/specs/TEST-ENV-01.md）。浏览器里结算页显示正常：默认月份是最近有数据的 2026-11，数据正常显示。

## 要做的修改（只改测试文件）
删除下面 2 个文件 mount 配置里的 stubs: { teleport: true } 这一行（若改后语法需要调整，保持语法正确）：
- apps/web/src/components/settlement/settlement.spec.ts
- apps/web/src/views/SettlementView.spec.ts
其他内容一律不动。

## 不要做
不改任何 .vue 或其他实现文件；不删用例名；不用 skip/only；不新增其他打桩。

## 验收
apps/web 全量 vitest 通过且无 Unhandled Errors；lint、typecheck、build 通过。
