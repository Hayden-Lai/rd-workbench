# TPL-02a 修复 apps/web/src/views/LoginView.spec.ts（只改这一个文件）

由 TPL-02 拆出。TPL-02 一次改两个文件、范围过大，返工 3 轮仍失败，原因是写手把范围扩成了「重写 mock 结构」。本任务范围极小：**只做下面两处机械修正，不改 mock 结构、不增删用例、不改用例名。**

## 当前问题（原样）
typecheck 报错：
```
src/views/LoginView.spec.ts(7,3): error TS2305: Module '"vue-router"' has no exported member 'defineComponent'.
```
import 修正后，6 个用例仍失败，原因是选择器与实际渲染不符：LoginView.vue 里 data-testid 是写在 el-input 组件上的（见上下文中的 LoginView.vue），渲染后该属性落在 `<input>` 元素本身，而不是外层 div，所以 `div[data-testid="username"] input` 找不到元素。

## 必须做的两处修改
1. `defineComponent` 改为从 'vue' 导入（新增 `import { defineComponent } from 'vue';`），并从 'vue-router' 的导入列表里删掉它。
2. 全文把选择器 `div[data-testid="username"] input` 改为 `input[data-testid="username"]`，把 `div[data-testid="password"] input` 改为 `input[data-testid="password"]`（共 submitLogin 与 no prefilled 用例里 4 处）。`label[data-testid="remember"] input[type="checkbox"]` 不要改。

总管已在临时副本上验证：只做这两处修改后，该文件 7 个用例全部通过。

## 明确不要做
- 不要改 vi.mock 工厂、mockLoginByUsername 及其它 mock；不要新增「刷新恢复」或 session store 相关用例（那属于 user.spec.ts 的范围，另有任务）。
- 不要改 LoginView.vue 及任何其他文件。

## 验收
- vue-tsc 无错；该文件全部用例通过；lint 干净；build 通过。只输出 apps/web/src/views/LoginView.spec.ts 一个文件。
