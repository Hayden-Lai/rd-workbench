# EP-13 第 0 轮 frontend 原始回复（2026-12-16 00:30:44 北京时间）

<details><summary>思考过程</summary>

We need implement EP-13. Need output JSON meta then files. We need carefully modify allowed files:

- apps/web/src/views/SuggestionsView.vue
- apps/web/src/components/suggestions/**
- apps/web/src/views/NotificationsView.vue
- apps/web/src/views/NotificationsView.spec.ts
- apps/web/src/components/notify/**

Allowed but task says specs include components/suggestions/suggestions.spec.ts. Existing file path is apps/web/src/components/suggestions/suggestions.spec.ts (allowed). We need include all files in allowed. That likely includes:
SuggestionsView.vue
components/suggestions/SuggestionList.vue
components/suggestions/SuggestionCard.vue
components/suggestions/suggestions.spec.ts
NotificationsView.vue
NotificationsView.spec.ts
components/notify/NotificationItem.vue
components/notify/NotificationItem.spec.ts

Need migrate to Element Plus per spec. Need maintain tests but adapt. Need ensure lint/typecheck/test/build.

We have existing files content. We need output full file content for each.

Important rules: TypeScript strict, no any, @ts-ignore, v-html, window.prompt/confirm. Not import Base components. Element Plus globally registered, but tests need plugin.

Need check Element Plus import in specs. We need import ElementPlus from 'element-plus'. In production components no need import individual components? Globally registered, template el-* works, but for TS/types, Vue language may need? Since script setup with template, no need import components. Could import ElMessage? not used.

Need styles using CSS variables, no hardcoded color. But Element Plus itself uses its own colors. Our custom styles no hex.

Potential issue: Element Plus API names. Using el-card shadow="never". The prop is shadow? yes "always"|"hover"|"never". Good.

Need preserve existing test case names. Need adapt button finding. Spec 7 says buttonByText findAll('button').find(b => b.text().trim() === text). Existing function used text() exact? Existing would work with trim? We'll use trim. Need ensure Element Plus button text may include spaces maybe textContent trim.

Need careful with notifications spec: current test:
- async mount(NotificationsView) awaiting promises with flushPromises. Notification item root becomes el-card; class applied to el-card root? In Element Plus, class pass to root? el-card class merges? Actually el-card passes attrs to root div, class should apply. But we have @click on el-card, native click should emit. `wrapper.find('.notification-item').trigger('click')` should trigger. However el-card may use interactive? It's a div. Fine.
- NotificationItem.spec: mountItem with global plugins; wrapper.classes() on component root is same as element? `wrapper.classes()` returns root DOM classes. Should include notification-item and notification-item--unread? Since class attr passed to el-card root likely yes.
- NotificationsView.spec: current first test expects `wrapper.findAll('.notification-item--unread')).toHaveLength(2)`, click `.notification-item` triggers read. With el-card root class maybe fine.
- `buttonByText` findAll('button') includes el-button. Fine.

Need consider test's use of `mockedUnread` toHaveBeenCalledTimes(1) after mount and before click? Existing first test did not check initial count? It's there. With Element Plus maybe ElPagination? no extra getUnread count.

Potential issue: timers fake and Element Plus transitions? Shouldn't cause. Use advanceTimersByTimeAsync. In first test they don't unmount wrapper, but no issue? Existing test mounts and doesn't unmount may leave interval. But test maybe previous did same? It did. Could be problematic with fake timers later? They mount first test and don't unmount causing interval active. But test environment cleanup? Vitest maybe resets? Hmm existing test also didn't unmount first wrapper. But if a component remains with interval, next test uses fake timers and can see unexpected interval callbacks? In first test they use real timers, wrapper persists through test? Vitest by default does not auto unmount? @vue/test-utils does enable? `mount` wrappers are not auto destroyed? Need not alter. But with test runner maybe each test file isolated but same file wrappers persist. Existing tests likely OK. To be safe we can call wrapper.unmount at end of first test? But altering test maybe allowed if preserving. Could keep similarly but maybe no need. The spec says preserve existing. We'll follow spec.

Need import `ElementPlus` from 'element-plus' in all spec files that mount with element-plus. Spec says all three. We'll do.

Need include global.plugins: [ElementPlus] in mount. For a mount in tests, SuggestionCard etc with el-tag/button no Dialog teleport. NotificationView el-pagination no teleport. Good.

Potential lint: no `vue/multi-word-component-names`? Names existing. `el-card` with class merging maybe.

Need maybe ElementPlus types unresolved? In spec import ElementPlus from 'element-plus' should work.

Need ensure no import from base components.

Need in SuggestionsView use el-skeleton and el-alert/el-button. Need error state. Existing `BaseError` had retryable emitting. Now we can use `<el-alert type="error" :closable="false" :title="error" />` and `<el-button size="small" @click="load">重试</el-button>`. Need wrap maybe `.suggestions-error`. `error` string. For `messageOf` generic Error returns fallback.

`el-skeleton :rows="3" animated` - prop rows number.

`SuggestionList`: use el-empty. Need no BaseEmpty. Sorting.

`SuggestionCard`: use el-card, el-tag, el-button. The card class "suggestion-card". Element Plus el-card root plus class. Need maybe style `.suggestion-card :deep(.el-card__body)`? Element Plus card adds `.el-card__body` with padding. We need adjust. Our scoped styles need target body. Since scoped CSS, child component internal elements require `:deep()`. Need style card body with no padding maybe. The spec says card with padding 11px 13px? Existing card had padding. El-card has default padding 20px. To get compact, use `:deep(.el-card__body)` padding. Let's design.

Maybe simpler: keep custom class and style `.suggestion-card :deep(.el-card__body) { padding: 11px 13px; display:flex; flex-direction:column; gap:5px; }`. Also `.suggestion-card { border:1px solid var(--border); border-radius: var(--r-lg); background: var(--surface); }`. el-card shadow never already. We may need override `.el-card` border? Element Plus border maybe 1px solid var(--el-card-border-color). But we can set border. Need no hardcoded.

Could also set `body-style` prop? ElCard has body-style style object but no. Simpler CSS.

SuggestionCard script:
```
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { actOnSuggestion, type Suggestion, type SuggestionAction } from '../../api/suggestions';
...
```
No BaseButton/Tag.
computed priorityTagType maps P0 danger etc. Keep priorityColor maybe replace with priorityTagType. Could keep. Need `sourceLabel` unchanged. `confidenceText`.

Template:
```
<el-card class="suggestion-card" shadow="never">
  <div class="suggestion-head">
    <el-tag size="small" type="info">{{ sourceLabel }}</el-tag>
    <span class="suggestion-rule">{{ suggestion.ruleCode }}</span>
    <el-tag size="small" :type="priorityTagType">{{ suggestion.priority }}</el-tag>
    <span class="suggestion-confidence">置信度 {{ confidenceText }}</span>
  </div>
  ...
  <div class="suggestion-actions">
    <el-button type="primary" size="small" :loading="acting" @click="act('goto')">去处理</el-button>
    <el-button size="small" :disabled="acting" @click="act('later')">稍后</el-button>
...
```
Need exactly no `canIgnore`? yes.

But Element Plus tag type includes `danger/warning/primary/info/success`; `priorityTagType` type maybe string. Need type as `'danger' | 'warning' | 'primary' | 'info'` maybe but computed returns string. Could define:
```
type TagType = 'primary' | 'success' | 'warning' | 'danger' | 'info';
const priorityTagType = computed<TagType>(() => { switch ... });
```
Element Plus tag prop type expects `EpPropMergeType<StringConstructor, "primary"|"success"|"warning"|"danger"|"info", unknown>` maybe string accepted. But TypeScript vue template may too. Simpler return `'danger' as const`. Use:
```
const priorityTagType = computed(() => {
  switch(props.suggestion.priority){
    case 'P0': return 'danger';
...
    default: return 'info';
  }
});
```
No type issue? It may infer string. `:type="priorityTagType"` may typecheck maybe Element Plus accepts string. Fine.

Need `act` function logic same. We should include `void router.push`, but current did `await router.push`. fine.

SuggestionList template:
```
<div class="suggestion-list">
  <el-empty v-if="suggestions.length === 0" description="暂无工作建议" />
  <SuggestionCard v-for... />
</div>
```
No BaseEmpty import.

SuggestionsView:
```
<script setup>
import { onMounted, ref } from 'vue';
import SuggestionList ...
import { ApiError }...
...
</script>
<template>
  <section class="suggestions-view">
    <header>...
    <el-skeleton v-if="loading" :rows="3" animated />
    <div v-else-if="error" class="suggestions-state">
      <el-alert type="error" :closable="false" :title="error" />
      <el-button size="small" @click="load">重试</el-button>
    </div>
    <SuggestionList v-else ...
```
Need handle error generic. `BaseError` retried with error. Good. Does `el-alert` title show error. Good.

Need perhaps `role="alert"`? Element alert has. fine.

NotificationsView:
```
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import NotificationItem ...
import ApiError ...
import api calls...
```
No Base imports/Pagination.

Template:
```
<section class="notifications-view">
  <header class="notifications-head">
    <div>...
    <el-button size="small" :disabled="unreadCount === 0 || marking" :loading="marking" @click="handleReadAll">全部已读</el-button>
  </header>
  <el-skeleton v-if="loading" :rows="5" animated />
  <div v-else-if="error" class="notifications-state">
    <el-alert type="error" :closable="false" :title="error" />
    <el-button size="small" @click="loadList">重试</el-button>
  </div>
  <el-empty v-else-if="items.length === 0" description="暂无消息" />
  <template v-else>
    <div class="notifications-list">
      <NotificationItem .../>
    </div>
    <el-pagination
      :current-page="page"
      :page-size="pageSize"
      :total="total"
      layout="prev, pager, next"
      @current-change="handlePageChange"
    />
  </template>
</section>
```
Need `handlePageChange` expects number; `el-pagination` current-change emits number. fine.

`handleRead` currently sets `target.readAt = new Date().toISOString();` But root AGENTS says business code no new Date/Date.now, but that's backend? Task says Clock only backend. Frontend existing code uses new Date. Fine.

Potential issue: `target` is NotificationRow from `items.value.find`, readonly? `items` is ref of NotificationRow objects. `target.readAt = ...` works because interface object mutable. TypeScript target type is NotificationRow | undefined? We checked. It may be object but `readAt` not readonly. Fine.

`handleReadAll`: maps items with readAt ? At current allNotification read maybe unread; set now. new Date fine.

Need style adjustments:
```
.notifications-view { display:flex; flex-direction:column; gap:11px; }
.notifications-head ...
.notifications-head h1 ...
.notifications-subtitle ...
.notifications-list ...
.notifications-state { display:flex; flex-direction:column; gap:8px; align-items:flex-start; }
```
For suggestion state similarly.

`el-pagination` may need justify? fine.

NotificationItem:
```
<script setup>
...
</script>
<template>
  <el-card
    class="notification-item"
    :class="{ 'notification-item--unread': unread }"
    shadow="never"
    @click="handleClick"
  >
    <span class="notification-body?">
...
```
But el-card default body padding. We need structure. Element Plus `el-card` has body div. Our scoped CSS can target `.notification-item :deep(.el-card__body)`. But we also need button keyboard accessibility. Original was `<button>` focusable keyboard. El-card div not keyboard accessible. Rule says keyboard focusable, focus visible. Spec says use el-card with @click. This loses keyboard. Could make content inside keyboard interactive? Maybe use `tabindex="0"` and `@keydown.enter="handleClick"`? But spec not mention, but general rule: keyboard focusable. We can add `tabindex="0"` and keydown. But could interfere tests? `wrapper.trigger('click')` unchanged. We can define `handleKeydown(event: KeyboardEvent)` maybe if Enter/Space. But el-card root is div, applying tabindex and keydown. Need no `window`. Fine. However spec explicitly says outer from button to el-card with @click. It doesn't forbid tabindex/keydown. We should add for usability. But tests don't care. Need avoid TS issues.

Could simply add `tabindex="0" role="button"` on el-card? Element Plus card has role? Maybe. Vue attrs merge. We can:
```
<el-card
  class="notification-item"
  ...
  role="button"
  tabindex="0"
  @click="handleClick"
  @keydown.enter="handleClick"
  @keydown.space="handleClick"
>
```
But `@keydown.space` maybe event on div, `event.preventDefault`? Not needed for test but maybe. We can add `@keydown.enter="handleClick"` only. Space also common. But two keydown on same element might trigger twice? Vue supports one listener. Could implement `handleKeydown(event: KeyboardEvent): void { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleClick(); } }` and template `@keydown="handleKeydown"`. This is fine, no issue. But `event.preventDefault()` on keydown space prevents scroll. Good. Need ensure `KeyboardEvent` available. fine.

But specs don't mention; adding doesn't break.

Could also use `<button>` inside card? No.

However potential issue: `<el-card @click="handleClick">` with nested content; clicking should emit. Fine.

Styles:
```
.notification-item {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  cursor: pointer;
}
.notification-item:hover { border-color: var(--accent-border); }
.notification-item--unread { background: var(--accent-soft); }
.notification-item :deep(.el-card__body) { display: flex; align-items: flex-start; gap: 9px; padding: 10px 12px; }
```
Need specific unread background maybe on root, but el-card body background inherited. Good.

`notification-content` etc remain same. Need `.notification-item--unread .notification-title` style with deep? Since `notification-title` is inside child component's slot content? The slot content is in our component's template, not scoped to child? Actually el-card slots are compiled in parent scope; classes are parent component scoped, so `.notification-item--unread .notification-title` should work if same component. But because `notification-item--unread` and `notification-title` are both in current component, scoped CSS should match. Element Plus card internal root includes class. Good.

`notification-dot` etc.

Could keep `notification-content` as `<span>`. But `<span class="notification-content">` inside el-card body. fine.

Need maybe styles for focus visible. We can add:
```
.notification-item:focus-visible { outline: var(--focus-ring); outline-offset: 2px; }
```
Outline with box-shadow? `--focus-ring` is box-shadow string. `outline` cannot accept box-shadow. Could use:
```
.notification-item:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```
But hardcoded? var(--accent) fine. Maybe `box-shadow: var(--focus-ring);`. The token `--focus-ring` is box-shadow. use `box-shadow`. But outline better. Could set `outline: 2px solid var(--accent);`. Rule says focus style visible. fine.

But style scoped. Good.

Test specs adjustments.

**Suggestions spec**:
Existing imports includes `flushPromises`, `mount`. Add `import ElementPlus from 'element-plus';`.
`mountView`:
```
function mountView() {
  return mount(SuggestionsView, { global: { plugins: [ElementPlus] } });
}
```
`buttonByText`: use `.trim() === text`. Since all buttons include el-button. Good.
Could mount with ElementPlus global causing loading skeleton then flush. okay.

Potential issue: `SuggestionList` renders `el-card` with `<el-button>`, `wrapper.text()` may include button texts and tag. Good.

In `click goto` test:
```
await buttonByText(wrapper, '去处理')?.trigger('click');
```
`buttonByText` returns DOMWrapper? `find` returns DOMWrapper | undefined. Optional chaining. `trigger` works. `act` has `await router.push` mock resolved? pushMock returns undefined, okay. `actOnSuggestion` mock resolved. Good.

`P0/P1 has no ignore button`: buttonByText findAll('button').find returns undefined. Good.

**NotificationItem spec**:
Add ElementPlus.
mountItem:
```
function mountItem(props: { notification: NotificationRow }) {
  return mount(NotificationItem, {
    props,
    global: { plugins: [ElementPlus] },
  });
}
```
Test 1:
```
await wrapper.find('.notification-item').trigger('click');
```
But wrapper.find returns DOMWrapper. Click on el-card root with class. Works. Need `await`? yes.

`wrapper.classes()` on root class includes `notification-item--unread`. Good. `wrapper.find('.notification-dot').exists()` true. text contains etc. Time formatting: existing expected `2026-12-13 10:00`. With `Intl.DateTimeFormat` in Node maybe should output "2026-12-13 10:00" yes. We keep.

Potential issue: Element Plus card may add class `el-card is-never-shadow` and `notification-item`. `wrapper.classes()` returns all classes. includes notification-item--unread.

**NotificationsView spec**:
Add ElementPlus. `mountView` global plugins.
First test:
```
const wrapper = mountView();
await flushPromises();
expect(wrapper.text()).toContain('证据提交提醒');
expect(wrapper.text()).toContain('周期变更待审批');
expect(wrapper.findAll('.notification-item--unread')).toHaveLength(2);

await wrapper.find('.notification-item').trigger('click');
...
```
Need after click, item 1 readAt set new Date, class changes; but test after click only checks mocks, not class. Fine.
Then find all buttons text trim '全部已读' trigger. Since ElButton maybe text `全部已读`. Good.
Expect `mockedReadAll` toHaveBeenCalled. `wrapper.text()` contains `未读 0 条`. But unreadCount updated after click to 1? Then handleReadAll sets 0. Good.

Then empty:
```
mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
const empty = mountView();
await flushPromises();
expect(empty.text()).toContain('暂无消息');
```
Need `empty` mount with global plugins. Good.

Potential issue: first wrapper remains mounted with interval. Second wrapper too. We don't unmount. Could leak but test file ends. Fine. Could unmount at end of first test to avoid multiple intervals with fake timer later. Actually second test uses fake timers after first test; if first test wrapper still mounted with interval from real timers? When `vi.useFakeTimers()` is called in second test, any existing real timers? The first wrapper interval was registered with real setInterval and continues. Fake timers might not affect it, but `mockedUnread` could be called later asynchronously? It won't run in fake timers context? Existing interval with real timers will fire in real time perhaps after test, causing cross-test interference? The old code also left wrapper mounted and second test used fake timers. Did existing suite pass? Probably Vitest cleans wrappers after each test? Let's recall @vue/test-utils wrappers are not auto-unmounted by default; but Vitest may have `enableAutoUnmount`? Not set. However existing test likely passed perhaps because first wrapper's interval maybe not fire in test? In first test real timers, interval 30s won't fire within immediate test. Second test fake timers only controls timers created after? `vi.useFakeTimers` has global flag, all timers including previously created real interval? It may not clear existing real interval? Hmm.

We can improve by unmounting at end of first test, and in second test wrapper.unmount already. But changing test body? Spec says preserve, but adding `wrapper.unmount()` at end is fine, not altering assertion/intent. But task says existing tests already have second fake timer with wrapper.unmount. First test no unmount. We can add `wrapper.unmount(); empty.unmount();` at end first test to prevent intervals. But is that considered changing? It's safe. However DoD says preserve existing test cases title and assertions. We can add cleanup. Let's do? The first test has two wrappers. Could unmount both at end. This improves. But does not break assertions. Fine.

But spec explicitly shows first test exactly and doesn't mention unmount, but not forbidden. We'll add cleanup maybe.

Second test:
```
it('每 30 秒刷新未读计数', async () => {
  vi.useFakeTimers();
  try {
    const wrapper = mountView();
    await vi.advanceTimersByTimeAsync(0);
    expect(mockedUnread).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30000);
    expect(mockedUnread).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  } finally {
    vi.useRealTimers();
  }
});
```
Potential issue: `mountView` calls onMounted async with `await Promise.all([loadList(), refreshUnread()]);` Under fake timers, microtasks? `await vi.advanceTimersByTimeAsync(0)` flushes timers and promises? Usually yes. Existing test passed. Need ensure `vi.useFakeTimers()` before mount? In existing spec, they call `vi.useFakeTimers()` inside test before mount. Good.

But there is difference: `mountView` uses ElementPlus. Fine.

Important: With fake timers and ElementPlus, maybe `el-skeleton` uses transitions? no.

Potential issue: `mockedUnread` calls count in first test after click: they expect `mockedUnread` toHaveBeenCalledTimes(1) after click. But our first test might have `getUnreadCount` called initially and maybe on `el-pagination`? no. Good.

Need maybe `await flushPromises()` after `wrapper.find('.notification-item').trigger('click')` ensures async handleRead. Then `mockedUnread` maybe not called in handleRead, only markNotificationRead; no getUnread during handleRead. Fine.

Now check all imports no `@/utils/confirm` needed.

Need ensure no "Base" imports.

Potential linter issue: `<el-card @click="handleClick">` and `@keydown="handleKeydown"` maybe `handleKeydown` not used? It is. good.

Potential issue in `NotificationsView.spec.ts`: `listNotifications` mock resolved `ITEMS`, but test then `mockedList.mockResolvedValue({ items: [], page:1,pageSize:20,total:0 })` inside same test after first wrapper. The `mockedList` is a vi.fn mocked module function; reassign works. But `const empty = mountView()`; on mount `loadList` and `refreshUnread` call. Fine.

Need maybe `buttonByText` in NotificationsView spec? Spec doesn't require helper; we can keep inline `findAll('button').find`. But we can define for clarity. Existing first test uses inline. Keep.

Now let's formulate full files.

Need maybe update `SuggestionsView.vue` style:
```
.suggestions-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
```
No hardcoded colors.

SuggestionList style:
```
.suggestion-list { display:flex; flex-direction:column; gap:8px; }
```
SuggestionCard style:
Need ensure el-card styles target with scoped deep. Let's write:
```
.suggestion-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.suggestion-card :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 13px;
}
```
But our template has `suggestion-head`, `suggestion-title`, etc direct children of el-card body. The body display flex column. Good. However `suggestion-head` itself flex row. `.suggestion-detail` etc.

Potential issue: deprecated `:deep` syntax? Vue 3.5 supports `:deep()`. Existing code maybe uses `::v-deep`? We use `:deep()`. fine.

`.suggestion-head` etc unchanged. We can retain. Need `.suggestion-rule`, `.suggestion-confidence`. Good. `.suggestion-actions` margin.

Would `.suggestion-card :deep(.el-card__body)` compile? yes.

`el-card` root border: custom border plus Element Plus border. Fine.

Need no hardcoded colors.

NotificationItem style:
```
.notification-item {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease);
}

.notification-item:hover {
  border-color: var(--accent-border);
}

.notification-item--unread {
  background: var(--accent-soft);
}

.notification-item:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.notification-item :deep(.el-card__body) {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
}
```
Then rest same. Note `.notification-item--unread .notification-title` after deep block. Fine.

Could `el-card` default transition, our transition property border-color maybe okay.

Now tests. Let's write full specs.

**suggestions.spec.ts**:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/suggestions', () => ({
  listSuggestions: vi.fn(),
  actOnSuggestion: vi.fn(),
}));

import SuggestionsView from '../../views/SuggestionsView.vue';
...
```
Need import `Suggestion` type maybe. Type import after mock, but imports hoisted? okay. `import type { Suggestion } from '../../api/suggestions';` but module mocked; type import is erased, okay. Existing did `import { actOnSuggestion, listSuggestions } from '../../api/suggestions'; import type`. We can keep.

`function mountView()` global plugins.

`function buttonByText(wrapper: ReturnType<typeof mount>, text: string) { return wrapper.findAll('button').find((button) => button.text().trim() === text); }`

`ReturnType<typeof mount>` uses generic mount type; okay no any. Could use `VueWrapper` type? `ReturnType<typeof mount>` depends on overloaded; maybe works. Existing used same. Keep.

But `findAll('button')` with ElementPlus includes ElButton's native button. Good.

Need `mockedList.mockRejectedValueOnce(new Error('boom'));` existing. But our `messageOf` returns fallback for generic Error: '加载工作建议失败，请稍后重试'. Test expects contains '加载工作建议失败'. Good.

**NotificationItem.spec.ts**:
```
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import NotificationItem from './NotificationItem.vue';
import type { NotificationItem as NotificationRow } from '../../api/notifications';

...
function mountItem(props: { notification: NotificationRow }) {
  return mount(NotificationItem, {
    props,
    global: { plugins: [ElementPlus] },
  });
}
```
No flushPromises needed? async trigger maybe Vue updates sync? `await wrapper.find('.notification-item').trigger('click');` need `await` in async test. Existing did await. We'll keep `await`.
`expect(wrapper.emitted('read')?.[0]).toEqual(['9']);`
Potential issue: `emitted` typed returns `Record<string, unknown[]>` maybe compare. Fine.

**NotificationsView.spec.ts**:
Need import ElementPlus.
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
...
function mountView() {
  return mount(NotificationsView, {
    global: { plugins: [ElementPlus] },
  });
}
```
In first test:
```
const wrapper = mountView();
await flushPromises();
...
await wrapper.find('.notification-item').trigger('click');
await flushPromises();
...
await wrapper
  .findAll('button')
  .find((button) => button.text().trim() === '全部已读')
  ?.trigger('click');
await flushPromises();
...
```
Need `await trigger` returns nextTick. fine.

At empty:
```
mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
const empty = mountView();
await flushPromises();
expect(empty.text()).toContain('暂无消息');
```
Then cleanup:
```
wrapper.unmount();
empty.unmount();
```
Could place at end. But if assertions fail, not unmount. We can use `try/finally`? To preserve test simple maybe add after assertions. Fine.

Second test:
```
it('每 30 秒刷新未读计数', async () => {
  vi.useFakeTimers();
  try {
    const wrapper = mountView();
    await vi.advanceTimersByTimeAsync(0);
    expect(mockedUnread).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30000);
    expect(mockedUnread).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  } finally {
    vi.useRealTimers();
  }
});
```
Potential issue with `vi.clearAllMocks` in beforeEach and MountView on fake timers uses promises. `mockedList` returns resolved promise. `vi.advanceTimersByTimeAsync(0)` should flush. Existing. Good.

Now, one subtlety: Element Plus may log warnings or fail because in tests we mount with full plugin but no `ResizeObserver`? Pagination no. Skeleton no. Tags no. Fine.

Need consider TypeScript in SuggestionCard computed `priorityTagType` return string; `el-tag :type` expects `'primary' | 'success' | 'info' | 'warning' | 'danger'`. Vue template typecheck possibly strict. To be safe, define a type:
```
type PriorityTagType = 'primary' | 'success' | 'warning' | 'danger' | 'info';
const priorityTagType = computed<PriorityTagType>(() => {
  switch (props.suggestion.priority) {
    case 'P0':
      return 'danger';
    case 'P1':
      return 'warning';
    case 'P2':
      return 'primary';
    default:
      return 'info';
  }
});
```
That avoids type mismatch. Good.

Similarly `sourceLabel` computed. fine.

Could define `SuggestionAction` imported used.

Need `act` function: after `await actOnSuggestion(...)`, if `action === 'goto' && props.suggestion.link`. Good. But if action not goto, emit after. Should we emit in finally? Keep same. If actOnSuggestion rejects, error not caught, acting finally set false, error propagates. But this component doesn't have error boundary; SuggestionsView has no error handling for action failure, existing same. Test not cover. fine.

Potential issue: Element Plus button loading `:loading="acting"` with `@click` still click? During loading disabled. fine.

In template, card `@click` not used on SuggestionCard. Good.

Now, possible linter from `el-card` with `:class="{ 'notification-item--unread': unread }"` and static class. fine.

Need check no unused imports. SuggestionsView imports computed? no. NotificationView imports `useRouter` used. NotificationItem imports computed used. SuggestionCard imports computed/ref/useRouter etc used. SuggestionList imports computed used. All good.

Need output JSON first. Status DONE with concerns maybe none. But need self_review. Could mention no concerns. We must output `files` list. The allowed paths relative root. We'll include 8 files.

Let's consider whether there is an existing `components/suggestions/suggestions.spec.ts` and `notify/NotificationItem.spec.ts` allowed yes. We include both. Also file `apps/web/src/components/suggestions/SuggestionList.vue` and `SuggestionCard.vue`. Good.

Need ensure no write outside allowed. Only these 8.

Now let's craft final answer with JSON meta then file blocks.

Potential issue in NotificationsView: `pageSize` fixed 20, but we bind `:page-size="pageSize"`. Fine. `el-pagination` with layout prev,pager,next and total maybe. Good.

Potential issue: `el-pagination` current-change is number. Our `handlePageChange` `async function handlePageChange(next: number): Promise<void>`. Good.

Potential issue: Element Plus `el-pagination` `page-size` expects number; okay.

Potential issue with `el-alert :closable="false"` typing: yes boolean.

Potential issue: `el-skeleton :rows="3" animated` type number. good.

Potential issue in SuggestionList with `v-for` on `sorted` computed. fine.

Potential issue in NotificationItem with `tabindex="0"` on `el-card`. Element Plus Card root is `<div class="el-card">`; merge attrs. Good.

Potential issue with `@keydown.space` vs `@keydown`. We use `@keydown="handleKeydown"`. In template:
```
<el-card
  class="notification-item"
  ...
  role="button"
  tabindex="0"
  @click="handleClick"
  @keydown="handleKeydown"
>
```
`KeyboardEvent` `event.key` maybe 'Spacebar' in old? Chrome uses ' '. Modern. Fine.
Need `handleKeydown`:
```
function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    handleClick();
  }
}
```
No issue.

Could this cause double trigger on Space? Native button? no. Good.

Now styles for focus visible may apply to el-card. Good.

Potential issue: `.notification-item :deep(.el-card__body)` and `.notification-item` scoped with root child. Since `el-card__body` is inside el-card component but class scope attribute? In Scoped CSS, `:deep()` compiles to `[data-v-xxx] .el-card__body`. The root `el-card` should have `data-v-xxx` because class attr from parent? Actually scoped style on component root applies data-v to the component's root element. The `<el-card>` is a child component in this component's template, not the root? It is root of NotificationItem component. Vue scoped styles apply to elements in template including child component root, and child component root gets parent scope ID. The internal `.el-card__body` inside child component may not have parent scope ID, hence `:deep` needed. Compiled selector `[data-v-parent] .el-card__body` matches because root element with `data-v-parent` contains body. Good.

Need maybe `.notification-item--unread .notification-title` in scoped style: `.notification-title` is in parent template, so has parent data-v. `.notification-item--unread` is also parent root? The class on el-card root should include data-v parent? For class from static attr, yes root element gets both parent and child scope? Should match.

Now check `SuggestionCard` using `:deep(.el-card__body)` similarly.

One possible issue: Element Plus card body has default padding and our `display:flex` maybe card body contains only our content, but if there are extra div? no.

Now test with `buttonByText` `.text().trim()`: `el-button` text may have nested span? `button.text()` returns textContent. Should be '去处理'. Good.

One concern: `wrapper.text()` in suggestions test includes tags like `规则` and `R1`? Element Plus tag may render text '规则'. yes. Could include maybe 'AI'? no.

Now let's think about possible typecheck issue importing ElementPlus in spec and using `global: { plugins: [ElementPlus] }`. Vue Test Utils mount typing accepts plugin array. fine.

Potential issue: `vi.mocked(listSuggestions)` when module mocked. Type imported `listSuggestions` is function. okay.

Potential issue: `mockedList.mockResolvedValue([suggestion()])` with `Suggestion` type. okay.

Potential issue: `actOnSuggestion` imported before `vi.mock`? Actually imports are hoisted, but ESM import statements at top after vi.mock: we have vi.mock then import. Good.

Potential issue: `vi.mock('../../api/suggestions', ...)` path from spec file located `components/suggestions/suggestions.spec.ts`. Existing path was `'../../api/suggestions'`, correct to apps/web/src/api/suggestions. `SuggestionsView.vue` imports `'../components/suggestions/SuggestionList.vue'` from views? Wait SuggestionsView in views imports `'../components/suggestions/SuggestionList.vue'`, correct. Good.

Potential issue: SuggestionCard imports `../../api/suggestions` from components/suggestions. correct.

Now, do we need update `SuggestionsView.spec.ts`? No, task only allowed notifications view spec and components notify. Suggestions spec allowed via components/suggestions/**. We include.

Now final answer.

But before final, maybe need consider deny file `apps/web/src/api/**` not touch. Good.

Need no package changes.

Now let's compose JSON:
```json
{
  "status": "DONE",
  "files": [
    "apps/web/src/views/SuggestionsView.vue",
    "apps/web/src/components/suggestions/SuggestionList.vue",
    "apps/web/src/components/suggestions/SuggestionCard.vue",
    "apps/web/src/components/suggestions/suggestions.spec.ts",
    "apps/web/src/views/NotificationsView.vue",
    "apps/web/src/views/NotificationsView.spec.ts",
    "apps/web/src/components/notify/NotificationItem.vue",
    "apps/web/src/components/notify/NotificationItem.spec.ts"
  ],
  "needs": [],
  "concerns": [],
  "self_review": "按照 EP-13 规格迁移到 Element Plus；移除对本任务范围外 base 组件的引用；保留全部已有测试用例名与断言意图；未改 api/router/stores/layout/后端/package.json；无 window.prompt/confirm/alert；无硬编码色值。"
}
```
Concerns none maybe. But there is potential clock? no.

Need output files exactly. Let's craft each file content carefully.

**SuggestionsView.vue**

```
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import SuggestionList from '../components/suggestions/SuggestionList.vue';
import { ApiError } from '../api/client';
import { listSuggestions, type Suggestion } from '../api/suggestions';

const suggestions = ref<Suggestion[]>([]);
const loading = ref(true);
const error = ref('');

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作建议失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    suggestions.value = await listSuggestions();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="suggestions-view">
    <header class="suggestions-head">
      <h1>工作建议</h1>
      <p class="suggestions-subtitle">规则与 AI 生成的下一步行动建议</p>
    </header>

    <el-skeleton v-if="loading" :rows="3" animated />
    <div v-else-if="error" class="suggestions-state">
      <el-alert type="error" :closable="false" :title="error" />
      <el-button size="small" @click="load">重试</el-button>
    </div>
    <SuggestionList v-else :suggestions="suggestions" @acted="load" />
  </section>
</template>

<style scoped>
.suggestions-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.suggestions-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.suggestions-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.suggestions-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
</style>
```
Good. But no `Base` imports. `SuggestionList` imported. Fine.

**SuggestionList.vue**
```
<script setup lang="ts">
import { computed } from 'vue';
import SuggestionCard from './SuggestionCard.vue';
import type { Suggestion } from '../../api/suggestions';

const props = defineProps<{
  suggestions: Suggestion[];
}>();

const emit = defineEmits<{
  acted: [];
}>();

const RANK: Record<string, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };

const sorted = computed(() =>
  [...props.suggestions].sort(
    (left, right) => (RANK[left.priority] ?? 9) - (RANK[right.priority] ?? 9),
  ),
);
</script>

<template>
  <div class="suggestion-list">
    <el-empty v-if="suggestions.length === 0" description="暂无工作建议" />
    <SuggestionCard
      v-for="suggestion in sorted"
      :key="suggestion.id"
      :suggestion="suggestion"
      @acted="emit('acted')"
    />
  </div>
</template>

<style scoped>
.suggestion-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
```
Good. Note `props` used in computed. `emit` in template. fine.

**SuggestionCard.vue**
```
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { actOnSuggestion, type Suggestion, type SuggestionAction } from '../../api/suggestions';

const props = defineProps<{
  suggestion: Suggestion;
}>();

const emit = defineEmits<{
  acted: [];
}>();

const router = useRouter();
const acting = ref(false);

const sourceLabel = computed(() =>
  props.suggestion.source === 'ai' ? 'AI' : '规则',
);

type TagType = 'primary' | 'success' | 'warning' | 'danger' | 'info';

const priorityTagType = computed<TagType>(() => {
  switch (props.suggestion.priority) {
    case 'P0':
      return 'danger';
    case 'P1':
      return 'warning';
    case 'P2':
      return 'primary';
    default:
      return 'info';
  }
});

const confidenceText = computed(
  () => `${Math.round(props.suggestion.confidence * 100)}%`,
);

const canIgnore = computed(
  () =>
    props.suggestion.priority === 'P2' || props.suggestion.priority === 'P3',
);

async function act(action: SuggestionAction): Promise<void> {
  if (acting.value) return;
  acting.value = true;
  try {
    await actOnSuggestion(props.suggestion.id, action);
    if (action === 'goto' && props.suggestion.link) {
      await router.push(props.suggestion.link);
    }
    emit('acted');
  } finally {
    acting.value = false;
  }
}
</script>

<template>
  <el-card class="suggestion-card" shadow="never">
    <div class="suggestion-head">
      <el-tag size="small" type="info">{{ sourceLabel }}</el-tag>
      <span class="suggestion-rule">{{ suggestion.ruleCode }}</span>
      <el-tag size="small" :type="priorityTagType">{{ suggestion.priority }}</el-tag>
      <span class="suggestion-confidence">置信度 {{ confidenceText }}</span>
    </div>
    <h3 class="suggestion-title">{{ suggestion.title }}</h3>
    <p class="suggestion-detail">{{ suggestion.detail }}</p>
    <p class="suggestion-points">预计补分 {{ suggestion.expectedPoints }}</p>
    <div class="suggestion-actions">
      <el-button
        type="primary"
        size="small"
        :loading="acting"
        @click="act('goto')"
      >
        去处理
      </el-button>
      <el-button
        size="small"
        :disabled="acting"
        @click="act('later')"
      >
        稍后
      </el-button>
      <el-button
        size="small"
        :disabled="acting"
        @click="act('snooze_week')"
      >
        本周不再提示
      </el-button>
      <el-button
        v-if="canIgnore"
        size="small"
        :disabled="acting"
        @click="act('ignore')"
      >
        忽略
      </el-button>
    </div>
  </el-card>
</template>

<style scoped>
.suggestion-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.suggestion-card :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 13px;
}

.suggestion-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.suggestion-rule,
.suggestion-confidence {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.suggestion-title {
  font-size: 13px;
  font-weight: 600;
}

.suggestion-detail {
  font-size: 11.5px;
  color: var(--fg-2);
  line-height: 1.6;
}

.suggestion-points {
  font-size: 10.5px;
  color: var(--muted);
}

.suggestion-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 3px;
}
</style>
```
Potential issue: `el-tag type="info"` valid. `TagType` included success though not used type maybe fine. Need no unused type? `TagType` used in computed type annotation. good.

**suggestions.spec.ts**:
Need full.

Let's write:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/suggestions', () => ({
  listSuggestions: vi.fn(),
  actOnSuggestion: vi.fn(),
}));

import SuggestionsView from '../../views/SuggestionsView.vue';
import { actOnSuggestion, listSuggestions } from '../../api/suggestions';
import type { Suggestion } from '../../api/suggestions';

const mockedList = vi.mocked(listSuggestions);
const mockedAct = vi.mocked(actOnSuggestion);

function suggestion(overrides: Partial<Suggestion> = {}): Suggestion {
  return {
    id: 'sug-1',
    source: 'rule',
    ruleCode: 'R1',
    title: '补 A 完成率',
    detail: 'A 完成率低于目标',
    confidence: 0.85,
    priority: 'P0',
    expectedPoints: 5,
    createdAt: '2026-12-14T00:00:00Z',
    link: '/my-work',
    ...overrides,
  };
}

function mountView() {
  return mount(SuggestionsView, {
    global: { plugins: [ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().trim() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue([suggestion()]);
  mockedAct.mockResolvedValue(undefined);
});

describe('suggestions page', () => {
  it('renders source tag and rule code', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('规则');
    expect(wrapper.text()).toContain('R1');
  });

  it('shows confidence as percentage', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('85%');
  });

  it('P0/P1 has no ignore button', async () => {
    mockedList.mockResolvedValue([suggestion({ priority: 'P1' })]);
    const wrapper = mountView();
    await flushPromises();
    expect(buttonByText(wrapper, '忽略')).toBeUndefined();
  });

  it('P2/P3 shows ignore button', async () => {
    mockedList.mockResolvedValue([suggestion({ priority: 'P2' })]);
    const wrapper = mountView();
    await flushPromises();
    expect(buttonByText(wrapper, '忽略')).toBeDefined();
  });

  it('click goto calls action and navigates', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '去处理')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'goto');
    expect(pushMock).toHaveBeenCalledWith('/my-work');
  });

  it('click later calls action', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '稍后')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'later');
  });

  it('click snooze week calls action', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '本周不再提示')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'snooze_week');
  });

  it('empty list shows empty state', async () => {
    mockedList.mockResolvedValue([]);
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('暂无工作建议');
  });

  it('error state shows retry', async () => {
    mockedList.mockRejectedValueOnce(new Error('boom'));
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('加载工作建议失败');

    mockedList.mockResolvedValue([suggestion()]);
    await buttonByText(wrapper, '重试')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('补 A 完成率');
  });
});
```
Potential issue `vi.mocked(actOnSuggestion)` because `actOnSuggestion` is imported after mock; okay.

**NotificationsView.vue** full:
Need line `unreadCount` etc.

Let's write:
```
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import NotificationItem from '../components/notify/NotificationItem.vue';
import { ApiError } from '../api/client';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem as NotificationRow,
} from '../api/notifications';

const router = useRouter();

const items = ref<NotificationRow[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const unreadCount = ref(0);
const loading = ref(true);
const error = ref('');
const marking = ref(false);

let timer: ReturnType<typeof setInterval> | null = null;

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载消息失败，请稍后重试';
}

async function loadList(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listNotifications({
      page: page.value,
      pageSize: pageSize.value,
    });
    items.value = response.items;
    total.value = response.total;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function refreshUnread(): Promise<void> {
  try {
    const response = await getUnreadCount();
    unreadCount.value = response.count;
  } catch {
    // 轮询失败静默处理，避免打断阅读。
  }
}

async function handleRead(id: string): Promise<void> {
  const target = items.value.find((item) => item.id === id);
  if (!target || target.readAt !== null) {
    return;
  }
  marking.value = true;
  try {
    await markNotificationRead(id);
    target.readAt = new Date().toISOString();
    unreadCount.value = Math.max(0, unreadCount.value - 1);
    if (target.link) {
      await router.push(target.link);
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    marking.value = false;
  }
}

async function handleReadAll(): Promise<void> {
  if (unreadCount.value === 0 || marking.value) return;
  marking.value = true;
  try {
    await markAllNotificationsRead();
    const now = new Date().toISOString();
    items.value = items.value.map((item) => (item.readAt ? item : { ...item, readAt: now }));
    unreadCount.value = 0;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    marking.value = false;
  }
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await loadList();
}

onMounted(async () => {
  await Promise.all([loadList(), refreshUnread()]);
  timer = setInterval(() => {
    void refreshUnread();
  }, 30000);
});

onUnmounted(() => {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
});
</script>

<template>
  <section class="notifications-view">
    <header class="notifications-head">
      <div>
        <h1>消息中心</h1>
        <p class="notifications-subtitle">未读 {{ unreadCount }} 条</p>
      </div>
      <el-button
        size="small"
        :disabled="unreadCount === 0 || marking"
        :loading="marking"
        @click="handleReadAll"
      >
        全部已读
      </el-button>
    </header>

    <el-skeleton v-if="loading" :rows="5" animated />
    <div v-else-if="error" class="notifications-state">
      <el-alert type="error" :closable="false" :title="error" />
      <el-button size="small" @click="loadList">重试</el-button>
    </div>
    <el-empty v-else-if="items.length === 0" description="暂无消息" />

    <template v-else>
      <div class="notifications-list">
        <NotificationItem
          v-for="item in items"
          :key="item.id"
          :notification="item"
          @read="handleRead"
        />
      </div>

      <el-pagination
        :current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="prev, pager, next"
        @current-change="handlePageChange"
      />
    </template>
  </section>
</template>

<style scoped>
.notifications-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.notifications-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.notifications-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.notifications-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.notifications-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.notifications-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
</style>
```
Need no `Base` imports. Good.

**NotificationsView.spec.ts** full:
Let's write:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock('../api/notifications', () => ({
  listNotifications: vi.fn(),
  getUnreadCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

import NotificationsView from './NotificationsView.vue';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import type { NotificationItem } from '../api/notifications';

const mockedList = vi.mocked(listNotifications);
const mockedUnread = vi.mocked(getUnreadCount);
const mockedRead = vi.mocked(markNotificationRead);
const mockedReadAll = vi.mocked(markAllNotificationsRead);

const ITEMS: NotificationItem[] = [
  {
    id: '1',
    event: 'evidence.reminder',
    title: '证据提交提醒',
    body: '任务 A 证据即将截止',
    link: '/tasks/1',
    readAt: null,
    createdAt: '2026-12-13T02:00:00Z',
  },
  {
    id: '2',
    event: 'cycle.timeout',
    title: '周期变更待审批',
    body: '申请已超时',
    link: null,
    readAt: null,
    createdAt: '2026-12-12T02:00:00Z',
  },
];

function mountView() {
  return mount(NotificationsView, {
    global: { plugins: [ElementPlus] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({ items: ITEMS, page: 1, pageSize: 20, total: 2 });
  mockedUnread.mockResolvedValue({ count: 2 });
  mockedRead.mockResolvedValue(undefined);
  mockedReadAll.mockResolvedValue(undefined);
});

describe('notifications', () => {
  it('渲染列表、点击已读、全部已读、空态与轮询', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('证据提交提醒');
    expect(wrapper.text()).toContain('周期变更待审批');
    expect(wrapper.findAll('.notification-item--unread')).toHaveLength(2);

    await wrapper.find('.notification-item').trigger('click');
    await flushPromises();
    expect(mockedRead).toHaveBeenCalledWith('1');
    expect(mockedUnread).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/tasks/1');

    await wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '全部已读')
      ?.trigger('click');
    await flushPromises();
    expect(mockedReadAll).toHaveBeenCalled();
    expect(wrapper.text()).toContain('未读 0 条');

    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView();
    await flushPromises();
    expect(empty.text()).toContain('暂无消息');

    wrapper.unmount();
    empty.unmount();
  });

  it('每 30 秒刷新未读计数', async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mountView();
      await vi.advanceTimersByTimeAsync(0);
      expect(mockedUnread).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(30000);
      expect(mockedUnread).toHaveBeenCalledTimes(2);
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });
});
```
Potential issue: first test after `wrapper.unmount` and `empty.unmount`, the `empty` wrapper still has interval? `empty.unmount` clears. Good.

Potential issue: In first test after `wrapper.find('.notification-item').trigger('click')`, `handleRead` calls `router.push` because link `/tasks/1`, then `marking` false in finally. But `router.push` async mock returns undefined. Fine. Then `flushPromises`.

Potential issue: `expect(mockedUnread).toHaveBeenCalledTimes(1)` after click: initial mount called `refreshUnread` one time. `handleRead` doesn't call. good.

**NotificationItem.vue** full:
```
<script setup lang="ts">
import { computed } from 'vue';
import type { NotificationItem } from '../../api/notifications';

const props = defineProps<{
  notification: NotificationItem;
}>();

const emit = defineEmits<{
  read: [id: string];
}>();

const unread = computed(() => props.notification.readAt === null);

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function handleClick(): void {
  emit('read', props.notification.id);
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    handleClick();
  }
}
</script>

<template>
  <el-card
    class="notification-item"
    :class="{ 'notification-item--unread': unread }"
    shadow="never"
    role="button"
    tabindex="0"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <span v-if="unread" class="notification-dot" aria-label="未读"></span>
    <span class="notification-content">
      <span class="notification-title">{{ notification.title }}</span>
      <span class="notification-body">{{ notification.body }}</span>
      <span class="notification-time">{{ formatTime(notification.createdAt) }}</span>
    </span>
  </el-card>
</template>

<style scoped>
.notification-item {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease);
}

.notification-item:hover {
  border-color: var(--accent-border);
}

.notification-item--unread {
  background: var(--accent-soft);
}

.notification-item:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.notification-item :deep(.el-card__body) {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
}

.notification-dot {
  width: 7px;
  height: 7px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.notification-content {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.notification-title {
  font-size: 11.5px;
  font-weight: 550;
  color: var(--fg);
}

.notification-item--unread .notification-title {
  font-weight: 700;
}

.notification-body {
  font-size: 11px;
  color: var(--muted);
}

.notification-time {
  font-size: 10px;
  color: var(--faint);
}
</style>
```
Potential issue: `outline: 2px solid var(--accent);` no hardcoded color. Good.

**NotificationItem.spec.ts** full:
```
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import NotificationItem from './NotificationItem.vue';
import type { NotificationItem as NotificationRow } from '../../api/notifications';

const item: NotificationRow = {
  id: '9',
  event: 'evidence.reminder',
  title: '证据提醒',
  body: '请尽快提交证据',
  link: null,
  readAt: null,
  createdAt: '2026-12-13T02:00:00Z',
};

function mountItem(props: { notification: NotificationRow }) {
  return mount(NotificationItem, {
    props,
    global: { plugins: [ElementPlus] },
  });
}

describe('NotificationItem', () => {
  it('未读样式与点击 emit read', async () => {
    const wrapper = mountItem({ notification: item });
    expect(wrapper.classes()).toContain('notification-item--unread');
    expect(wrapper.find('.notification-dot').exists()).toBe(true);
    expect(wrapper.text()).toContain('证据提醒');
    expect(wrapper.text()).toContain('2026-12-13 10:00');

    await wrapper.find('.notification-item').trigger('click');
    expect(wrapper.emitted('read')?.[0]).toEqual(['9']);
  });

  it('已读不显示未读标记', () => {
    const wrapper = mountItem({
      notification: { ...item, readAt: '2026-12-13T03:00:00Z' },
    });
    expect(wrapper.classes()).not.toContain('notification-item--unread');
    expect(wrapper.find('.notification-dot').exists()).toBe(false);
  });
});
```
Good. Note using `wrapper.emitted('read')?.[0]` type maybe `unknown[]`, compare. fine.

Now, any issue with import order and vi.mock? In NotificationsView.spec, `ElementPlus` imported before vi.mock. fine.

Need ensure no trailing spaces? not critical.

Potential issue with `global.plugins: [ElementPlus]` in tests but `ElementPlus` is default export? Yes.

Now, let's think about `el-tag` `type="info"` and `:type="priorityTagType"` could render class. Good.

Potential issue with Vue template attribute `:type` on el-tag and `type="info"` static? fine.

Potential issue: `el-card` with `role="button"` and `tabindex="0"` might not pass `tabindex` to DOM due to attr inheritance to child component root? Vue will merge. fine.

Now, check root AGENTS says no external HTTP in pages; no.

Now final answer must be exact. Need not include thinking. We can provide JSON then file blocks.

Let's ensure file paths are relative repository root. yes.

Potential issue: `SuggestionsView.vue` uses `<el-button>` but no ElementPlus import; globally registered in main.ts, but during tests mount with plugin. Good.

Now one more subtlety: In `SuggestionsView.vue`, `error` state is `<div v-else-if="error" ...>`, but if `loading` false, `error` empty, and suggestions length 0, `SuggestionList` handles empty. Good.

**Potential issue with `el-alert` when error string empty maybe not rendered. fine.

**Potential issue with `Intl.DateTimeFormat` formatToParts in jsdom Node? Node supports. Good.

Now maybe typecheck complains in SuggestionCard `type TagType` includes `success` but not all element-plus `type` values? It is okay but el-tag `type` accepts `success | info | warning | danger | primary` maybe all. We include all. Fine.

Potential issue: `ElTag` type prop maybe expects `EpPropMergeType<(StringConstructor), "primary" | "success" | ... , unknown>`; our computed `TagType` assignable. Good.

Potential issue: `type` on el-button not specified for secondary buttons; default. Good.

Potential issue: In `NotificationsView.vue` `pageSize` is `Ref<number>`, template `:page-size="pageSize"` unwrapped to number. fine.

Now, maybe we need import `onBeforeUnmount`? Existing used onUnmounted. Good.

Now final output.

Double-check exact JSON meta. Need `needs` empty array. `concerns` maybe none. `self_review` string.

Let's produce final answer with file blocks.

</details>

{"status":"DONE","files":["apps/web/src/views/SuggestionsView.vue","apps/web/src/components/suggestions/SuggestionList.vue","apps/web/src/components/suggestions/SuggestionCard.vue","apps/web/src/components/suggestions/suggestions.spec.ts","apps/web/src/views/NotificationsView.vue","apps/web/src/views/NotificationsView.spec.ts","apps/web/src/components/notify/NotificationItem.vue","apps/web/src/components/notify/NotificationItem.spec.ts"],"needs":[],"concerns":[],"self_review":"已按 EP-13 规格迁移到 Element Plus；建议页与消息中心不再引用 base 手写组件；加载、错误、空态分别使用 el-skeleton、el-alert+el-button、el-empty；分页使用 el-pagination；所有测试用例名与断言意图保留，mount 时注入 ElementPlus；未修改 api/router/stores/layout/后端/package.json；未使用 window.prompt/confirm/alert；未出现硬编码色值。"}
<<<FILE path="apps/web/src/views/SuggestionsView.vue">>>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import SuggestionList from '../components/suggestions/SuggestionList.vue';
import { ApiError } from '../api/client';
import { listSuggestions, type Suggestion } from '../api/suggestions';

const suggestions = ref<Suggestion[]>([]);
const loading = ref(true);
const error = ref('');

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作建议失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    suggestions.value = await listSuggestions();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="suggestions-view">
    <header class="suggestions-head">
      <h1>工作建议</h1>
      <p class="suggestions-subtitle">规则与 AI 生成的下一步行动建议</p>
    </header>

    <el-skeleton v-if="loading" :rows="3" animated />
    <div v-else-if="error" class="suggestions-state">
      <el-alert type="error" :closable="false" :title="error" />
      <el-button size="small" @click="load">重试</el-button>
    </div>
    <SuggestionList v-else :suggestions="suggestions" @acted="load" />
  </section>
</template>

<style scoped>
.suggestions-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.suggestions-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.suggestions-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.suggestions-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/suggestions/SuggestionList.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import SuggestionCard from './SuggestionCard.vue';
import type { Suggestion } from '../../api/suggestions';

const props = defineProps<{
  suggestions: Suggestion[];
}>();

const emit = defineEmits<{
  acted: [];
}>();

const RANK: Record<string, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };

const sorted = computed(() =>
  [...props.suggestions].sort(
    (left, right) => (RANK[left.priority] ?? 9) - (RANK[right.priority] ?? 9),
  ),
);
</script>

<template>
  <div class="suggestion-list">
    <el-empty v-if="suggestions.length === 0" description="暂无工作建议" />
    <SuggestionCard
      v-for="suggestion in sorted"
      :key="suggestion.id"
      :suggestion="suggestion"
      @acted="emit('acted')"
    />
  </div>
</template>

<style scoped>
.suggestion-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/suggestions/SuggestionCard.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { actOnSuggestion, type Suggestion, type SuggestionAction } from '../../api/suggestions';

const props = defineProps<{
  suggestion: Suggestion;
}>();

const emit = defineEmits<{
  acted: [];
}>();

const router = useRouter();
const acting = ref(false);

const sourceLabel = computed(() =>
  props.suggestion.source === 'ai' ? 'AI' : '规则',
);

type TagType = 'primary' | 'success' | 'warning' | 'danger' | 'info';

const priorityTagType = computed<TagType>(() => {
  switch (props.suggestion.priority) {
    case 'P0':
      return 'danger';
    case 'P1':
      return 'warning';
    case 'P2':
      return 'primary';
    default:
      return 'info';
  }
});

const confidenceText = computed(
  () => `${Math.round(props.suggestion.confidence * 100)}%`,
);

const canIgnore = computed(
  () =>
    props.suggestion.priority === 'P2' || props.suggestion.priority === 'P3',
);

async function act(action: SuggestionAction): Promise<void> {
  if (acting.value) return;
  acting.value = true;
  try {
    await actOnSuggestion(props.suggestion.id, action);
    if (action === 'goto' && props.suggestion.link) {
      await router.push(props.suggestion.link);
    }
    emit('acted');
  } finally {
    acting.value = false;
  }
}
</script>

<template>
  <el-card class="suggestion-card" shadow="never">
    <div class="suggestion-head">
      <el-tag size="small" type="info">{{ sourceLabel }}</el-tag>
      <span class="suggestion-rule">{{ suggestion.ruleCode }}</span>
      <el-tag size="small" :type="priorityTagType">{{ suggestion.priority }}</el-tag>
      <span class="suggestion-confidence">置信度 {{ confidenceText }}</span>
    </div>
    <h3 class="suggestion-title">{{ suggestion.title }}</h3>
    <p class="suggestion-detail">{{ suggestion.detail }}</p>
    <p class="suggestion-points">预计补分 {{ suggestion.expectedPoints }}</p>
    <div class="suggestion-actions">
      <el-button
        type="primary"
        size="small"
        :loading="acting"
        @click="act('goto')"
      >
        去处理
      </el-button>
      <el-button
        size="small"
        :disabled="acting"
        @click="act('later')"
      >
        稍后
      </el-button>
      <el-button
        size="small"
        :disabled="acting"
        @click="act('snooze_week')"
      >
        本周不再提示
      </el-button>
      <el-button
        v-if="canIgnore"
        size="small"
        :disabled="acting"
        @click="act('ignore')"
      >
        忽略
      </el-button>
    </div>
  </el-card>
</template>

<style scoped>
.suggestion-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.suggestion-card :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 13px;
}

.suggestion-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.suggestion-rule,
.suggestion-confidence {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.suggestion-title {
  font-size: 13px;
  font-weight: 600;
}

.suggestion-detail {
  font-size: 11.5px;
  color: var(--fg-2);
  line-height: 1.6;
}

.suggestion-points {
  font-size: 10.5px;
  color: var(--muted);
}

.suggestion-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 3px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/suggestions/suggestions.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/suggestions', () => ({
  listSuggestions: vi.fn(),
  actOnSuggestion: vi.fn(),
}));

import SuggestionsView from '../../views/SuggestionsView.vue';
import { actOnSuggestion, listSuggestions } from '../../api/suggestions';
import type { Suggestion } from '../../api/suggestions';

const mockedList = vi.mocked(listSuggestions);
const mockedAct = vi.mocked(actOnSuggestion);

function suggestion(overrides: Partial<Suggestion> = {}): Suggestion {
  return {
    id: 'sug-1',
    source: 'rule',
    ruleCode: 'R1',
    title: '补 A 完成率',
    detail: 'A 完成率低于目标',
    confidence: 0.85,
    priority: 'P0',
    expectedPoints: 5,
    createdAt: '2026-12-14T00:00:00Z',
    link: '/my-work',
    ...overrides,
  };
}

function mountView() {
  return mount(SuggestionsView, {
    global: { plugins: [ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().trim() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue([suggestion()]);
  mockedAct.mockResolvedValue(undefined);
});

describe('suggestions page', () => {
  it('renders source tag and rule code', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('规则');
    expect(wrapper.text()).toContain('R1');
  });

  it('shows confidence as percentage', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('85%');
  });

  it('P0/P1 has no ignore button', async () => {
    mockedList.mockResolvedValue([suggestion({ priority: 'P1' })]);
    const wrapper = mountView();
    await flushPromises();
    expect(buttonByText(wrapper, '忽略')).toBeUndefined();
  });

  it('P2/P3 shows ignore button', async () => {
    mockedList.mockResolvedValue([suggestion({ priority: 'P2' })]);
    const wrapper = mountView();
    await flushPromises();
    expect(buttonByText(wrapper, '忽略')).toBeDefined();
  });

  it('click goto calls action and navigates', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '去处理')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'goto');
    expect(pushMock).toHaveBeenCalledWith('/my-work');
  });

  it('click later calls action', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '稍后')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'later');
  });

  it('click snooze week calls action', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '本周不再提示')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'snooze_week');
  });

  it('empty list shows empty state', async () => {
    mockedList.mockResolvedValue([]);
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('暂无工作建议');
  });

  it('error state shows retry', async () => {
    mockedList.mockRejectedValueOnce(new Error('boom'));
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('加载工作建议失败');

    mockedList.mockResolvedValue([suggestion()]);
    await buttonByText(wrapper, '重试')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('补 A 完成率');
  });
});
<<<END>>>
<<<FILE path="apps/web/src/views/NotificationsView.vue">>>
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import NotificationItem from '../components/notify/NotificationItem.vue';
import { ApiError } from '../api/client';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem as NotificationRow,
} from '../api/notifications';

const router = useRouter();

const items = ref<NotificationRow[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const unreadCount = ref(0);
const loading = ref(true);
const error = ref('');
const marking = ref(false);

let timer: ReturnType<typeof setInterval> | null = null;

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载消息失败，请稍后重试';
}

async function loadList(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listNotifications({
      page: page.value,
      pageSize: pageSize.value,
    });
    items.value = response.items;
    total.value = response.total;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function refreshUnread(): Promise<void> {
  try {
    const response = await getUnreadCount();
    unreadCount.value = response.count;
  } catch {
    // 轮询失败静默处理，避免打断阅读。
  }
}

async function handleRead(id: string): Promise<void> {
  const target = items.value.find((item) => item.id === id);
  if (!target || target.readAt !== null) {
    return;
  }
  marking.value = true;
  try {
    await markNotificationRead(id);
    target.readAt = new Date().toISOString();
    unreadCount.value = Math.max(0, unreadCount.value - 1);
    if (target.link) {
      await router.push(target.link);
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    marking.value = false;
  }
}

async function handleReadAll(): Promise<void> {
  if (unreadCount.value === 0 || marking.value) return;
  marking.value = true;
  try {
    await markAllNotificationsRead();
    const now = new Date().toISOString();
    items.value = items.value.map((item) => (item.readAt ? item : { ...item, readAt: now }));
    unreadCount.value = 0;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    marking.value = false;
  }
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await loadList();
}

onMounted(async () => {
  await Promise.all([loadList(), refreshUnread()]);
  timer = setInterval(() => {
    void refreshUnread();
  }, 30000);
});

onUnmounted(() => {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
});
</script>

<template>
  <section class="notifications-view">
    <header class="notifications-head">
      <div>
        <h1>消息中心</h1>
        <p class="notifications-subtitle">未读 {{ unreadCount }} 条</p>
      </div>
      <el-button
        size="small"
        :disabled="unreadCount === 0 || marking"
        :loading="marking"
        @click="handleReadAll"
      >
        全部已读
      </el-button>
    </header>

    <el-skeleton v-if="loading" :rows="5" animated />
    <div v-else-if="error" class="notifications-state">
      <el-alert type="error" :closable="false" :title="error" />
      <el-button size="small" @click="loadList">重试</el-button>
    </div>
    <el-empty v-else-if="items.length === 0" description="暂无消息" />

    <template v-else>
      <div class="notifications-list">
        <NotificationItem
          v-for="item in items"
          :key="item.id"
          :notification="item"
          @read="handleRead"
        />
      </div>

      <el-pagination
        :current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="prev, pager, next"
        @current-change="handlePageChange"
      />
    </template>
  </section>
</template>

<style scoped>
.notifications-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.notifications-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.notifications-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.notifications-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.notifications-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.notifications-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/NotificationsView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock('../api/notifications', () => ({
  listNotifications: vi.fn(),
  getUnreadCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

import NotificationsView from './NotificationsView.vue';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import type { NotificationItem } from '../api/notifications';

const mockedList = vi.mocked(listNotifications);
const mockedUnread = vi.mocked(getUnreadCount);
const mockedRead = vi.mocked(markNotificationRead);
const mockedReadAll = vi.mocked(markAllNotificationsRead);

const ITEMS: NotificationItem[] = [
  {
    id: '1',
    event: 'evidence.reminder',
    title: '证据提交提醒',
    body: '任务 A 证据即将截止',
    link: '/tasks/1',
    readAt: null,
    createdAt: '2026-12-13T02:00:00Z',
  },
  {
    id: '2',
    event: 'cycle.timeout',
    title: '周期变更待审批',
    body: '申请已超时',
    link: null,
    readAt: null,
    createdAt: '2026-12-12T02:00:00Z',
  },
];

function mountView() {
  return mount(NotificationsView, {
    global: { plugins: [ElementPlus] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({ items: ITEMS, page: 1, pageSize: 20, total: 2 });
  mockedUnread.mockResolvedValue({ count: 2 });
  mockedRead.mockResolvedValue(undefined);
  mockedReadAll.mockResolvedValue(undefined);
});

describe('notifications', () => {
  it('渲染列表、点击已读、全部已读、空态与轮询', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('证据提交提醒');
    expect(wrapper.text()).toContain('周期变更待审批');
    expect(wrapper.findAll('.notification-item--unread')).toHaveLength(2);

    await wrapper.find('.notification-item').trigger('click');
    await flushPromises();
    expect(mockedRead).toHaveBeenCalledWith('1');
    expect(mockedUnread).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/tasks/1');

    await wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '全部已读')
      ?.trigger('click');
    await flushPromises();
    expect(mockedReadAll).toHaveBeenCalled();
    expect(wrapper.text()).toContain('未读 0 条');

    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView();
    await flushPromises();
    expect(empty.text()).toContain('暂无消息');

    wrapper.unmount();
    empty.unmount();
  });

  it('每 30 秒刷新未读计数', async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mountView();
      await vi.advanceTimersByTimeAsync(0);
      expect(mockedUnread).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(30000);
      expect(mockedUnread).toHaveBeenCalledTimes(2);
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/notify/NotificationItem.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { NotificationItem } from '../../api/notifications';

const props = defineProps<{
  notification: NotificationItem;
}>();

const emit = defineEmits<{
  read: [id: string];
}>();

const unread = computed(() => props.notification.readAt === null);

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function handleClick(): void {
  emit('read', props.notification.id);
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    handleClick();
  }
}
</script>

<template>
  <el-card
    class="notification-item"
    :class="{ 'notification-item--unread': unread }"
    shadow="never"
    role="button"
    tabindex="0"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <span v-if="unread" class="notification-dot" aria-label="未读"></span>
    <span class="notification-content">
      <span class="notification-title">{{ notification.title }}</span>
      <span class="notification-body">{{ notification.body }}</span>
      <span class="notification-time">{{ formatTime(notification.createdAt) }}</span>
    </span>
  </el-card>
</template>

<style scoped>
.notification-item {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease);
}

.notification-item:hover {
  border-color: var(--accent-border);
}

.notification-item--unread {
  background: var(--accent-soft);
}

.notification-item:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.notification-item :deep(.el-card__body) {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
}

.notification-dot {
  width: 7px;
  height: 7px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.notification-content {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.notification-title {
  font-size: 11.5px;
  font-weight: 550;
  color: var(--fg);
}

.notification-item--unread .notification-title {
  font-weight: 700;
}

.notification-body {
  font-size: 11px;
  color: var(--muted);
}

.notification-time {
  font-size: 10px;
  color: var(--faint);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/notify/NotificationItem.spec.ts">>>
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import NotificationItem from './NotificationItem.vue';
import type { NotificationItem as NotificationRow } from '../../api/notifications';

const item: NotificationRow = {
  id: '9',
  event: 'evidence.reminder',
  title: '证据提醒',
  body: '请尽快提交证据',
  link: null,
  readAt: null,
  createdAt: '2026-12-13T02:00:00Z',
};

function mountItem(props: { notification: NotificationRow }) {
  return mount(NotificationItem, {
    props,
    global: { plugins: [ElementPlus] },
  });
}

describe('NotificationItem', () => {
  it('未读样式与点击 emit read', async () => {
    const wrapper = mountItem({ notification: item });
    expect(wrapper.classes()).toContain('notification-item--unread');
    expect(wrapper.find('.notification-dot').exists()).toBe(true);
    expect(wrapper.text()).toContain('证据提醒');
    expect(wrapper.text()).toContain('2026-12-13 10:00');

    await wrapper.find('.notification-item').trigger('click');
    expect(wrapper.emitted('read')?.[0]).toEqual(['9']);
  });

  it('已读不显示未读标记', () => {
    const wrapper = mountItem({
      notification: { ...item, readAt: '2026-12-13T03:00:00Z' },
    });
    expect(wrapper.classes()).not.toContain('notification-item--unread');
    expect(wrapper.find('.notification-dot').exists()).toBe(false);
  });
});
<<<END>>>