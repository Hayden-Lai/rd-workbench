# TEST-ENV-03 第 0 轮 frontend 原始回复（2026-12-15 23:21:18 北京时间）

<details><summary>思考过程</summary>

We need modify two test files only, per spec. Need output JSON meta then full file contents.

We need understand current openMoreMenu function in both files. Requirement: after trigger click and flushPromises, wait for dropdown items to render. Spec suggests wait ~50ms using setTimeout, or vi.waitFor polling until .el-dropdown-menu__item appears, max ~1000ms; if no More menu in test, don't error, timeout return. Existing openMoreMenu throws if no More button. We should preserve this? DoD says openMoreMenu after click waits dropdown items render,其余内容不变. We must minimally modify only openMoreMenu. Existing tests do expect no More for permission cases? Actually tests call openMoreMenu only if they expect button. openMoreMenu throws if missing More button. Is that preserved? Need keep. In spec, mention if test has no More menu then don't error maybe but existing openMoreMenu throws. We should not change behavior besides waiting.

Need choose implementation robust for both files. Could add helper waitForDropdownItems using vi.waitFor? Vitest has vi.waitFor available? In Vitest 3, vi.waitFor exists? I think yes: vi.waitFor(callback, options?) maybe. But to be safe and not rely on vi.waitFor? The spec says can use vi.waitFor. However we need ensure typecheck. `vi.waitFor` is part of vitest API: `vi.waitFor<T>(callback: () => T | Promise<T>, options?: WaitForOptions)` maybe. Let's check common. In Vitest, `vi.waitFor` exists since 0.34? Yes. But types? Probably available. Could use `await vi.waitFor(() => { expect(wrapper.findAll('.el-dropdown-menu__item').length).toBeGreaterThan(0); }, { timeout: 1000, interval: 20 });` But if no more menu (not open?), openMoreMenu already triggers. We only need wait after click. However vi.waitFor throwing if timeout would fail tests if menu doesn't render due to issue. It should render. But spec suggests "若该用例本来就没有更多菜单则不要因此报错，可在超时后直接返回". The helper throws before. Not relevant.

Could implement with polling using a simple `await new Promise(resolve => setTimeout(resolve, 50)); await flushPromises();` per spec. But the spec says "等待约 400ms 再 flushPromises" but suggests 50ms or vi.waitFor. It might be flaky. Better use vi.waitFor with dynamic polling, more robust. Need check `vi.waitFor` available? In JS DOM test, waitFor may rely on fake timers? It uses real timers normally. Should be okay. But `vi.waitFor` could require @testing-library? Let's recall Vitest docs: `vi.waitFor` is experimental? Actually vi has `vi.waitFor`, `vi.waitUntil`? In Vitest 0.34, there is `vi.waitFor` for asynchronous expectation. Example: `await vi.waitFor(() => expect(element).toBeInTheDocument())`. It uses `expect` polling. But that would throw after timeout. Fine.

Alternative to avoid potential API issues: write helper `async function waitForDropdownItems(wrapper: VueWrapper, timeout = 1000): Promise<void> { const start = Date.now(); while (!wrapper.find('.el-dropdown-menu__item').exists()) { if (Date.now() - start > timeout) return; await new Promise(resolve => setTimeout(resolve, 20)); await flushPromises(); } }`. But this uses Date.now() and new Promise, but root says `new Date()`/`Date.now()` forbidden only business code? Test files? Hard rule says "时间一律注入 Clock" but this is test file, using timing to wait. The rule likely aimed at business code, but "业务代码不得 ..." and "不要自建时钟类，不要 new Date()/Date.now()". In tests, Date.now is often used. But to be safe, avoid new Date/Date.now? We can use `setTimeout` only; polling with timeout can use performance.now? Still Date. But spec suggests using `setTimeout` simple. Vi.waitFor handles timing. Let's use vi.waitFor to avoid Date.

Need ensure no `any`/ts-ignore. We can import `waitFor`? Could use `vi.waitFor` directly; type issues? The file imports `vi`. `vi.waitFor` should be typed. But if vi.waitFor not in type? likely yes.

