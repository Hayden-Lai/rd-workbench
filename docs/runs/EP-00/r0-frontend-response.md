# EP-00 第 0 轮 frontend 原始回复（2026-12-15 16:28:39 北京时间）

<details><summary>思考过程</summary>

We need to implement EP-00 according to specs. Need to output only allowed files:

- apps/web/src/main.ts
- apps/web/src/styles/element-theme.css
- apps/web/src/utils/confirm.ts
- apps/web/src/utils/confirm.spec.ts

We need strict follow specs. We need create files with exact content. Need ensure lint/typecheck/test/build pass.

Let's examine current main.ts as given. Spec says target main.ts content. We should use it. But note existing main.ts uses `import { router } from './router';` and router is exported. In signature says router exported. That's fine.

Need write element-theme.css mapping variables, with :root and perhaps maybe need apply on html level? Spec says under `:root`. We'll follow.

Need confirm.ts. Signature and behavior. Use ElMessageBox.

Need confirm.spec.ts. Use Vitest. We need understand `vi.mock('element-plus', ...)`. Since element-plus might not be installed? It is. But in spec says mock. We should mock correctly.

Need avoid using `any`. In confirm.ts we need type error in catch. Since ElMessageBox.confirm rejects with unknown type. We can do:

try {
  await ElMessageBox.confirm(message, options?.title ?? '请确认', {...});
  return true;
} catch (error: unknown) {
  if (error === 'cancel' || error === 'close') {
    return false;
  }
  throw error;
}

Potential TypeScript strictness. `ElMessageBox.confirm` signature: `confirm(message: string, title: string, options?: ElMessageBoxOptions): Promise<MessageBoxData>`? Actually MessageData typed as some. Catching unknown is fine.

But `options` name conflicts with imported? It's fine.

confirmDanger and confirmAction should share internal. We can create helper function.

Spec says confirmButtonClass: danger ? 'el-button--danger' : undefined. We can pass `confirmButtonClass: danger ? 'el-button--danger' : undefined`. ConfirmAction would pass undefined. That's okay; spec says not pass confirmButtonClass. But passing undefined might count? The DoD says confirmAction 不传 confirmButtonClass (spec 2.6? exactly "confirmAction 不传 confirmButtonClass"). To be safe, we should conditionally include property only for danger. So use object spread. E.g.:

const baseOptions = {
  type: 'warning' as const,
  confirmButtonText: ...,
  cancelButtonText: ...,
  autofocus: false,
  closeOnClickModal: false,
};
if (danger) {
  return ElMessageBox.confirm(message, title, { ...baseOptions, confirmButtonClass: 'el-button--danger' });
}
return ElMessageBox.confirm(message, title, baseOptions);

But note type of options expected. `type: 'warning'` might be string? likely `ElMessageBoxOptions` has `type?: string` maybe ok. `autofocus: false` boolean. `closeOnClickModal: false`. Fine.

We need perhaps import type? No.

Need consider testing: if vi.mock('element-plus', () => ({ ElMessageBox: { confirm: vi.fn() } })) Actually maybe element-plus exports other stuff but in confirm.ts only imports ElMessageBox. That's enough. But in spec says vi.mock('element-plus', ...) replacing ElMessageBox.confirm. We should mock entire module with only ElMessageBox; but if confirm.ts imports named ElMessageBox, Vitest will resolve. Good.

Potential problem: Element Plus's ElMessageBox.confirm returns a Promise with action typed? In tests we can set mockReturnValue/resolved. `vi.fn().mockResolvedValue(undefined)`. Fine.

Need maybe use `vi.hoisted` to create mock function accessible. Example:

const confirmMock = vi.hoisted(() => vi.fn());
vi.mock('element-plus', () => ({
  ElMessageBox: {
    confirm: confirmMock,
  },
}));

Then import { confirmDanger, confirmAction } from './confirm';

But must import after vi.mock? We can use hoisted. Or define at top with `vi.mock` then import inside? In ES modules, imports are hoisted; we need use `vi.mock` before import statements? Since `vi.mock` is hoisted by Vitest, it's fine to write vi.mock at top then imports after? Standard: vi.mock is hoisted, so you can use mock before imports. But in TS perhaps need `vi.hoisted` to refer to mock variable outside. We'll do:

