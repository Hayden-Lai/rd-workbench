# EP-00 第 0 轮 product 原始回复（2026-12-15 16:25:56 北京时间）

# EP-00 Element Plus 接入规格

## 1 目标与范围

把 Element Plus 接入到 apps/web 前端工程，做四件事：

1. **全量注册**：在 main.ts 里注册 Element Plus 组件库，并启用中文 locale。
2. **主题映射**：新建 element-theme.css，把 Element Plus 的 CSS 变量映射到我们自己的设计令牌（tokens.css / themes.css），保证明暗两套主题都生效，且我们的覆盖优先级高于 Element Plus 默认样式。
3. **确认弹窗工具**：新建 utils/confirm.ts，提供 confirmDanger 和 confirmAction 两个函数，统一全站确认弹窗的调用方式。
4. **单测**：为 confirm.ts 写单测，保证确认/取消/关闭/异常四种路径都覆盖。

**范围边界**：只动 main.ts 和新建 3 个文件（element-theme.css、confirm.ts、confirm.spec.ts）。不改任何页面、组件、api、stores、路由、后端。

**依赖**：element-plus 和 @element-plus/icons-vue 已在 apps/web/package.json 的 dependencies 里，pnpm-lock 已更新，本任务不碰依赖文件。

---

## 2 要改/新建的文件清单

| 文件 | 操作 | 改动内容 |
|---|---|---|
| apps/web/src/main.ts | 修改 | 新增 3 行 import + 1 行 app.use(ElementPlus, { locale: zhCn })；调整样式 import 顺序 |
| apps/web/src/styles/element-theme.css | 新建 | Element Plus CSS 变量 → 设计令牌映射 + 组件微调样式 |
| apps/web/src/utils/confirm.ts | 新建 | confirmDanger / confirmAction 两个函数 |
| apps/web/src/utils/confirm.spec.ts | 新建 | 4 个测试用例 |

**明确不动的文件**：apps/web/package.json、pnpm-lock.yaml、apps/web/src/styles/tokens.css、apps/web/src/styles/themes.css、apps/web/src/styles/base.css、任何 views/ 和 components/ 下的文件、任何 api/ 下的文件、packages/ 下所有文件。

---

## 3 现有代码原文摘录

### 3.1 apps/web/src/main.ts（当前完整内容）

```typescript
import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { createAppPinia } from './stores';
import { useThemeStore } from './stores/theme';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';

const app = createApp(App);
const pinia = createAppPinia();
app.use(pinia);
app.use(router);

useThemeStore(pinia).initTheme();

app.mount('#app');
```

### 3.2 apps/web/src/styles/tokens.css 中要引用的变量（原文摘录）

```css
:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-warm: #f1f5f9;
  --fg: #18181b;
  --fg-2: #3f3f46;
  --muted: #71717a;
  --border: #e4e4e7;
  --border-soft: #f4f4f5;
  --accent: #4f46e5;
  --accent-hover: #4338ca;
  --success: #16a34a;
  --warn: #d97706;
  --danger: #dc2626;
  --font-body: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
}
```

### 3.3 apps/web/src/styles/themes.css 中暗色主题覆盖（原文摘录）

```css
html[data-theme="dark"],
html[data-theme="night"] {
  --bg: #09090b;
  --surface: #18181b;
  --surface-warm: #1f1f23;
  --fg: #fafafa;
  --fg-2: #d4d4d8;
  --muted: #a1a1aa;
  --border: #27272a;
  --border-soft: #1f1f23;
  --accent: #818cf8;
  --accent-hover: #a5b4fc;
  --success: #22c55e;
  --warn: #f59e0b;
  --danger: #ef4444;
}
```

### 3.4 公共约定第 4 条：confirm.ts 函数签名（原文）

```typescript
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 主色确认按钮，其余同上
```

### 3.5 现有测试命令

```bash
pnpm --filter @rdw/web test
```

main.ts 没有单测，不需要为 main.ts 写测试。

---

## 4 页面与交互定义

本任务不涉及页面交互，只涉及基础设施。下面按文件说明行为。

