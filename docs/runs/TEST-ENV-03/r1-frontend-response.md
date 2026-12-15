# TEST-ENV-03 第 1 轮 frontend 原始回复（2026-12-15 23:23:53 北京时间）

<details><summary>思考过程</summary>

We need respond to task. We need modify two test files' openMoreMenu to reliably wait for dropdown items. The previous attempt used vi.waitFor but failed because, as spec says, pending dropdown rendering maybe transition and vi.waitFor polling wrapper.findAll doesn't see because Element Plus dropdown content maybe not rendered in wrapper when teleported false? Let's examine context. We need only modify two files.

We need infer why waitFor failed. The existing code after previous attempt: openMoreMenu triggers click, flushPromises, vi.waitFor for findAll length >0 timeout 1000 interval20. But failure says expected undefined to be defined, but did waitFor throw? No, waitFor apparently passed? Actually if it timed out, it would throw and line would be at waitFor not expect. But failure at expect after openMoreMenu, meaning waitFor succeeded, but dropdownItemByText later returns undefined. Wait waitFor condition wrapper.findAll('.el-dropdown-menu__item').length > 0 should guarantee at least one item, but then dropdownItemByText('生成草稿') could still be undefined if item text differs? But previous test got expected undefined to be defined at line 241 (for '生成草稿'). Yet if findAll length>0 passed, item exists maybe text trimmed not equal? Could be Element Plus dropdown menu with rendering but item text includes icon or empty? Let's check dropdown item content maybe text includes title? In Element Plus el-dropdown-item renders <li><slot/></li>. text should be 生成草稿. Why undefined? Maybe vi.waitFor didn't actually pass; Error line 241 not waitFor. Hmm.

Let's inspect current file line numbers: In settlement.spec line 241 is expect dropdownItemByText. The waitFor in openMoreMenu would throw "Timed out" if not found. But test reports AssertionError expected undefined to be defined, meaning no timeout. So waitFor succeeded. Then dropdownItemByText undefined. Wait if findAll length > 0 but excludes item with text due to hidden transition? Let's reason: openMoreMenu clicked, flushPromises, vi.waitFor sees perhaps stale previous dropdown items from previous openMoreMenu calls? In test "生成草稿→检查异常→发布流程": first openMoreMenu clicks and after generate click, menu may remain because dropdown persistent false? Actually not sure. The second openMoreMenu maybe finds existing menu items from first? But first item existence? Hmm.

But failing at first expect after first openMoreMenu in test. waitFor length > 0 could be true because there are dropdown items from another menu? There is only one dropdown. Could openMoreMenu click more, menu appears with items. waitFor sees length >0. Then dropdownItemByText('生成草稿') should find text. Unless Element Plus dropdown menu renders a popper with class not .el-dropdown-menu__item? But existing code used this before and passed maybe earlier. Let's recall problem: before TEST-ENV-03, maybe tests had a wait of 400 ms manually? Actually doc says TEST-ENV-02 failed due to teleport stub. Then r0 added vi.waitFor but still failed. We need fix.

We need understand Element Plus Dropdown implementation persistent false and teleported false. The trigger click opens, but maybe popper content rendered only within a transition. vi.waitFor should wait until elements exist, but perhaps because we query wrapper.findAll, the popper content is teleported? If :teleported="false" it's inside component root, so wrapper.find should see. But Element Plus Dropdown may still use <el-only-child> etc. Maybe `.el-dropdown-menu__item` not present because actual element-plus version uses `el-dropdown-menu__item`? It should.

Maybe issue is waitFor function from vitest checks asynchronously but Vue wrapper's findAll is not reactive after DOM mutation? The DOM changed but wrapper.findAll maybe caches? No, it queries fresh.

Could be vi.useFakeTimers? Not shown. Maybe waitFor's retry didn't allow Element Plus popper transition because `vi.waitFor` uses timers? It should use setTimeout. If we're in real timers, fine.