import { beforeEach, describe, expect, it, vi } from 'vitest';

const { confirmMock } = vi.hoisted(() => {
  return { confirmMock: vi.fn() };
});

vi.mock('element-plus', () => ({
  ElMessageBox: {
    confirm: confirmMock,
  },
}));

import { confirmAction, confirmDanger } from './confirm';

But then import after vi.mock? ES imports are static and will be hoisted above our vi.mock? Actually Vitest transforms: vi.mock is hoisted to top before imports. It should work. However TypeScript might complain about import after statements? No, imports can be anywhere top-level? Actually imports must be at top-level, they can be after other statements? In ES modules, import declarations are allowed only at top-level, but order doesn't matter, can be after statements. TS allows. Fine.

Alternatively use `const confirmMock = vi.hoisted` and then import.

But `vi.hoisted` returns value known. In TS with vitest, `vi.hoisted` generic. We can do:

const { confirmMock } = vi.hoisted(() => ({ confirmMock: vi.fn() }));

Then `vi.mock` uses confirmMock. However `vi.mock` is hoisted, so it will be executed before `vi.hoisted`? Actually vi.hoisted also hoisted. So order okay.

But perhaps we can avoid vi.hoisted by using `vi.mock` with factory and storing in variable defined as `const confirmMock = vi.fn();` before vi.mock? That won't work because vi.mock hoisted and factory executed before variable initialization? Use vi.hoisted.

Need ensure tests run. We'll write 7 tests as spec. Might include optional custom text. DoD says include 7? DoD 18 covers required; optional optional. We can include 7. Should be fine.

Test specifics:
- beforeEach confirmMock.mockReset()
- For each test set mockResolvedValue or mockRejectedValue. `confirmMock.mockResolvedValue(undefined)`.
- We need assert confirmMock called with message, title default '请确认', options object. For danger, options includes confirmButtonClass el-button--danger, autofocus false, closeOnClickModal false, type: 'warning', default texts. We can check `expect(confirmMock).toHaveBeenCalledWith('确定删除吗？', '请确认', expect.objectContaining({...}))` perhaps.

Need TypeScript strict: `confirmMock` typed as Mock from vitest? `vi.fn()` returns Mock<Procedure>. We can use. Might need `vi.fn<() => Promise<unknown>>()`? We can use `vi.fn()` and assign. To avoid type issues in assertions, perhaps `const confirmMock = vi.fn();` and call with any args? In tests, `confirmMock.mockResolvedValue(undefined)` is fine. But TypeScript may infer `Mock<(...args: any[]) => any>` from `vi.fn()`? Actually vitest types have any. That's okay. But rules say no `any` in code, but test may use `any`? The system prompt says no any/@ts-ignore. Should avoid writing any in our own code; using vi.fn() may infer any internally but not explicit any. Fine.

Need check `confirmMock` can be passed to `ElMessageBox.confirm`: In confirm.ts, it's actual element-plus import. In mock, `ElMessageBox.confirm` is `confirmMock`. In confirm.ts type checking happens against actual element-plus type, not mock. Test type checking compiles both? Vitest uses Vite/TS? The test file typecheck via vue-tsc might see import { confirmDanger } from './confirm'; confirm.ts imports actual element-plus. No issue. The mock type doesn't affect confirm.ts. In spec, test file maybe typecheck included in `pnpm typecheck`? vue-tsc includes spec files? We need make sure test file typechecks. We can annotate confirmMock as `Mock` type from vitest. Import `type { Mock } from 'vitest'` maybe.

Let's design:

import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

const { confirmMock } = vi.hoisted(() => {
  const confirmMock: Mock<(...args: unknown[]) => Promise<unknown>> = vi.fn();
  return { confirmMock };
});

But `Mock` generic expects function type. `(...args: unknown[]) => Promise<unknown>` is okay. However ElMessageBox.confirm actual signature may be different but mock only used in test. When passed in confirm.ts, actual type uses element-plus; no issue. In test, we call `confirmMock.mockResolvedValue(undefined)` which returns Promise<undefined>. Good.