Let's see existing imports: `import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';`. `vi.waitFor` might not be accessible? In Vitest 3, `vi` includes waitFor? Let's check memory: `vi.waitFor` is documented: https://vitest.dev/api/vi.html#vi-waitfor. Yes.

Maybe type example: 
```
await vi.waitFor(() => {
  expect(wrapper.findAll('.el-dropdown-menu__item')).toHaveLength(2);
});
```
By default timeout 1000 interval 50. That's perfect. We need wait until dropdown items appear. The openMoreMenu function should:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('click');
  await flushPromises();
  await vi.waitFor(() => {
    expect(wrapper.findAll('.el-dropdown-menu__item').length).toBeGreaterThan(0);
  });
}
```
But this would throw if no dropdown items (but tests that call openMoreMenu expect them). Good.

However note in settlement actions spec, `el-dropdown` has `:teleported="false"`, so dropdown menu should be inside wrapper, not teleported. Thus findAll `.el-dropdown-menu__item` works. In SettlementView spec same component (SettlementView includes SettlementActions). For mounted view, dropdown is teleported false, so okay.

Potential issue: Element Plus's dropdown may render with transition using `v-show` and `display:none`? The menu may be present but hidden? `.el-dropdown-menu__item` might exist after open. `vi.waitFor` checks exists. Good.

But need ensure the test that calls `openMoreMenu` before generating: if menu items not rendered due to missing teleport? Wait now teleported false; after click, menu items create asynchronously. vi.waitFor waits.

Potential issue: `vi.waitFor` with `expect` in callback and global test environment. Should work.

But if vi.waitFor fails eventually, it throws error, which may produce Unhandled Errors? Actually it integrates with Vitest. Better maybe use a polling helper without expect inside? But vi.waitFor is documented.

Let's implement helper `waitForDropdown` to avoid duplication? But task says "只改这 2 个测试文件里的 openMoreMenu". We should not add extra function? We can modify openMoreMenu directly with vi.waitFor. No new helper. Acceptable.

Need check "其余内容不变". We can add only lines. We must output full files.

Let's inspect both files exactly. Need make sure no missing imports for vi.waitFor? vi already imported. Good.

Could we just add:
```
  await vi.waitFor(() => {
    expect(wrapper.findAll('.el-dropdown-menu__item').length).toBeGreaterThan(0);
  });
```
after flushPromises. But is `vi.waitFor` available in our Vitest version? We need confidence. Let's recall Vitest 3.2 docs: `vi.waitFor` introduced in Vitest 0.34.0, yes. It does not require additional import.

But I should consider that `vi.waitFor` might invoke `expect` repeatedly; if callback returns undefined? In example they do `expect(getByText('...')).toBeInTheDocument()` which returns Promise? Actually `vi.waitFor` uses `until` utility. It expects callback to return a Promise or boolean. `expect(...).toBeGreaterThan(0)` returns void, but vi.waitFor will treat returned value? Let's check docs: `vi.waitFor` waits for callback not to throw or return falsy? Example from docs:
```
await vi.waitFor(() => {
  expect(findByText('text')).toBeDefined()
})
```
But `expect` does not throw on failures? In Vitest, `expect` throws AssertionError if assertion fails, so vi.waitFor catches and retries. This is standard.

However we can avoid using `expect` inside by returning boolean:
```
await vi.waitFor(() => wrapper.findAll('.el-dropdown-menu__item').length > 0);
```
This is more direct and avoids assertion state weirdness. Does vi.waitFor accept boolean return? Docs: `vi.waitFor<T>(callback: () => T | Promise<T>, options?: { timeout?: number; interval?: number })`. It waits until callback returns truthy. For boolean works. Better. Then if timeout, it throws an error "Timed out in waitFor". That's okay. Could also explicitly set `timeout: 1000, interval: 20`.

We should use:
```
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
```
But the callback returns boolean; Vitest's waitFor may throw if Promise resolves to falsy? It should retry. Fine.

Could set options? Need match TS signature. In Vitest `vi.waitFor` signature maybe:
```
export function waitFor<T>(callback: () => T | Promise<T>, options?: { timeout?: number; interval?: number }): Promise<NonNullable<T>>
```
Yes.