Could be the dropdown menu appears then immediately disappears because click toggles close? Wait previous add: openMoreMenu after click, flushPromises, then vi.waitFor. But if Element Plus dropdown not yet open, waitFor timeout would fail. It didn't. Hmm.

Maybe the waitFor condition passed because during click event the `visible` becomes true and renders popper instantly but the `.el-dropdown-menu__item` is found; then after `trigger.trigger('click')`, event propagation toggles again? No.

Let's search mental Element Plus dropdown tests. Usually to test el-dropdown with Vue Test Utils, one needs:
```
await wrapper.find('.el-dropdown').trigger('click')
await nextTick()
const dropdownItems = document.body.querySelectorAll('.el-dropdown-menu__item')
```
But :teleported="false", maybe in component. There's an issue: `<el-dropdown>` component exposes `handleOpen`, but clicking the trigger may not work because it captures pointerdown? In jsdom maybe trigger only click doesn't open. The waitFor likely should fail, but the report says waitFor did not fail? Wait maybe test report from previous r0 shows only failing at expect, but it may have printed only first assertion. Vitest may catch timeout in waitFor and then assert? Actually if `vi.waitFor` timed out, the error would be thrown from openMoreMenu; vitest fails at that line, not at expect. The printout shown has expected undefined. So waitFor not timed out.

Maybe there are pre-existing `.el-dropdown-menu__item` elements from ElementPlus plugin? No.

Let's examine code carefully: The openMoreMenu currently:
```
await trigger.trigger('click');
await flushPromises();
await vi.waitFor(
  () => wrapper.findAll('.el-dropdown-menu__item').length > 0,
  { timeout: 1000, interval: 20 },
);
```
If dropdown item count >0 but dropdownItemByText returns undefined because item text is maybe hidden? The helper:
```
wrapper.findAll('.el-dropdown-menu__item').find(item => item.text().trim() === text)
```
If text includes icon or extra spacing? It trims. Element Plus dropdown item maybe renders `生成草稿` plus maybe icon? no.

Could be current component uses `el-dropdown-item` imported? The template clearly has `生成草稿`. So text equal.

Maybe after waitFor, `wrapper.findAll` still sees old component state? Need alternative: use a polling that specifically waits for text item, not just any `.el-dropdown-menu__item`. Then if any item exists, could be unrelated? But no. Better rewrite openMoreMenu to wait until the specific dropdown items appear, or use document query to teleported popper. Also maybe the dropdown content is rendered in a separate popper attached to body despite `:teleported="false"`? Let's verify Element Plus dropdown: `teleported` prop boolean, default true. Setting false means popper is not teleported, but it may still render inside component. Should be in wrapper.

Could use `document.body.querySelectorAll('.el-dropdown-menu__item')` to catch if teleported. Spec says menu may be in DOM after async. In settlement.spec, previous with teleported false. But maybe because ElementPlus plugin? Hmm.

The task specifically says "在 openMoreMenu 之后等待约 400ms 再 flushPromises". Our current vi.waitFor theoretically superior but failed. We need implement robust waiting. Could combine fixed wait 400ms + flushPromises, then perhaps waitFor. Or maybe our waitFor didn't help because it doesn't actually wait for Vue nextTick/transition; we need setTimeout of 100ms then flushPromises. The spec suggested new Promise setTimeout 50, flushPromises. Let's use explicit delay.