But maybe `Mock` type requires `Mock<(...args: any[]) => any>`. We can use `Mock<(...args: unknown[]) => Promise<unknown>>`. Is `unknown[]` compatible? `vi.fn` can return a Mock of that function type if we specify. Actually `vi.fn<(...args: unknown[]) => Promise<unknown>>()` creates Mock. But we can't use generic because `vi.fn` as function with optional implementation. We can do `const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();` inside hoisted. That avoids type import. Let's test:

vi.hoisted(() => {
  const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();
  return { confirmMock };
});

Then confirmMock type is `Mock<(...args: unknown[]) => Promise<unknown>>`. Good. Then in vi.mock, `ElMessageBox: { confirm: confirmMock }`. That should satisfy.

But note `vi.fn<(...args: unknown[]) => Promise<unknown>>()` is valid? Vitest 3 supports generic.

For tests:
```
describe('confirmDanger', () => {
  beforeEach(() => { confirmMock.mockReset(); });
  it('确认时返回 true', async () => {
    confirmMock.mockResolvedValue(undefined);
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(true);
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(confirmMock).toHaveBeenCalledWith(
      '确定删除吗？',
      '请确认',
      expect.objectContaining({
        type: 'warning',
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
        autofocus: false,
        closeOnClickModal: false,
      }),
    );
  });
...
});
```

But we need to ensure `confirmMock.mockResolvedValue(undefined)` returns Promise, but our function returns boolean true. It invokes ElMessageBox.confirm and ignores resolved value. So fine.

Cancel test:
```
confirmMock.mockRejectedValue('cancel');
await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
```
This confirms no throw.

Close similar.

Other error:
```
confirmMock.mockRejectedValue(new Error('boom'));
await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom');
```

confirmAction confirm:
```
confirmMock.mockResolvedValue(undefined);
await expect(confirmAction('确定提交吗？')).resolves.toBe(true);
expect(confirmMock).toHaveBeenCalledWith('确定提交吗？', '请确认', expect.not.objectContaining({ confirmButtonClass: expect.anything() })?)`
But do not have confirmButtonClass property at all. We need assert no danger. We can inspect call args and assert that third argument doesn't have property confirmButtonClass. Or use `expect(confirmMock).toHaveBeenCalledWith('确定提交吗？', '请确认', expect.objectContaining({...}))` and then `const callArgs = confirmMock.mock.calls[0] as ...`? To avoid `any`, we can use `expect(confirmMock.mock.calls[0][2]).not.toHaveProperty('confirmButtonClass')`. That's clean. But need ensure calls[0] exists. After toHaveBeenCalled, it's fine. We'll do:
const options = confirmMock.mock.calls[0]?.[2];
expect(options).not.toHaveProperty('confirmButtonClass');

But `mock.calls` type might be `Parameters<...>[]`; if we typed function with unknown args, calls entries are unknown[]. Access index 2 may be unknown. `expect` handles. But TypeScript may complain about `[0]?.[2]` maybe unknown. Fine.

Alternatively assert `expect(confirmMock).toHaveBeenCalledWith('确定提交吗？', '请确认', expect.objectContaining({ autofocus: false, closeOnClickModal: false, type: 'warning' }))` and separately `expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty('confirmButtonClass')`. This compiles because `mock.calls[0]` is tuple of unknown; index 2 unknown. `not.toHaveProperty` works on any? Might need `expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty(...)` fine.

Custom text:
```
confirmMock.mockResolvedValue(undefined);
await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' });
expect(confirmMock).toHaveBeenCalledWith('msg', 'T', expect.objectContaining({
  confirmButtonText: '删',
  cancelButtonText: '留',
  confirmButtonClass: 'el-button--danger',
}));
```

Need maybe test confirmAction cancel. Optional.

Need ensure all test names not conflict with existing? They are new file.

Now main.ts: The target main.ts as spec. But we should consider if `useThemeStore(pinia).initTheme();` before mount. Good. We import createAppPinia, useThemeStore. We didn't import App? yes.

Need maybe `import 'element-plus/dist/index.css';` before tokens etc. We do.

Now element-theme.css: We need maybe include a comment. We need all variable mappings. We also need component tweaks. Could include :root with all variables. We need maybe also set `--el-color-primary-light-3` etc using color-mix. We use CSS variables.