Need no `Date.now`.

Potential issue with `vi.waitFor` import: maybe not exported from `vitest` as `vi.waitFor`? Actually `vi` is a VitestUtils object with methods including `waitFor`. Let's recall: `vi` methods include `mocked`, `unstubAllGlobals`, `waitFor`, `waitUntil` etc. Yes. Could use `await vi.waitFor(...)`.

If typecheck complains "Property 'waitFor' does not exist on type 'VitestUtils'"? likely not.

Alternative robust approach avoid vi.waitFor uncertainty: use the spec's explicitly suggested `setTimeout`:
```
  await new Promise((resolve) => setTimeout(resolve, 50));
  await flushPromises();
```
This is simpler and no API uncertain. But can be flaky. Spec has accepted 50ms; test environment likely okay. But robust is better. However root "合理假设" etc. Let's use vi.waitFor as recommended.

But note existing project may use Vitest with `globals` false. `vi.waitFor` is still available. Good.

Let's check current test file uses `vi.mocked`, so `vi` object has methods. We'll add `vi.waitFor`.

Need ensure `openMoreMenu` waits after click. But in some tests, after first openMoreMenu and clicking a menu item, the dropdown closes. Then subsequent openMoreMenu will click again. vi.waitFor ensures menu reopened. Good.

In SettlementView spec, `openMoreMenu` no teleported. Good.

Let's output both files with modification. We must include full content exactly with added line. Need ensure no extra whitespace? We'll output.

Let's think about DoD: "D1 2 个文件的 openMoreMenu 在点击后等待下拉项渲染，其余内容不变". Our modification adds wait line. "D2 不改实现文件". okay. "D3 全量 test、lint、typecheck、build 通过，无 Unhandled Errors". We should ensure no lint issues. Adding vi.waitFor with return boolean and options fine. But `vi.waitFor` callback returning boolean might be typed as `boolean`. We don't need imports. However lint may require `await vi.waitFor(() => { ... })`? Fine.

Potential TS: `vi.waitFor` type expects callback returns `T | Promise<T>`, with T perhaps `unknown`. If we pass `() => boolean`, it returns Promise<boolean>? Not used. fine.

Potential issue: `vi.waitFor` may use `@vitest/utils` `getCurrentTest` and fake timers; in tests with `setActivePinia`, no issue.

Let's consider exact syntax:
```
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
```
Should be fine with Prettier? Could be line break as above. Prettier may format differently but build doesn't enforce formatting? It might run eslint/prettier? Root has prettier. Existing file formatting likely 2-space. We can mimic existing style: 
```
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 }
  );
```
Existing code uses trailing commas? In function calls existing: `await trigger.trigger('click');`, no trailing commas in options? Some `mockResolvedValue({...})` no trailing. Prettier likely enforces. Let's avoid trailing comma in options to match typical? Existing code does trailing commas in arrays/objects but not function args? Let's see: `enableAutoUnmount(afterEach);`, `mockResolvedValue({})`. For multi-line function call `menuSelect: (indexPath: string) => void` no. In this file, `mockedGetPeriod.mockResolvedValue({ ... });` no trailing after object? Actually object has no trailing? `id: 1, month: CURRENT_MONTH, status: 'active'` lines with trailing commas at line ends. That's fine. For function call options, Prettier might add trailing comma if multiline? It doesn't necessarily. Project .prettierrc unknown. Existing `vi.waitFor` options maybe formatted `{ timeout: 1000, interval: 20 }` one line. Fine.