### 4.1 main.ts 改动后的完整内容（目标状态）

```typescript
import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import App from './App.vue';
import { router } from './router';
import { createAppPinia } from './stores';
import { useThemeStore } from './stores/theme';
import 'element-plus/dist/index.css';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';
import './styles/element-theme.css';

const app = createApp(App);
const pinia = createAppPinia();
app.use(pinia);
app.use(router);
app.use(ElementPlus, { locale: zhCn });

useThemeStore(pinia).initTheme();

app.mount('#app');
```

**关键点**：

- `app.use(ElementPlus, { locale: zhCn })` 必须在 `app.use(router)` 之后、`app.mount('#app')` 之前。
- 样式 import 顺序必须是：element-plus css → tokens.css → themes.css → base.css → element-theme.css。element-theme.css 放最后，保证我们的覆盖生效。
- 不要动 `useThemeStore(pinia).initTheme()` 这一行，它必须在 mount 之前执行。

### 4.2 element-theme.css 内容定义

#### 4.2.1 变量映射（写在 :root 下）

| Element Plus 变量 | 映射值 |
|---|---|
| --el-color-primary | var(--accent) |
| --el-color-primary-light-3 | color-mix(in srgb, var(--accent) 70%, #fff) |
| --el-color-primary-light-5 | color-mix(in srgb, var(--accent) 50%, #fff) |
| --el-color-primary-light-7 | color-mix(in srgb, var(--accent) 30%, #fff) |
| --el-color-primary-light-8 | color-mix(in srgb, var(--accent) 20%, #fff) |
| --el-color-primary-light-9 | color-mix(in srgb, var(--accent) 10%, #fff) |
| --el-color-primary-dark-2 | var(--accent-hover) |
| --el-color-success | var(--success) |
| --el-color-warning | var(--warn) |
| --el-color-danger | var(--danger) |
| --el-border-color | var(--border) |
| --el-border-color-light | var(--border-soft) |
| --el-border-color-lighter | var(--border-soft) |
| --el-text-color-primary | var(--fg) |
| --el-text-color-regular | var(--fg-2) |
| --el-text-color-secondary | var(--muted) |
| --el-bg-color | var(--surface) |
| --el-bg-color-page | var(--bg) |
| --el-fill-color-light | var(--surface-warm) |
| --el-fill-color-lighter | var(--surface-warm) |
| --el-border-radius-base | 8px |
| --el-border-radius-small | 6px |
| --el-font-family | var(--font-body) |

**--el-component-size 保持默认，不写。**

#### 4.2.2 组件微调样式

```css
/* el-table 表头 */
.el-table th.el-table__cell {
  background-color: var(--surface-warm);
  color: var(--muted);
  font-size: 12px;
}

/* el-dialog 圆角 */
.el-dialog {
  border-radius: 12px;
}

/* el-button 字重 */
.el-button {
  font-weight: 500;
}

/* el-tag 默认浅底 */
.el-tag {
  background-color: var(--surface-warm);
  border-color: var(--border-soft);
  color: var(--fg-2);
}
```

#### 4.2.3 暗色主题兼容

所有映射都通过 var(--xxx) 引用令牌，而 tokens.css / themes.css 已经在 `html[data-theme="dark"]` 和 `html[data-theme="night"]` 下覆盖了这些令牌的值。因此 element-theme.css **不需要**单独写暗色覆盖块，自动跟随主题切换。

**注意**：color-mix 里的 `#fff` 是固定的白色，在暗色主题下 light-3/5/7/8/9 会偏亮。这是任务大纲明确指定的写法，按大纲执行，不自行调整。

### 4.3 confirm.ts 行为定义

#### 4.3.1 函数签名

```typescript
import { ElMessageBox } from 'element-plus';

export async function confirmDanger(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string }
): Promise<boolean>

export async function confirmAction(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string }
): Promise<boolean>
```

#### 4.3.2 内部实现规则

两个函数共用一个内部实现，区别只在 `confirmButtonClass`：

- **confirmDanger**：`confirmButtonClass: 'el-button--danger'`
- **confirmAction**：不传 `confirmButtonClass`

调用 ElMessageBox.confirm 的参数：

```typescript
ElMessageBox.confirm(message, options?.title ?? '请确认', {
  type: 'warning',
  confirmButtonText: options?.confirmText ?? '确认',
  cancelButtonText: options?.cancelText ?? '取消',
  confirmButtonClass: danger ? 'el-button--danger' : undefined,
  autofocus: false,
  closeOnClickModal: false,
})
```

**返回值规则**：

| 场景 | 返回值 |
|---|---|
| 用户点确认 | resolve → 返回 `true` |
| 用户点取消 | reject('cancel') → 捕获后返回 `false` |
| 用户点 X 关闭 / 点遮罩关闭 | reject('close') → 捕获后返回 `false` |
| 其他异常（如网络错误、代码 bug） | 继续抛出，不吞掉 |

**实现要点**：用 try/catch 包裹，catch 里判断 error 是否为字符串 'cancel' 或 'close'（或 error === 'cancel' / error === 'close'），是则返回 false，否则 `throw error` 重新抛出。

**默认文案**：确认按钮「确认」，取消按钮「取消」，标题「请确认」。

---

## 5 权限矩阵

本任务不涉及角色权限，所有改动都是全局基础设施，对五个角色（销售/工程师/组长/经理/BOSS）行为完全一致。无权限相关逻辑。

---

## 6 业务规则与边界情况

| 边界情况 | 处理方式 |
|---|---|
| options 为 undefined | 使用默认值：title='请确认'，confirmText='确认'，cancelText='取消' |
| options 只传了部分字段 | 未传的字段用默认值，已传的用传入值 |
| message 为空字符串 | 照常传给 ElMessageBox，不额外处理 |
| 用户按 ESC 关闭弹窗 | ElMessageBox 默认行为，reject('close')，返回 false |
| 用户点遮罩关闭 | closeOnClickModal: false 已禁止，不会发生 |
| 暗色主题下 color-mix 的 #fff 固定白色 | 按大纲执行，不调整 |
| 旧 data-theme 值（如 night） | themes.css 已兼容，element-theme.css 通过 var() 自动跟随 |
| ElMessageBox.confirm 抛出的非 cancel/close 异常 | 重新抛出，不吞掉 |

---

## 7 必须新增或更新的测试用例清单

文件：apps/web/src/utils/confirm.spec.ts

**Mock 方式**：`vi.mock('element-plus', ...)` 替换 ElMessageBox.confirm。

### 用例 1

```
describe('confirmDanger')
  it('确认时返回 true')
    前置：mock ElMessageBox.confirm resolve
    触发：await confirmDanger('确定删除吗？')
    断言：返回值为 true；ElMessageBox.confirm 被调用且 confirmButtonClass 含 'el-button--danger'
```

### 用例 2

```
describe('confirmDanger')
  it('取消时返回 false')
    前置：mock ElMessageBox.confirm reject('cancel')
    触发：await confirmDanger('确定删除吗？')
    断言：返回值为 false，不抛异常
```

### 用例 3

```
describe('confirmDanger')
  it('关闭时返回 false')
    前置：mock ElMessageBox.confirm reject('close')
    触发：await confirmDanger('确定删除吗？')
    断言：返回值为 false，不抛异常
```

### 用例 4

```
describe('confirmDanger')
  it('其他异常继续抛出')
    前置：mock ElMessageBox.confirm reject(new Error('boom'))
    触发：await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom')
    断言：异常被抛出
```

### 用例 5

```
describe('confirmAction')
  it('确认时返回 true 且不带 danger class')
    前置：mock ElMessageBox.confirm resolve
    触发：await confirmAction('确定提交吗？')
    断言：返回值为 true；confirmButtonClass 不含 'el-button--danger'（undefined 或不含该字符串）
```

### 用例 6

```
describe('confirmAction')
  it('取消时返回 false')
    前置：mock ElMessageBox.confirm reject('cancel')
    触发：await confirmAction('确定提交吗？')
    断言：返回值为 false
```

### 用例 7（可选但建议）

```
describe('confirmDanger')
  it('自定义文案透传')
    前置：mock ElMessageBox.confirm resolve
    触发：await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' })
    断言：ElMessageBox.confirm 被调用时 title='T'，confirmButtonText='删'，cancelButtonText='留'
```

**已有测试**：不得删除或修改任何已有 spec 文件的用例。main.ts 没有单测，不需要新增。

---

## 8 明确不准动的地方

1. **apps/web/package.json** —— 不碰。
2. **pnpm-lock.yaml** —— 不碰。
3. **apps/web/src/styles/tokens.css** —— 不碰。
4. **apps/web/src/styles/themes.css** —— 不碰。
5. **apps/web/src/styles/base.css** —— 不碰。
6. **任何 views/ 下的文件** —— 不碰。
7. **任何 components/ 下的文件** —— 不碰。
8. **任何 api/ 下的文件** —— 不碰。
9. **packages/ 下所有文件** —— 不碰。
10. **apps/web/src/router/、stores/、App.vue** —— 不碰。
11. **已有 spec 文件** —— 不删不改。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. `apps/web/src/main.ts` 中存在 `import ElementPlus from 'element-plus'`。
2. `apps/web/src/main.ts` 中存在 `import zhCn from 'element-plus/es/locale/lang/zh-cn'`。
3. `apps/web/src/main.ts` 中存在 `import 'element-plus/dist/index.css'`。
4. `apps/web/src/main.ts` 中存在 `app.use(ElementPlus, { locale: zhCn })`，且位于 `app.use(router)` 之后、`app.mount('#app')` 之前。
5. `apps/web/src/main.ts` 中样式 import 顺序为：element-plus css → tokens.css → themes.css → base.css → element-theme.css（element-theme.css 在最后）。
6. `apps/web/src/styles/element-theme.css` 存在，且包含大纲第 2 条列出的全部变量映射（--el-color-primary、--el-color-primary-light-3/5/7/8/9、--el-color-primary-dark-2、--el-color-success/warning/danger、--el-border-color、--el-border-color-light/lighter、--el-text-color-primary/regular/secondary、--el-bg-color、--el-bg-color-page、--el-fill-color-light/lighter、--el-border-radius-base、--el-border-radius-small、--el-font-family）。
7. `apps/web/src/styles/element-theme.css` 中 light-3/5/7/8/9 使用 `color-mix(in srgb, var(--accent) N%, #fff)`，N 分别为 70/50/30/20/10。
8. `apps/web/src/styles/element-theme.css` 中 el-table 表头样式存在：background-color: var(--surface-warm)、color: var(--muted)、font-size: 12px。
9. `apps/web/src/styles/element-theme.css` 中 .el-dialog 有 border-radius: 12px。
10. `apps/web/src/styles/element-theme.css` 中 .el-button 有 font-weight: 500。
11. `apps/web/src/styles/element-theme.css` 中 .el-tag 有浅底样式（background-color: var(--surface-warm)）。
12. `apps/web/src/utils/confirm.ts` 存在，导出 `confirmDanger` 和 `confirmAction`，签名与公共约定第 4 条完全一致。
13. `confirmDanger` 调用 ElMessageBox.confirm 时传入 `confirmButtonClass: 'el-button--danger'`；`confirmAction` 不传 confirmButtonClass。
14. 两个函数都传 `autofocus: false` 和 `closeOnClickModal: false`。
15. 取消（reject 'cancel'）和关闭（reject 'close'）都返回 false 不抛异常；其他异常继续抛出。
16. 默认 title 为「请确认」，默认 confirmButtonText 为「确认」，默认 cancelButtonText 为「取消」。
17. `apps/web/src/utils/confirm.spec.ts` 存在，用 `vi.mock('element-plus', ...)` 替换 ElMessageBox.confirm。
18. 测试覆盖：确认返回 true、取消返回 false、关闭返回 false、其他 Error 继续抛出、danger 时 confirmButtonClass 含 el-button--danger、action 时不含。
19. 运行 `pnpm --filter @rdw/web test` 全绿，无 skip/only/todo。
20. 运行 `pnpm --filter @rdw/web typecheck` 通过。