Potential issue: Element Plus default css provides variables on `:root`. Our element-theme.css loaded after, so our :root overrides. Good.

Need maybe ensure `--el-color-primary-light-1` etc? Spec only lists 3/5/7/8/9 and dark-2; not light-1? Element Plus also uses light-2, light-4, light-6 maybe; but spec only requires listed. If we only set those, some components may use others from default, which might not match accent. But task says strict according to spec, only listed. Could optionally set light-1,2,4,6? Not in DoD. But spec says "包含大纲第 2 条列出的全部变量映射" not necessarily exclusive. We could add more light variants to be consistent? However spec says "**--el-component-size 保持默认，不写。**" and doesn't mention extra. Adding extra not forbidden but might be considered out-of-scope? To be safe, strictly only listed plus maybe light-2/4/6? The DoD only checks existence of listed. I'd avoid extra to be strict. But note Element Plus may use light-2/4/6 for hover/active. Without mapping they stay default blue, slightly off. But spec explicitly says only those. We follow.

Need maybe include `:root` at top. For dark theme, CSS variables in `:root` still apply if tokens adjust. `color-mix` with #fff fixed as spec says.

Component tweaks: use selectors:

```
.el-table th.el-table__cell {
  background-color: var(--surface-warm);
  color: var(--muted);
  font-size: 12px;
}
.el-dialog {
  border-radius: 12px;
}
.el-button {
  font-weight: 500;
}
.el-tag {
  background-color: var(--surface-warm);
  border-color: var(--border-soft);
  color: var(--fg-2);
}
```

Need maybe set `.el-table` other? No.

Now confirm.ts:

Need import { ElMessageBox } from 'element-plus';

Define type ConfirmOptions maybe local interface to avoid repetition. Could export? Spec only exports functions. We can define internal.

Implementation:

```
import { ElMessageBox } from 'element-plus';

interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
}

async function confirm(message: string, options: ConfirmOptions | undefined, danger: boolean): Promise<boolean> {
  const title = options?.title ?? '请确认';
  const confirmButtonText = options?.confirmText ?? '确认';
  const cancelButtonText = options?.cancelText ?? '取消';
  const baseOptions = {
    type: 'warning' as const,
    confirmButtonText,
    cancelButtonText,
    autofocus: false,
    closeOnClickModal: false,
  };
  try {
    if (danger) {
      await ElMessageBox.confirm(message, title, {
        ...baseOptions,
        confirmButtonClass: 'el-button--danger',
      });
    } else {
      await ElMessageBox.confirm(message, title, baseOptions);
    }
    return true;
  } catch (error: unknown) {
    if (error === 'cancel' || error === 'close') {
      return false;
    }
    throw error;
  }
}

export async function confirmDanger(message: string, options?: ConfirmOptions): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(message: string, options?: ConfirmOptions): Promise<boolean> {
  return confirm(message, options, false);
}
```

But spec says signature with optional object type. Internally using `ConfirmOptions` not exported. Fine.

Potential type error: `baseOptions` object with `type: 'warning' as const`. ElMessageBox.confirm options type might expect `type?: 'success' | 'warning' | 'info' | 'error' | ''` or string. `'warning' as const` should match. Good.

`ElMessageBox.confirm(message, title, baseOptions)` may be valid. Need check Element Plus types: `confirm(message: string, title?: string, options?: ElMessageBoxOptions | string): Promise<MessageBoxData>`. So title string ok. Third options object ok. `MessageBoxData` might be `MessageAction` etc. But fine.

Could also use `await ElMessageBox.confirm(message, title, { ...baseOptions, confirmButtonClass: danger ? 'el-button--danger' : undefined });` but conditional property better.

Will TS infer baseOptions type as `{ type: 'warning'; confirmButtonText: string; cancelButtonText: string; autofocus: boolean; closeOnClickModal: boolean; }`. `ElMessageBoxOptions` maybe has `autofocus?: boolean`, `closeOnClickModal?: boolean`, `confirmButtonClass?: string`, etc plus `type?: string`. The base options should satisfy.

Now confirm.spec.ts. Need maybe use `describe` for confirmAction? Spec says describe('confirmDanger'), describe('confirmAction'). We need all tests. Let's write.