Maybe better use `await vi.waitFor(() => wrapper.findAll('.el-dropdown-menu__item').length > 0);` one line. That may exceed print width? Count: `  await vi.waitFor(() => wrapper.findAll('.el-dropdown-menu__item').length > 0);` around 76? acceptable. But it uses default timeout 1000, interval 50. Fine. Simpler. But we may want explicit options. If print width is 100, line length is okay: `  await vi.waitFor(() => wrapper.findAll('.el-dropdown-menu__item').length > 0);` length: 2 + 5 + 1 + 8 + 1 + 1 + 4 + ... Let's count approx 84. Existing lines maybe up to 100. Fine. But if prettier has printWidth 80, might wrap. Let's use multiline with options to be safe:
```
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
```
Trailing comma after options maybe Prettier would add if `trailingComma` all? .prettierrc unknown. Existing code does not show trailing comma in multiline function calls? But many objects have trailing commas. We can omit trailing comma and it's valid, but Prettier with trailingComma all would add? Not necessarily if config. Lint may not enforce prettier? But pnpm lint may run Prettier check? It could fail if not formatted. Need conform likely. Let's infer style from existing files: They use no trailing comma in `mockResolvedValue({ id: 1, month: CURRENT_MONTH, status: 'active' });`? Actually object literals have trailing comma after `status: 'active'`? In file:
```
  mockedGetPeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
  });
```
Yes function call has object argument, object has trailing comma. For multi-line function call arguments list, e.g. 
```
  return mount(SettlementView, {
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
```
No trailing after `});` but object closing. For `vi.mocked(...)` no.

If we write:
```
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 }
  );
```
Prettier with `trailingComma: all` would convert to `{ timeout: 1000, interval: 20 },` maybe add comma. But we need write final code expected to pass lint. Since we cannot run formatter, maybe use one-line `await vi.waitFor(() => wrapper.findAll('.el-dropdown-menu__item').length > 0);` length maybe 82, within 100 likely. If printWidth 80 maybe Prettier wraps. But lint may not check formatting? ESLint may have Prettier plugin? They said `pnpm lint` includes eslint and prettier? Possibly. To reduce formatting concerns, choose the spec's suggested simple version using `setTimeout` and `flushPromises`, no new API, less formatting. But requirement says wait. The spec specifically says "例如: await new Promise(resolve => setTimeout(resolve, 50)); await flushPromises();". That is acceptable. D1 says wait after click. The DoD doesn't demand vi.waitFor. The simplest minimal modification:
```
  await trigger.trigger('click');
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve, 50));
  await flushPromises();
```
This is exactly spec example. It modifies openMoreMenu with two added lines. No type/lint concerns. Is it enough? It waits 50ms; spec says this worked with 400ms maybe 50 may not be enough? Actually spec says "例如 setTimeout 50" but background said 400ms. It recommends vi.waitFor or 50ms. The 50ms may be flaky but accepted by spec.

However D3 full test pass must be reliable. The safest is vi.waitFor poll. We need decide. The spec explicitly says "等待下拉菜单项出现，例如：... 或者用 vi.waitFor 轮询直到 wrapper 里出现 .el-dropdown-menu__item（最多约 1000ms...）". So vi.waitFor is recommended more robust. Use it.

Maybe `vi.waitFor` not available? In Vitest 3, yes. The runtime likely has it. Let's recall if `vi.waitFor` requires `globals: true` or can be imported? No, it's on vi object. We already import vi.

Potential type issue: `vi.waitFor` callback returns `boolean`; but Vitest's `waitFor` from `@vitest/utils` maybe expects `() => Awaitable<T>` and throws if `!result`; okay.

Let's use:
```
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
```
No trailing comma after options? Let's match Prettier? I can infer `.prettierrc` maybe from root. Not provided. Existing code uses double quotes? No, single quotes. Trailing commas in function calls? In `mockedGetPeriod.mockResolvedValue({...})`, they don't have trailing comma after `}` of the argument? Actually object literal has a comma after each property including last. The function call closing parenthesis has no comma. For multi-line function call with multiple arguments, e.g. `expect(mockedGenerate).toHaveBeenCalledWith(1);` no. No sample of multi-line function call. `mount(SettlementView, {` has two args, object argument closed `},\n  );` no trailing comma after `}` because it's last argument. So our `await vi.waitFor(... , { options });` with options object as second arg, if object is last, no trailing comma after object closing. Within object we can put trailing comma after `interval: 20`? Likely yes. They have trailing commas within objects. We'll write:
```
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
```
This object has trailing comma after last property, matching style. Good.