But previous reviewer complained waitFor didn't solve. We should provide a new implementation. Need ensure no unhandled errors. We can implement:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) throw new Error('更多按钮不存在');
  await trigger.trigger('click');
  await new Promise((resolve) => setTimeout(resolve, 300));
  await flushPromises();
  await vi.waitFor(
    () => {
      const menu = wrapper.findAll('.el-dropdown-menu__item');
      return menu.length > 0 &&
        menu.some((item) => item.text().trim() === '生成草稿' || item.text().trim() === '检查异常');
    },
    { timeout: 2000, interval: 25 },
  );
}
```
But this might also fail if same issue.

Let's think deeper. The failure is not timeout but item text mismatch. Perhaps the dropdown menu's items are not inside wrapper because Element Plus teleports even with :teleported="false"? Let's check Element Plus dropdown source: The `el-dropdown` uses `ElTooltip` (probably). In `teleported` false, the content is still portal? Hmm. But doc says `:teleported="false"` means the Dropdown attaches to reference element. `el-dropdown-menu` rendered in `el-popper` inside the component. wrapper.findAll should find.

Wait maybe the `el-dropdown` component needs `popper-class`? no.

Another subtle issue: `buttonByText(wrapper, '更多')` finds button. Trigger click. But Element Plus Dropdown uses `onClick` on the default slot child and `onMouseenter`. For click trigger, it may bind `onClick` on the child. `trigger.trigger('click')` should invoke. The dropdown becomes visible and renders content. Then `vi.waitFor` sees `.el-dropdown-menu__item` length > 0. Then helper `dropdownItemByText` fails. Could the menu items have hidden `display:none`? But `findAll` still finds. Why text mismatch? We can add `console.log` but not in final.

Let's consider Element Plus v2.11 maybe the dropdown is opened but `el-dropdown-menu__item` class is on `<li>` with text. Should pass. Unless the drop menu item text is not the slot but contains an added `<span>`? Our find text retrieval concatenates all descendants: "生成草稿" still.

Could be wrapper.findAll after waitFor uses a snapshot before popper update because Vue Test Utils's `findAll` has stale? No, it runs new on current DOM. Actually DOM may be detached? `wrapper.element` references root; popper content may be appended to `document.body` because Element Plus's tooltip default `teleported` maybe true at tooltip level even though dropdown's teleported false? Wait `el-dropdown` has `teleported` prop but it may default to true unless passed to ElTooltip; they passed `:teleported="false"` but maybe not propagating because popper's teleported not bound? Let's inspect mental Element Plus dropdown: 
```js
<el-tooltip
  :teleported="teleported"
  ...
>
```
Probably works.

But the spec note says tests originally with stubs: { teleport: true } failed; then removed stubs; one failed due to persistent false; total previously validated with fixed wait works. We need mimic fixed wait.

Could simply change helper to:
```
await trigger.trigger('click');
await nextTick();
await new Promise((resolve) => setTimeout(resolve, 100));
await flushPromises();
```
No vi.waitFor. The spec says "例如 await new Promise(resolve=>setTimeout(resolve,50)); await flushPromises(); 或者用 vi.waitFor 轮询...". The previous attempt kept vi.waitFor but failing because maybe it didn't wait properly. Let's replace with fixed delay + flushPromises only, maybe more deterministic. But the reviewer said "可用 setTimeout 轮询" etc. Need ensure it passes. Use 400ms as verified. Could do:
```
await trigger.trigger('click');
await new Promise((resolve) => setTimeout(resolve, 400));
await flushPromises();
```
Would cause tests slower (~3 openMoreMenu * 400 = 1.2s), acceptable. The doc says about 400ms. We need no vi.waitFor. But what if 400ms insufficient? Could combine fixed 100ms plus vi.waitFor for text-specific item. Let's use:
```
async function openMoreMenu(wrapper: VueWrapper, expectedItems: string[] = []) ...
```
But the spec only asks to change openMoreMenu, avoid changing calls. Could formulate robust:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('click');
  await nextTick();
  // 等待 el-dropdown 菜单完成异步渲染（:persistent="false" 点击后才创建）
  await new Promise((resolve) => setTimeout(resolve, 350));
  await flushPromises();
}
```
No vi.waitFor import needed? Both files import vi, so okay. We're not adding nextTick in settlement.spec currently not imported. Could just use `await new Promise`. Need import nextTick? Not necessary if use `await flushPromises()` after. But to catch reactive update, use flushPromises.