Could include an optional test for confirmAction cancel.

Possible issue: `vi.mock('element-plus', () => {...})` with only ElMessageBox. But confirm.ts only imports ElMessageBox. Fine.

Need use `beforeEach(() => confirmMock.mockReset())` in each describe or top-level? We'll do top-level before all tests. Since mock shared. `describe` may not isolate? We'll call `beforeEach` inside each describe or global. We'll do global `beforeEach(() => { confirmMock.mockReset(); });`.

Potential issue: `mockResolvedValue` with `undefined` but our confirmMock typed `vi.fn<(...args: unknown[]) => Promise<unknown>>()`; `mockResolvedValue(undefined)` okay. `mockRejectedValue('cancel')` okay? `mockRejectedValue` expects any. Fine.

Potential issue: `expect(confirmMock).toHaveBeenCalledWith('确定删除吗？', '请确认', expect.objectContaining({...}))`: `expect.objectContaining` expects object type; our third arg is object. Fine.

Need maybe check `confirmMock.mock.calls[0]?.[2]` type. Since confirmMock typed `(...args: unknown[]) => Promise<unknown>`, `mock.calls` is `Parameters<...>[]` = `[message: unknown, title: unknown, options: unknown][]`? Actually vitest `Mock<F>` `.mock.calls` type is `Parameters<F>[]`. Here F = `(...args: unknown[]) => Promise<unknown>` so `Parameters<F>` = `unknown[]`? Then `calls[0]` is `unknown[]`. So indexing [2] okay. Good.

But `expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty(...)` compiles because expect accepts unknown.

Now main.ts: Do we need include `import 'element-plus/dist/index.css';` before tokens? Yes.

Potential issue: element-plus import css path might be `'element-plus/dist/index.css'` which exists. Good.

Now verify lint: CSS no issue. TS formatting maybe trailing commas. We'll match project style.

Need output JSON meta first. Then each file block. We must not output anything other than JSON and FILE blocks. Should include status DONE, files list, concerns maybe none, self_review.

Potential concerns:
- Spec says confirmAction 不传 confirmButtonClass, but our implementation passes baseOptions without property; ok.
- element-theme.css uses color-mix with fixed #fff as spec; noted.

Need ensure no hardcoded secret etc.

We should not modify package.json. Fine.

Let's draft final.

But before final, consider potential typecheck issue in confirm.spec.ts with `vi.hoisted` and `vi.mock`: The `vi.mock` factory is hoisted. Returning object with `ElMessageBox: { confirm: confirmMock }`. But `confirmMock` is declared in `vi.hoisted` which is also hoisted. In Vitest, `vi.hoisted` returns before `vi.mock` factory? It's designed for this. Should be fine.

But there is a caveat: `vi.hoisted` is only available in test files and maybe `vi.hoisted` must be top-level. We have it top-level.

Let's write test file:

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { confirmMock } = vi.hoisted(() => {
  const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();
  return { confirmMock };
});

vi.mock('element-plus', () => ({
  ElMessageBox: {
    confirm: confirmMock,
  },
}));

import { confirmAction, confirmDanger } from './confirm';

describe('confirmDanger', () => {
  beforeEach(() => {
    confirmMock.mockReset();
  });

  it('确认时返回 true', async () => {
    confirmMock.mockResolvedValue(undefined);
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(true);
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(confirmMock).toHaveBeenCalledWith(
      '确定删除吗？',
      '请确认',
      expect.objectContaining({
        type: 'warning',
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
        autofocus: false,
        closeOnClickModal: false,
      }),
    );
  });

  it('取消时返回 false', async () => {
    confirmMock.mockRejectedValue('cancel');
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
  });

  it('关闭时返回 false', async () => {
    confirmMock.mockRejectedValue('close');
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
  });

  it('其他异常继续抛出', async () => {
    confirmMock.mockRejectedValue(new Error('boom'));
    await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom');
  });

  it('自定义文案透传', async () => {
    confirmMock.mockResolvedValue(undefined);
    await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' });
    expect(confirmMock).toHaveBeenCalledWith(
      'msg',
      'T',
      expect.objectContaining({
        confirmButtonText: '删',
        cancelButtonText: '留',
        confirmButtonClass: 'el-button--danger',
      }),
    );
  });
});