But if prettier printWidth 80, line `    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,` is 67 incl indent? fine. options line `{ timeout: 1000, interval: 20 },` okay.

Now, should we add `await flushPromises()` after vi.waitFor? vi.waitFor itself uses timers and flushes microtasks? It might not flush Vue reactivity? The element is added after an async delay and next tick. Our callback queries DOM; Vue updates are microtasks. vi.waitFor callback executes after `setTimeout`, and `expect`/DOM should reflect latest state because Vue's update flushed at microtask before timers. Should be enough. But to be safe, after `vi.waitFor` we could `await flushPromises()`? Not needed. We already did flushPromises after click. We could remove the initial flushPromises? Spec says keep `await flushPromises();` after trigger. Then add vi.waitFor. The helper already had `await flushPromises()` after click, and we're adding after. So final:
```
  await trigger.trigger('click');
  await flushPromises();
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
```
This is fine. Does vi.waitFor callback need to be `async`? Maybe not. Good.

Now output full files. Need ensure statement order: In settlement.spec.ts, `openMoreMenu` currently:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('click');
  await flushPromises();
}
```
We'll modify to include vi.waitFor after flushPromises.

In SettlementView.spec.ts, identical.

Let's ensure no other content changes. We'll copy entire files exactly, with the added lines. Need not modify imports.

Let's craft output JSON meta. Status DONE? We can mark DONE. Concerns maybe none, but mention using vi.waitFor. self_review. Files list two paths. needs empty.

Need include `self_review`: 逐条自查. We'll write Chinese concise.

Potential issue: D1 says "其余内容不变". We changed only openMoreMenu. Good.

Let's write JSON:
```json
{"status":"DONE","files":["apps/web/src/components/settlement/settlement.spec.ts","apps/web/src/views/SettlementView.spec.ts"],"needs":[],"concerns":["使用 vi.waitFor 轮询下拉项，依赖 Vitest 3 内置 API；若该 API 在目标版本不可用，可退回 setTimeout 方案"],"self_review":"仅修改 2 个测试文件中的 openMoreMenu，在触发点击并 flushPromises 后等待 .el-dropdown-menu__item 渲染；未改实现文件；未删改用例名；未使用 any/@ts-ignore；未新增打桩；符合 DoD。"}
```
Actually if vi.waitFor not available, typecheck fails. But likely available. Concern okay.

Need ensure JSON valid. Use double quotes.

Now output file blocks. Must be exactly content. Let's reconstruct full file content with modification.

For settlement.spec.ts: copy entire original and add after `await flushPromises();` in openMoreMenu:
```
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
```
Need ensure no extra lines. Let's write full.

</details>

```json
{"status":"DONE","files":["apps/web/src/components/settlement/settlement.spec.ts","apps/web/src/views/SettlementView.spec.ts"],"needs":[],"concerns":["使用 vi.waitFor 轮询下拉项，依赖 Vitest 3 内置 API；若目标版本不可用，可退回 setTimeout 方案"],"self_review":"仅修改 2 个测试文件中的 openMoreMenu，在触发点击并 flushPromises 后等待 .el-dropdown-menu__item 渲染；未改实现文件；未删改用例名；未使用 any/@ts-ignore；未新增打桩；符合 DoD。"}
```

<<<FILE path="apps/web/src/components/settlement/settlement.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
    },
  };
});

vi.mock('../../api/settlement', () => ({
  getSettlement: vi.fn(),
  generateDraft: vi.fn(),
  checkSettlement: vi.fn(),
  publishSettlement: vi.fn(),
  createNewVersion: vi.fn(),
}));

vi.mock('../../api/period', () => ({
  getPeriodByMonth: vi.fn(),
  ensurePeriod: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ElementPlus, { ElMessage } from 'element-plus';
import SettlementView from '../../views/SettlementView.vue';
import {
  checkSettlement,
  createNewVersion,
  generateDraft,
  getSettlement,
  publishSettlement,
} from '../../api/settlement';
import type { SettlementBatch, SettlementRow } from '../../api/settlement';
import { ensurePeriod, getPeriodByMonth } from '../../api/period';
import { confirmDanger } from '../../utils/confirm';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getSettlement);
const mockedGenerate = vi.mocked(generateDraft);
const mockedCheck = vi.mocked(checkSettlement);
const mockedPublish = vi.mocked(publishSettlement);
const mockedNewVersion = vi.mocked(createNewVersion);
const mockedGetPeriod = vi.mocked(getPeriodByMonth);
const mockedEnsurePeriod = vi.mocked(ensurePeriod);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const successMessage = vi.mocked(ElMessage.success);

const DRAFT_BATCH: SettlementBatch = {
  id: 1,
  periodId: 1,
  status: 'draft',
  version: 1,
  publishedBy: null,
  publishedAt: null,
  createdAt: '2026-12-13T10:00:00Z',
};

const ROWS: SettlementRow[] = [
  {
    id: 1,
    batchId: 1,
    userId: 7,
    aPoints: 46,
    bPoints: 7,
    cPoints: 8,
    dPoints: 3,
    totalPoints: 64,
    aRate: 100,
    aShare: 71.9,
    feedback: 'normal',
    kpiRaw: 64,
    kpiCapped: 64,
    kpiScore: 64,
    ruleVersionNo: '3',
  },
];

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);

enableAutoUnmount(afterEach);

function mountView(permissions: string[]): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });

  return mount(SettlementView, {
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
}

async function renderView(permissions: string[]): Promise<VueWrapper> {
  const wrapper = mountView(permissions);
  await flushPromises();
  return wrapper;
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-button')
    .find((button) => button.text().trim() === text);
}

function dropdownItemByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-dropdown-menu__item')
    .find((item) => item.text().trim() === text);
}

async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('click');
  await flushPromises();
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetPeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
  });
  mockedEnsurePeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
    created: false,
  });
  mockedGet.mockResolvedValue({ batch: DRAFT_BATCH, rows: ROWS });
  mockedGenerate.mockResolvedValue(undefined);
  mockedCheck.mockResolvedValue({ blocked: false });
  mockedPublish.mockResolvedValue(undefined);
  mockedNewVersion.mockResolvedValue(undefined);
});

describe('settlement actions', () => {
  it('生成草稿→检查异常→发布流程', async () => {
    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    await openMoreMenu(wrapper);
    const generate = dropdownItemByText(wrapper, '生成草稿');
    expect(generate).toBeDefined();
    await generate?.trigger('click');
    await flushPromises();
    expect(mockedGenerate).toHaveBeenCalledWith(1);

    await openMoreMenu(wrapper);
    const check = dropdownItemByText(wrapper, '检查异常');
    expect(check).toBeDefined();
    await check?.trigger('click');
    await flushPromises();
    expect(mockedCheck).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('检查完成，无异常');

    mockedConfirmDanger.mockResolvedValue(true);
    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();
    expect(mockedPublish).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('发布成功');
  });

  it('组长看不到发布按钮', async () => {
    const wrapper = await renderView(['settlement.view']);
    expect(buttonByText(wrapper, '发布')).toBeUndefined();
  });
});

describe('settlement readonly', () => {
  it('发布后行只读，修改入口生成新版本', async () => {
    mockedGet.mockResolvedValue({
      batch: {
        ...DRAFT_BATCH,
        status: 'published',
        publishedAt: '2026-12-14T10:00:00Z',
      },
      rows: ROWS,
    });

    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(wrapper.text()).toContain('已发布');
    expect(
      wrapper.findAll('.el-button').some((button) => button.text().includes('编辑')),
    ).toBe(false);

    const newVersion = buttonByText(wrapper, '生成新版本');
    expect(newVersion).toBeDefined();
    await newVersion?.trigger('click');
    await flushPromises();

    expect(mockedNewVersion).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('新版本已生成');
  });
});

describe('settlement actions element plus', () => {
  it('草稿状态显示发布主按钮和更多菜单', async () => {
    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(buttonByText(wrapper, '发布')).toBeDefined();

    await openMoreMenu(wrapper);
    expect(dropdownItemByText(wrapper, '生成草稿')).toBeDefined();
    expect(dropdownItemByText(wrapper, '检查异常')).toBeDefined();
  });

  it('已发布状态显示生成新版本主按钮', async () => {
    mockedGet.mockResolvedValue({
      batch: {
        ...DRAFT_BATCH,
        status: 'published',
        publishedAt: '2026-12-14T10:00:00Z',
      },
      rows: ROWS,
    });

    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(buttonByText(wrapper, '生成新版本')).toBeDefined();
    expect(buttonByText(wrapper, '发布')).toBeUndefined();
  });

  it('无权限时操作按钮隐藏', async () => {
    const wrapper = await renderView(['settlement.view']);

    expect(buttonByText(wrapper, '发布')).toBeUndefined();
    expect(buttonByText(wrapper, '生成新版本')).toBeUndefined();
    expect(buttonByText(wrapper, '更多')).toBeUndefined();
  });
});
<<<END>>>

<<<FILE path="apps/web/src/views/SettlementView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import {
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
    },
  };
});

vi.mock('../api/settlement', () => ({
  getSettlement: vi.fn(),
  generateDraft: vi.fn(),
  checkSettlement: vi.fn(),
  publishSettlement: vi.fn(),
  createNewVersion: vi.fn(),
}));

vi.mock('../api/period', () => ({
  getPeriodByMonth: vi.fn(),
  ensurePeriod: vi.fn(),
}));

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ElementPlus, { ElMessage } from 'element-plus';
import SettlementView from './SettlementView.vue';
import {
  generateDraft,
  getSettlement,
  publishSettlement,
} from '../api/settlement';
import type { SettlementBatch, SettlementRow } from '../api/settlement';
import { ensurePeriod, getPeriodByMonth } from '../api/period';
import { confirmDanger } from '../utils/confirm';
import { useSessionStore } from '../stores/session';

const mockedGet = vi.mocked(getSettlement);
const mockedGenerate = vi.mocked(generateDraft);
const mockedPublish = vi.mocked(publishSettlement);
const mockedGetPeriod = vi.mocked(getPeriodByMonth);
const mockedEnsurePeriod = vi.mocked(ensurePeriod);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const successMessage = vi.mocked(ElMessage.success);

const BATCH: SettlementBatch = {
  id: 1,
  periodId: 1,
  status: 'draft',
  version: 1,
  publishedBy: null,
  publishedAt: null,
  createdAt: '2026-12-13T10:00:00Z',
};

const ROW: SettlementRow = {
  id: 1,
  batchId: 1,
  userId: 7,
  aPoints: 46,
  bPoints: 7,
  cPoints: 8,
  dPoints: 3,
  totalPoints: 64,
  aRate: 100,
  aShare: 71.9,
  feedback: 'normal',
  kpiRaw: 64,
  kpiCapped: 64,
  kpiScore: 64,
  ruleVersionNo: '3',
};

function buildMonth(anchor: string, offset: number): string {
  const [yearText, monthText] = anchor.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText);
  const date = new Date(year, monthIndex - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);
const PREVIOUS_MONTH = buildMonth(CURRENT_MONTH, -1);

enableAutoUnmount(afterEach);

function mountView(permissions: string[]): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });

  return mount(SettlementView, {
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
}

async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const datePicker = wrapper.findComponent({ name: 'ElDatePicker' });
  if (!datePicker.exists()) {
    throw new Error('日期选择器不存在');
  }

  datePicker.vm.$emit('update:modelValue', value);
  await nextTick();
  datePicker.vm.$emit('change', value);
  await flushPromises();
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-button')
    .find((button) => button.text().trim() === text);
}

function dropdownItemByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-dropdown-menu__item')
    .find((item) => item.text().trim() === text);
}

async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('click');
  await flushPromises();
  await vi.waitFor(
    () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
    { timeout: 1000, interval: 20 },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetPeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
  });
  mockedGet.mockResolvedValue({ batch: BATCH, rows: [] });
  mockedGenerate.mockResolvedValue(undefined);
  mockedPublish.mockResolvedValue(undefined);
  mockedEnsurePeriod.mockResolvedValue({
    id: 9,
    month: CURRENT_MONTH,
    status: 'active',
    created: true,
  });
});

describe('settlement view', () => {
  it('选月后用解析出的数字 id 调 getSettlement', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: month === '2026-12' ? 7 : 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [] });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    await selectMonth(wrapper, '2026-12');

    expect(mockedGetPeriod).toHaveBeenLastCalledWith('2026-12');
    expect(mockedGet).toHaveBeenLastCalledWith(7);

    await openMoreMenu(wrapper);
    const generate = dropdownItemByText(wrapper, '生成草稿');
    expect(generate).toBeDefined();
    await generate?.trigger('click');
    await flushPromises();
    expect(mockedGenerate).toHaveBeenCalledWith(7);
  });

  it('期间不存在时不显示生成/检查/发布按钮', async () => {
    mockedGetPeriod.mockResolvedValue(null);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(wrapper.text()).toContain('该月期间尚未创建');

    const operationButtons = wrapper
      .findAll('.el-button')
      .filter((button) =>
        ['生成草稿', '检查异常', '发布'].includes(button.text().trim()),
      );

    expect(operationButtons.length).toBe(0);
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('有 config.admin 时创建期间后重新加载', async () => {
    let periodCreated = false;
    mockedGetPeriod.mockImplementation(async (month) => {
      if (!periodCreated) return null;
      return { id: 9, month, status: 'active' };
    });
    mockedGet.mockResolvedValue({ batch: { ...BATCH, periodId: 9 }, rows: [] });

    const wrapper = mountView([
      'settlement.view',
      'settlement.publish',
      'config.admin',
    ]);
    await flushPromises();

    expect(wrapper.text()).toContain('该月期间尚未创建');

    await selectMonth(wrapper, '2026-12');

    const create = buttonByText(wrapper, '创建期间');
    expect(create).toBeDefined();

    periodCreated = true;
    await create?.trigger('click');
    await flushPromises();

    expect(mockedEnsurePeriod).toHaveBeenCalledWith('2026-12');
    expect(mockedGetPeriod).toHaveBeenLastCalledWith('2026-12');
    expect(mockedGet).toHaveBeenLastCalledWith(9);
  });
});

describe('settlement view default month', () => {
  it('当月无数据回溯到上月', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => {
      if (month === CURRENT_MONTH) {
        return { id: 1, month, status: 'active' };
      }
      if (month === PREVIOUS_MONTH) {
        return { id: 2, month, status: 'active' };
      }
      return null;
    });

    mockedGet.mockImplementation(async (periodId: number) => {
      if (periodId === 2) {
        return {
          batch: { ...BATCH, periodId: 2 },
          rows: [ROW],
        };
      }
      return {
        batch: { ...BATCH, periodId: 1 },
        rows: [],
      };
    });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(mockedGet.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(wrapper.text()).toContain(PREVIOUS_MONTH);
    expect(wrapper.text()).not.toContain('暂无结算行');
  });

  it('全部无数据显示当月空状态', async () => {
    mockedGetPeriod.mockResolvedValue(null);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(12);
    expect(wrapper.text()).toContain(CURRENT_MONTH);
    expect(wrapper.text()).toContain('该月期间尚未创建');
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('手动选月份后不回溯', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 101,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const periodCalls = mockedGetPeriod.mock.calls.length;
    const settlementCalls = mockedGet.mock.calls.length;
    expect(periodCalls).toBeGreaterThanOrEqual(1);

    await selectMonth(wrapper, '2026-10');

    expect(mockedGetPeriod.mock.calls.length).toBe(periodCalls + 1);
    expect(mockedGet.mock.calls.length).toBe(settlementCalls + 1);
    expect(wrapper.text()).toContain('2026-10');
  });
});

describe('settlement view publish confirmation', () => {
  it('发布需要二次确认', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
    mockedConfirmDanger.mockResolvedValue(false);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedPublish).not.toHaveBeenCalled();
  });

  it('确认后发布成功', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
    mockedConfirmDanger.mockResolvedValue(true);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();

    expect(mockedPublish).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('发布成功');
  });
});
<<<END>>>