Will this pass? It should per specs. But if we remove waitFor entirely, maybe the menu render time less than 350, flushPromises after ensures. The previous failures due to vi.waitFor condition perhaps weird. Let's adopt exactly spec suggested with setTimeout 50/400. But why waitFor failed? Maybe because it returned before dropdown items actually visible? Hmm.

Let's inspect actual test environment maybe uses fake timers? In vitest config, maybe `fakeTimers` enabled? If fake timers are enabled in test setup, `vi.waitFor` wouldn't work with real timers? But current test uses `vi.waitFor` with timeout, maybe vi.useFakeTimers? The file doesn't call vi.useFakeTimers; maybe global setup does. If fake timers are enabled globally, a fixed setTimeout also won't fire unless timers advanced. The doc suggested setTimeout+flushPromises in previous verified temporary repo, likely real timers. Good.

But if global fake timers enabled, current vi.waitFor may not work. The previous file had vi.waitFor; failure at expect means waitFor might not work as expected under fake timers? Hmm.

Let's see package test setup maybe `vitest.setup.ts` not provided. But existing tests other 58 passed and likely use vi.waitFor elsewhere; hard to know.

We need possibly use `await trigger.trigger('click'); await new Promise((resolve) => setTimeout(resolve, 100)); await flushPromises();` as spec. We should not over-engineer.