describe('confirmAction', () => {
  beforeEach(() => {
    confirmMock.mockReset();
  });

  it('确认时返回 true 且不带 danger class', async () => {
    confirmMock.mockResolvedValue(undefined);
    await expect(confirmAction('确定提交吗？')).resolves.toBe(true);
    expect(confirmMock).toHaveBeenCalledWith(
      '确定提交吗？',
      '请确认',
      expect.objectContaining({
        type: 'warning',
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        autofocus: false,
        closeOnClickModal: false,
      }),
    );
    expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty('confirmButtonClass');
  });

  it('取消时返回 false', async () => {
    confirmMock.mockRejectedValue('cancel');
    await expect(confirmAction('确定提交吗？')).resolves.toBe(false);
  });
});
```

Check `confirmMock.mock.calls[0]?.[2]` with optional chaining in statement. `expect(undefined).not.toHaveProperty` would fail if no call, but we already assert `toHaveBeenCalledWith` but it could pass if called with different args? `toHaveBeenCalledWith` asserts at least one call with matching args, so calls[0] should exist (maybe not index 2? yes third arg exists). Fine.

But `confirmMock.mock.calls[0]?.[2]` typed unknown, but `expect(...)` accepts unknown maybe. Should work.

Need maybe in `confirmAction` test also assert no property; but `confirmMock.mock.calls[0]?.[2]` could be undefined if function called with fewer args, but we just asserted `toHaveBeenCalledWith` matching 3 args, so fine.

Now element-theme.css maybe should include `:root` and all vars. Let's write exactly.

Potential issue: `--el-border-radius-base: 8px;` etc CSS variables don't need semicolon? yes.

We might need to set `--el-font-family: var(--font-body);` but Element Plus uses `--el-font-family` maybe. Good.

Now final output.

Check output format: JSON first, then each file block. Ensure file paths correct relative to repo root: apps/web/src/main.ts etc.

Let's produce.

</details>

{"status":"DONE","files":["apps/web/src/main.ts","apps/web/src/styles/element-theme.css","apps/web/src/utils/confirm.ts","apps/web/src/utils/confirm.spec.ts"],"needs":[],"concerns":["element-theme.css 中 light-3/5/7/8/9 使用固定 #fff 与暗色主题混色，按 EP-00 规格执行，未自行调整为暗色友好方案。"],"self_review":"D1：main.ts 已引入 ElementPlus、zh-cn locale、element-plus/dist/index.css，并使用 app.use(ElementPlus, { locale: zhCn })，样式顺序为 element-plus css → tokens → themes → base → element-theme。D2：element-theme.css 包含规格列出的全部变量映射及组件微调。D3：confirmDanger/confirmAction 签名与规格一致，取消/关闭返回 false，异常继续抛出，danger 使用 el-button--danger，action 不含该属性。D4：confirm.spec.ts 覆盖确认/取消/关闭/异常/自定义文案与 danger class 分支；未使用 any/@ts-ignore/skip/only/todo；未修改范围外文件。"}

<<<FILE path="apps/web/src/main.ts">>>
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
<<<END>>>

<<<FILE path="apps/web/src/styles/element-theme.css">>>
/* element-theme.css —— Element Plus 变量映射到设计令牌，并随 data-theme 自动切换 */

:root {
  --el-color-primary: var(--accent);
  --el-color-primary-light-3: color-mix(in srgb, var(--accent) 70%, #fff);
  --el-color-primary-light-5: color-mix(in srgb, var(--accent) 50%, #fff);
  --el-color-primary-light-7: color-mix(in srgb, var(--accent) 30%, #fff);
  --el-color-primary-light-8: color-mix(in srgb, var(--accent) 20%, #fff);
  --el-color-primary-light-9: color-mix(in srgb, var(--accent) 10%, #fff);
  --el-color-primary-dark-2: var(--accent-hover);
  --el-color-success: var(--success);
  --el-color-warning: var(--warn);
  --el-color-danger: var(--danger);
  --el-border-color: var(--border);
  --el-border-color-light: var(--border-soft);
  --el-border-color-lighter: var(--border-soft);
  --el-text-color-primary: var(--fg);
  --el-text-color-regular: var(--fg-2);
  --el-text-color-secondary: var(--muted);
  --el-bg-color: var(--surface);
  --el-bg-color-page: var(--bg);
  --el-fill-color-light: var(--surface-warm);
  --el-fill-color-lighter: var(--surface-warm);
  --el-border-radius-base: 8px;
  --el-border-radius-small: 6px;
  --el-font-family: var(--font-body);
}

.el-table th.el-table__cell {
  background-color: var(--surface-warm);
  color: var(--muted);
  font-size: 12px;
}

.el-dialog {
  border-radius: 12px;
}

.el-button {
  font-weight: 500;
}

.el-tag {
  background-color: var(--surface-warm);
  border-color: var(--border-soft);
  color: var(--fg-2);
}
<<<END>>>

<<<FILE path="apps/web/src/utils/confirm.ts">>>
import { ElMessageBox } from 'element-plus';

interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
}

async function confirm(
  message: string,
  options: ConfirmOptions | undefined,
  danger: boolean,
): Promise<boolean> {
  const title = options?.title ?? '请确认';
  const confirmButtonText = options?.confirmText ?? '确认';
  const cancelButtonText = options?.cancelText ?? '取消';
  const baseOptions = {
    type: 'warning' as const,
    confirmButtonText,
    cancelButtonText,
    autofocus: false,
    closeOnClickModal: false,
  };

  try {
    if (danger) {
      await ElMessageBox.confirm(message, title, {
        ...baseOptions,
        confirmButtonClass: 'el-button--danger',
      });
    } else {
      await ElMessageBox.confirm(message, title, baseOptions);
    }
    return true;
  } catch (error: unknown) {
    if (error === 'cancel' || error === 'close') {
      return false;
    }
    throw error;
  }
}

export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, false);
}
<<<END>>>

<<<FILE path="apps/web/src/utils/confirm.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { confirmMock } = vi.hoisted(() => {
  const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();
  return { confirmMock };
});

vi.mock('element-plus', () => ({
  ElMessageBox: {
    confirm: confirmMock,
  },
}));

import { confirmAction, confirmDanger } from './confirm';

describe('confirmDanger', () => {
  beforeEach(() => {
    confirmMock.mockReset();
  });

  it('确认时返回 true', async () => {
    confirmMock.mockResolvedValue(undefined);
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(true);
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(confirmMock).toHaveBeenCalledWith(
      '确定删除吗？',
      '请确认',
      expect.objectContaining({
        type: 'warning',
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
        autofocus: false,
        closeOnClickModal: false,
      }),
    );
  });

  it('取消时返回 false', async () => {
    confirmMock.mockRejectedValue('cancel');
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
  });

  it('关闭时返回 false', async () => {
    confirmMock.mockRejectedValue('close');
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
  });

  it('其他异常继续抛出', async () => {
    confirmMock.mockRejectedValue(new Error('boom'));
    await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom');
  });

  it('自定义文案透传', async () => {
    confirmMock.mockResolvedValue(undefined);
    await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' });
    expect(confirmMock).toHaveBeenCalledWith(
      'msg',
      'T',
      expect.objectContaining({
        confirmButtonText: '删',
        cancelButtonText: '留',
        confirmButtonClass: 'el-button--danger',
      }),
    );
  });
});

describe('confirmAction', () => {
  beforeEach(() => {
    confirmMock.mockReset();
  });

  it('确认时返回 true 且不带 danger class', async () => {
    confirmMock.mockResolvedValue(undefined);
    await expect(confirmAction('确定提交吗？')).resolves.toBe(true);
    expect(confirmMock).toHaveBeenCalledWith(
      '确定提交吗？',
      '请确认',
      expect.objectContaining({
        type: 'warning',
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        autofocus: false,
        closeOnClickModal: false,
      }),
    );
    expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty('confirmButtonClass');
  });

  it('取消时返回 false', async () => {
    confirmMock.mockRejectedValue('cancel');
    await expect(confirmAction('确定提交吗？')).resolves.toBe(false);
  });
});
<<<END>>>