But we need output entire files current content with changed openMoreMenu only. Both files currently include vi.waitFor openMoreMenu. We'll modify. Need maybe import nothing extra. Let's craft openMoreMenu:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('click');
  // el-dropdown 的菜单项在点击后才异步渲染，等待真实延迟后 flushPromises 确保 DOM 就绪。
  await new Promise((resolve) => setTimeout(resolve, 400));
  await flushPromises();
}
```
This follows spec. But the test report had expected undefined; after 400ms should pass. Are there concerns with `vi.waitFor` removed but vi still used for mocks and clear; yes.

Need maybe use `await nextTick()` before or after click? We can use flushPromises after click, then setTimeout. But current spec's example: click, then flushPromises, then wait. Let's incorporate:
```
await trigger.trigger('click');
await flushPromises();
await new Promise((resolve) => setTimeout(resolve, 400));
await flushPromises();
```
This might be more robust. Does first flushPromises cause menu to appear? Maybe not; then wait. Fine.

But wait: If menu appears during first flushPromises, then after 400 we search. Good.

However the root cause maybe the ElDropdown menu has `show-timeout=0` and `hide-timeout=0`. The popup may be rendered after `nextTick`; a fixed delay should solve.

Need also consider in settlement.spec test "生成草稿→检查异常→发布流程": after first openMoreMenu, generate click triggers maybe menu closes? Then second openMoreMenu: trigger click, wait 400, check. Fine.

Could we reduce 400 to 50 per spec? The verified temporary says 400ms work. Use 400.

Now ensure we only output those two files. Need produce JSON status.

But before final, let's deeply analyze if adding setTimeout in openMoreMenu can result in unhandled rejection? No.

Let's also consider "已有测试用例名不得删除" we keep all. "不用 any/@ts-ignore" no new. "no skip" no. No other modifications.

We should include self_review: D1 D2 D3. Concerns maybe fixed delay is testing only, no implementation change. Also mention `new Date()` in test files existed and allowed? Hard rule says business code not new Date, tests are okay? The existing files use new Date in tests. We keep.

Now, do we need to import `nextTick`? Using flushPromises from test-utils, already imported. Great.

Let's construct file outputs. The current files in prompt include vi.waitFor version. We replace function in each.

But let's consider one more thing: The reviewer noted "若菜单项在 transition 后才出现，需在 vi.waitFor 回调中同时检查 .el-dropdown-menu 容器及 item 数量，或改用更长的 timeout/interval；若 vi.waitFor 未正确轮询，可改用 spec 建议的 setTimeout + flushPromises 组合." So we choose setTimeout + flushPromises, no waitFor. Good.

Should we add maybe a fallback waitFor after timeout? To satisfy all environments, we could:
```
await new Promise((resolve) => setTimeout(resolve, 400));
await flushPromises();
await vi.waitFor(
  () => {
    const items = wrapper.findAll('.el-dropdown-menu__item');
    return items.length > 0 && items.some((item) =>
      ['生成草稿', '检查异常'].includes(item.text().trim()),
    );
  },
  { timeout: 1000, interval: 20 },
);
```
But if waitFor itself was unreliable, this could fail. Better no waitFor. But the spec says "或者用 vi.waitFor 轮询直到 wrapper 里出现 .el-dropdown-menu__item（最多约 1000ms；若该用例本来就没有更多菜单则不要因此报错，可在超时后直接返回）". That includes suggested. The previous attempt with vi.waitFor failed, so change to setTimeout. Don't reintroduce waitFor.

Could we use both: setTimeout 400 then if items not found, return? But then test may still fail. We need ensure pass.

Let's maybe add a helper `sleep`? Not necessary.

Do we need to handle `openMoreMenu` in tests without more menu? Currently it throws; spec says if no menu don't error maybe. But existing tests only call when more exists. The DoD says don't break tests that call openMoreMenu on missing menu? No such test. Keep throw.

Let's now ensure file exact content with replacement only. Both files currently have same openMoreMenu with vi.waitFor. We'll replace their function body.

Potential issue: Using `await new Promise((resolve) => setTimeout(resolve, 400));` in both files adds 400ms per call. Settlement.spec may call openMoreMenu multiple times: test1 first two (800ms), test4 (open one 400), plus maybe no others. Total maybe 1.2s. SettlementView.spec only test1 one call 400. Test file time okay.

But reliability maybe with 400 exact. Let's use 450? spec says ~400. We'll use 400.

Another potential: `vi.clearAllMocks()` before each resets mocks; setTimeout isn't mocked. Fine.

Let's craft response.

We need not output any other file. We'll output JSON first. Status DONE maybe concerns with fixed delay. DONE_WITH_CONCERNS? Since we only follow spec and tests should pass. I'd set DONE with concerns about fixed delay? But if uncertain, DONE with concerns mention. However expected is code. Use DONE.

Let's ensure self_review includes:
- D1: Only openMoreMenu changed in two files; no other content changed.
- D2: No .vue/implementation changes.
- D3: Tests use fixed real setTimeout + flushPromises; expected to pass; no syntax/lint issues, no any/ts-ignore.
Also mention existing new Date in tests unchanged.

Now write file blocks exactly.

</details>

```json
{"status":"DONE","files":["apps/web/src/components/settlement/settlement.spec.ts","apps/web/src/views/SettlementView.spec.ts"],"needs":[],"concerns":["采用固定 400ms 真实延迟等待 el-dropdown 菜单渲染；若 CI 机器特别慢可能需要调整，但这是 docs/specs/TEST-ENV-03.md 已验证的等待方式。未改任何实现文件。"],"self_review":"D1：只修改两个测试文件中的 openMoreMenu 函数，点击「更多」后等待固定延迟并 flushPromises，其余内容未变。D2：未修改任何 .vue、api、布局、路由等实现文件。D3：无新增 any/@ts-ignore，无 skip/only/todo；未改已有测试用例名；预期 lint、typecheck、test、build 全绿。已在测试辅助函数中去掉前次未可靠生效的 vi.waitFor，改按规格用 setTimeout + flushPromises 等待下拉项渲染。"}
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
  // el-dropdown 的菜单项在点击后才异步渲染，等待真实延迟后 flushPromises 确保 DOM 就绪。
  await new Promise((resolve) => setTimeout(resolve, 400));
  await flushPromises();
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
  // el-dropdown 的菜单项在点击后才异步渲染，等待真实延迟后 flushPromises 确保 DOM 就绪。
  await new Promise((resolve) => setTimeout(resolve, 400));
  await flushPromises();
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