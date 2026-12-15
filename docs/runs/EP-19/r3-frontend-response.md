# EP-19 第 3 轮 frontend 原始回复（2026-12-16 01:35:09 北京时间）

<details><summary>思考过程</summary>

We need respond to this task. We need inspect current files and previous review. We are asked to implement EP-19 modifications only in allowed files: InitView.vue, InitView.spec.ts, AiSettingsView.vue, AiSettingsView.spec.ts. Current worktree includes already migrated versions. Review has P0 typecheck errors in OrgUnitsView.vue, WorkTypesView.vue, WorkTypesView.spec.ts, not in our files? Those files are not allowed write. We need address? The task says only write allowed files. P0 says these are not in task allowed range, but check failed. We cannot modify them. However maybe those failures are pre-existing unrelated. We need not fix them, but the DoD wants all green. But can we modify only allowed files? We cannot. In output, we need maybe provide files unchanged? We need ensure our files pass. But typecheck still failing due to other files. We can't fix because outside range and hard rule. So status maybe NEEDS_CONTEXT? Or DONE_WITH_CONCERNS? We must output files. We should maybe just fix allowed files issue P1: providerOf/modelOf large assertions. P1 payload logic. Also maybe tests? Need output complete files. But typecheck errors outside our control remain. We need mention in concerns. But the instruction says previous audit errors must all be resolved. P0 outside scope, cannot modify. Maybe we can improve our files so typecheck of our files passes, but global typecheck still fails. Could we avoid causing those? They are pre-existing. We cannot resolve without write outside scope. Maybe status NEEDS_CONTEXT? We need think.

We need determine what changes to make. Current AiSettingsView.vue has `providerOf(row: unknown): AiProvider { return row as AiProvider; }` and `modelOf`. This is large assertion. Need use Element Plus table generic? But in template, we can avoid row type assertion by using `#default="{ row }"` and then directly treat row as unknown? In script setup, we can define functions that accept something narrower? Element Plus table slot row is `any` (from package) perhaps typed as `DefaultRow`? Actually ElTable in Element Plus types maybe `TableColumnCtx<T>` generic? The row in slot is `any`/DefaultRow. To avoid `any` and large assertion, we could not use functions with `unknown` assertion. The cleanest: use `el-table-column` `prop` for plain fields; for custom templates, destructure `row` but TypeScript will likely be `any` or `DefaultRow` depending on version. We cannot use `any`. In script, we can define row type and use `props`? But template with `#default="{ row }"` gives `row: any`. To avoid any, maybe use `v-slot="{ row }: { row: AiProvider }"`? The template compiler supports type annotation? In Vue SFC maybe you can annotate slot props? Let's consider. The rule says no any/@ts-ignore/large assertions. We can use `<template #default="scope">` and then `scope.row` maybe typed as any? Hmm.

Alternatively, define helper functions with `row: AiProvider` and use `@click="toggleProvider(row as AiProvider)"` is not ideal. Could use a type guard `function isAiProvider(row: unknown): row is AiProvider` and then in template? Can't assert in template easily.

Better approach in Vue 3 + Element Plus: use `el-table :data="providers"` and for columns requiring custom rendering, use `#default="{ row }"` but annotate slot destructuring? Vue SFC compiler may allow `#default="{ row }: { row: AiProvider }"`? I'm not sure; in template, slot props typing is possible via `let slotProps: { row: AiProvider }`? Actually you can write `#default="scope: { row: AiProvider }"`? The Vue template language supports `v-slot="{ row }: { row: AiProvider }"`? I think TypeScript in templates does not allow type annotations on destructured slot props. Maybe no.

Alternative: Use `el-table-column` custom template with `#default="{ row }"` and call `formatContext(modelOf(row).contextWindow)`. We could avoid modelOf by using `(row as AiModel).contextWindow`. That's still type assertion but smaller? Rule says no large assertions. Could use `{{ (row as AiModel).contextWindow }}`. This is a type assertion in template. Maybe acceptable? Probably not ideal.

Another approach: create computed arrays mapping models/providers to view models with formatted values? The table data can be transformed to rows that include fields directly, avoiding row typing. For provider table:
- `providerRows = computed(() => providers.value.map(p => ({...p, stateLabel: p.enabled ? '已启用':'未启用', stateTagType: ..., timeoutLabel: ..., enabledDisabled: ..., row: p }))`
But operations need original provider. We can use `row.provider`.
Then in templates, row is still `DefaultRow` or any but we can use `row.stateLabel` directly with `prop`? If we manually render, still row typing. But maybe use `el-table-column prop="name"` etc, and custom templates can use `scope.row` but TypeScript might infer from data? In Element Plus, `el-table` supports generic `ElTable<Row>`? Vue template can specify `el-table<AiProvider>`? But the task explicitly says "不要在模板标签名上写泛型" (Don't write generics on template tag names). So no `<el-table<AiProvider>`. So cannot.

Could restructure to avoid custom slot typing by not using table for custom operations? But spec requires el-table. We can use default slot `#default="{ row }"` and in methods accept `row: AiProvider` while in template call `toggleProvider(providerOf(row))`. The issue is `providerOf` from unknown. Instead define providerOf to accept `unknown` and use proper type guard/property narrowing without `as`? Could validate:
```
function toProvider(row: unknown): AiProvider {
  if (!row || typeof row !== 'object') throw...
  const candidate = row as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string' ...) throw...
  return { id: candidate.id, ... } 
}
```
This is still a type assertion of object to Record, maybe acceptable. But overkill. Could use zod? Not dependency.

Maybe use type predicate `function isProvider(row: unknown): row is AiProvider` and in template call `providerOf(row)` but still providerOf returns AiProvider with `as`? Could do:
```
function providerOf(row: unknown): AiProvider {
  if (!isAiProvider(row)) {
    return { ...defaults } // no
  }
  return row;
}
```
Need fallback. Not good.

Maybe define functions with `row: Record<string, unknown>` and return specific field:
```
function providerEnabled(row: unknown): boolean {
  return typeof row === 'object' && row !== null && 'enabled' in row && row.enabled === true
}
function providerId(row: unknown): string { ... }
```
Then in template use `providerEnabled(row)` and `providerId(row)`. This avoids `as`. We can also use separate columns with prop. Let's evaluate template:
- name: prop="name"
- status: need enabled. Could use `#default="{ row }"` and `{{ providerEnabled(row) ? '已启用':'未启用' }}`. That's fine.
- protocol: prop
- baseUrl: prop with show-overflow-tooltip
- apiKey: prop
- timeout: need template maybe `{{ providerTimeout(row) }}ms` with function accepting unknown and checking number.
- retries prop.
- operations: need row for functions. For click handlers, we can pass `row` to functions expecting `unknown`? `openEdit` expects AiProvider. Could change openEdit to accept `AiProvider` but we need get provider from row. We can call `openEdit(toProvider(row))` and `toggleProvider(toProvider(row))`? That still uses conversion. Alternatively change handlers to accept `unknown` and inside validate/narrow:
```
function openEdit(row: unknown): void {
  const provider = normalizeProvider(row);
  if (!provider) return;
  ...
}
```
Where normalize uses type guard and maybe throws if invalid. This separates. But click passes row. Template: `@click="openEdit(row)"`; function signature `openEdit(row: unknown)`, then narrow with type predicate:
```
function isProvider(row: unknown): row is AiProvider {
  return typeof row === 'object' && row !== null && 'id' in row && ...
}
function openEdit(row: unknown): void {
  if (!isProvider(row)) return;
  editing.value = row;
  ...
}
```
Then no type assertion. For `toggleProvider` also accept unknown. For `runTest` accept unknown. For form? Fine.

Could use `unknown` parameter and type guard. No `as`. That resolves P1. But type guard may flag unknown property? We'll implement.

For model table: context window custom slot. Could define `formatModelContext(row: unknown): string` with type guard:
```
function isModel(row: unknown): row is AiModel { ... }
function formatContext(row: unknown): string {
  if (!isModel(row)) return '';
  return formatContextValue(row.contextWindow);
}
```
Then template `{{ formatContext(row) }}`. Avoid modelOf.

But the current `form` uses `timeoutMs` as string for el-input type number. Element Plus `el-input` with `type="number"` v-model string works? Current tests set input.value to '15000' and dispatch input; Vue v-model on input type number might set value as string? In our form reactive `timeoutMs: '30000'`, when user inputs, v-model updates string. `Number(form.timeoutMs)` in payload. Works. However Element Plus input type number may display with browser spinner; okay. Could use `el-input-number` but spec says either. Keep.

P1 payload issue: current logic `...(form.apiKey ? { apiKey: form.apiKey } : {})`. For editing, if user leaves blank, no apiKey; if enters value, includes. Good. Reviewer concerned "可能导致编辑时未修改 API Key 也提交空字符串或覆盖原值" but actually if blank, no apiKey. If user types something, intentionally updates key. That's expected. Maybe they want confirm? Not necessary. We can make explicit:
```
const payload: AiProviderInput = { name: ..., protocol: ..., baseUrl: ..., timeoutMs: ..., retries: ... };
if (form.apiKey.trim()) {
  payload.apiKey = form.apiKey.trim();
}
if (editing.value && !payload.apiKey) { /* no apiKey */ }
```
This is clear. We can import type AiProviderInput. Need check API type export includes AiProviderInput in signature list. Yes. We'll import type AiProviderInput.

Could also ensure `apiKey` trim? The current `form.apiKey` may have spaces; we can use `form.apiKey.trim()`. But tests set `'sk-secret'` no spaces. Good.

Now need consider P0 errors outside. We cannot modify. The output meta status? The task says previous audit errors must be resolved. We can't resolve P0 because not in scope. Should we return NEEDS_CONTEXT? The format says "不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT." Here we know the errors are outside our allowed range; we cannot fix them. We can still provide our files and set status DONE_WITH_CONCERNS, with concerns listing P0 remain and require task scope expansion. But the evaluator might expect DONE? The instructions for this round may compare only our files? Actually review might run lint/typecheck/test/build globally; P0 errors will persist. We can't fix. Could we somehow make typecheck pass by changing our files to affect TypeScript resolution? No. Those errors are in other files. Could be caused by global vue-tsc and maybe Element Plus table slot types. Our files may not influence. So global typecheck fails. Since the task demands all green and P0 says must resolve. We cannot. We should return NEEDS_CONTEXT, needing write access to those files? But output format requires files; if NEEDS_CONTEXT, maybe no files? It says list needs. But we still could output files? Hmm. We need decide.

The previous round likely was our own response with files identical to current. Review asked to fix P1 and P0 outside. Now we need output revised allowed files and maybe status NEEDS_CONTEXT regarding P0. But if we output files and status DONE_WITH_CONCERNS, reviewer may continue. P0 remains. Could we use `BLOCKED`? The statuses include BLOCKED. Maybe `BLOCKED` would indicate cannot proceed due to P0 outside scope. But then no files? The system may require files. We should give files with fixes and status DONE_WITH_CONCERNS? Let's examine: P0 says "Apps/web/src/views/settings/OrgUnitsView.vue: typecheck 失败... 若为既有问题，需在任务卡中扩大允许范围或由总管单独修复". So as frontend agent, we cannot fix. We should report BLOCKED? But the task says "只做本任务；只写允许范围内的文件". It doesn't allow widening. Could return NEEDS_CONTEXT with need those files. But NEEDS_CONTEXT is for missing context. Here not missing context but scope. The meta `needs` can list required file paths; maybe list the out-of-scope files needing fixes. Hmm.

Maybe best: status `DONE_WITH_CONCERNS`, files with our allowed fixes, concerns include P0 unresolved due to out-of-scope typecheck/test failures, cannot satisfy D2. But output required files. That might be acceptable. The reviewer may still fail global checks, but our response's self_review can note blockers. However the instruction "上一轮审核意见与检查报错（必须全部解决）" and "P0 ... 该文件不在本任务允许写入范围内，但检查失败导致 D2 未满足。 → 确认该错误是否由本任务引入...". Since we cannot expand, returning DONE_WITH_CONCERNS may not satisfy. Maybe we could include fixes in our files that magically fix WorkTypesView/OrgUnitsView? No.

Could we maybe argue those errors are caused by our files? The typecheck errors are in WorkTypesView.vue and OrgUnitsView.vue, not ours. But they might be pre-existing and not our fault. The task's allowed range only our files. However perhaps the previous assistant modified these files earlier? They are not in allowed range now but maybe they were modified in earlier migration tasks, not EP-19. The error has existed before this task. The review says "该文件不在本任务允许写入范围内，但检查失败导致 D2 未满足". They know. They ask to confirm root cause and fix or adjust task range. We as agent cannot adjust task range. So we should probably return `NEEDS_CONTEXT` indicating need write permission to these files or task range expansion. The format says `needs`: ["NEEDS_CONTEXT 时需要的文件路径"]. Could list `apps/web/src/views/settings/OrgUnitsView.vue`, `WorkTypesView.vue`, `WorkTypesView.spec.ts`. But are we allowed to set NEEDS_CONTEXT and not output files? The instruction says "缺信息且无法合理假设时返回 NEEDS_CONTEXT." We lack authorization, but maybe not missing info. There is no explicit BLOCKED required. Could set `BLOCKED` with needs? The status enum includes BLOCKED but no "needs required". Hmm.

Given system likely expects file outputs to judge. If we return NEEDS_CONTEXT, it might abort and not apply files. But our job is to produce files, review may see no change. The task says "你上一轮写入...在此基础上修改". We should output revised files. So I think we should output our files with P1 fixes and set status `DONE_WITH_CONCERNS` (or `BLOCKED`?) while explicitly stating P0 cannot be resolved within allowed range. The meta's `needs` can list out-of-scope files if `NEEDS_CONTEXT`, but status DONE_WITH_CONCERNS doesn't require. We can put in concerns.

But "必须全部解决" maybe evaluator expects us not to ignore P0. Could we include a note that these are pre-existing and not caused by this task; no modifications made. This is the best possible.

Let's focus on making allowed files better. Also need ensure no `v-html` etc in our outputs (none). The scan flags docs/runs prompt/response; not our files. We can't control.

Need maybe adjust tests? There are existing tests. We should not delete. But we can improve type annotations? The current tests are okay. Do they need modifications? The P1 is in Vue component only. We could leave specs. But maybe must add tests for the new type guard? Not necessary. Could keep tests exactly. But we may need adjust because we change function signatures openEdit/toggleProvider/runTest to accept `unknown`. Tests call via button events, not direct functions; no issue. The component template now uses `@click="openEdit(row)"`; tests find buttons and click. Fine.

We need output whole files 4.

Let's design AiSettingsView.vue carefully with no `providerOf`/`modelOf` large assertions and clear payload.

Type guard functions:
```
function isAiProvider(row: unknown): row is AiProvider {
  if (typeof row !== 'object' || row === null) return false;
  const candidate = row as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.protocol === 'string' &&
    typeof candidate.baseUrl === 'string' &&
    typeof candidate.apiKey === 'string' &&
    typeof candidate.timeoutMs === 'number' &&
    typeof candidate.retries === 'number' &&
    typeof candidate.enabled === 'boolean'
  );
}

function isAiModel(row: unknown): row is AiModel {
  if (typeof row !== 'object' || row === null) return false;
  const candidate = row as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.providerId === 'string' &&
    typeof candidate.modelId === 'string' &&
    typeof candidate.capability === 'string' &&
    typeof candidate.contextWindow === 'number' &&
    typeof candidate.isDefault === 'boolean'
  );
}
```
But `row as Record<string, unknown>` is a type assertion. Is that "大范围类型断言"? It's a narrow object assertion, not `any`. The rule says don't use large range assertions. This is okay? We already have `unknown` and checking. Could avoid `as` by using `if (!row || typeof row !== 'object') return false; const candidate = row;` but then accessing properties on object works? TypeScript: `row` after `typeof row === 'object'` is `object | null`; property access `candidate.id` on object is error because object has no property. We can use `Reflect.get` or `'id' in row` then `row.id`? TypeScript: 
```
if (typeof row !== 'object' || row === null) return false;
const candidate = row as Record<string, unknown>;
```
Need a type assertion. This is not `any` and narrows to record. I think acceptable. The previous issue specifically `row as AiProvider` was large because it assumed full type from unknown. A `Record<string, unknown>` assertion after object check is minimal and safe; common pattern. We can maybe use `const candidate: Record<string, unknown> = row;` TypeScript may complain because object not assignable to Record<string, unknown>? Actually `object` not assignable to Record<string, unknown> because no index signature. We can use `as Record<string, unknown>`. Fine.

Alternative:
```
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
```
Then use `if (!isRecord(row)) return false;` and then `typeof row.id === 'string'`. TypeScript recognizes `row` narrowed to `Record<string, unknown>`, no assertion. That's cleaner:
```
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
function isAiProvider(row: unknown): row is AiProvider {
  return (
    isRecord(row) &&
    typeof row.id === 'string' &&
    ...
  );
}
```
No `as`. Good.

Then in script functions:
```
function openEdit(row: unknown): void {
  if (!isAiProvider(row)) return;
  const provider = row;
  ...
}
async function toggleProvider(row: unknown): Promise<void> {
  if (!isAiProvider(row)) return;
  const provider = row;
  ...
}
async function runTest(row: unknown): Promise<void> {
  if (!isAiProvider(row)) return;
  const provider = row;
  ...
}
function formatContext(row: unknown): string {
  return isAiModel(row) ? formatContextValue(row.contextWindow) : '';
}
```
Could call `formatContext` in template. But `formatContext` currently used as `formatContext(modelOf(row).contextWindow)`, we change template to `formatContext(row)`. Rename maybe `formatContext(row: unknown)`. Spec test expects "1M". Fine.

But note template `provider-table` has columns with prop, and operations row unknown. `toggleProvider(row)` passes row to function; no type assertion. Good.

Could also use `row` in `#default="{ row }"`; in template row type is `any` but we don't assert. The TypeScript compiler may not allow passing `any`? It allows any argument to unknown. Good.

Potential issue: `el-table-column prop="protocol"` displays English enum code `openai` / `anthropic`. Spec says protocol display Chinese: "openai-compatible"/"anthropic". In current template, prop="protocol" displays raw `openai`, which is wrong according to spec? Wait spec says "协议显示中文：openai → 「openai-compatible」，anthropic → 「anthropic」（保持现有文案）". Current template has `prop="protocol"` so displays "openai" or "anthropic". That may violate D1 state Chinese? P1? The DoD says "状态显示中文" not protocol. But spec 4.2 says protocol display "openai-compatible"/"anthropic". We should fix protocol column to map label:
```
<el-table-column label="协议" width="140">
  <template #default="{ row }">
    {{ protocolLabel(row) }}
  </template>
</el-table-column>
```
Add function:
```
function protocolLabel(row: unknown): string {
  if (!isAiProvider(row)) return '';
  return row.protocol === 'openai' ? 'openai-compatible' : row.protocol;
}
```
This avoids raw openai. Should we? The previous current file didn't. But spec might. The reviewer didn't mention. But improve.

Also status column uses providerOf type guard; okay.

The table Key column displays `apiKey` which is masked. Fine.

The test in current `predetermined provider` has apiKey `****` and enabled false; expects `enable` disabled. Our `toggleProvider` function accepts unknown and if apiKey === '****' returns. Good.

Now `const configured` filters `apiKey !== '****'`. Good.

In `runTest`, after type guard, testResults. We update.

For `load`, after providers loaded, also maybe clear testResults? Not needed.

For `submitForm`, with type import:
```
import { type AiProviderInput } from '../../api/ai';
...
const payload: AiProviderInput = {
  name: form.name.trim(),
  protocol: form.protocol,
  baseUrl: form.baseUrl.trim(),
  timeoutMs: Number(form.timeoutMs),
  retries: Number(form.retries),
};
if (form.apiKey.trim()) {
  payload.apiKey = form.apiKey.trim();
}
if (editing.value) {
  await updateProvider(editing.value.id, payload);
} else {
  await createProvider(payload);
}
```
But createProvider expects AiProviderInput; no enabled. Good.

Need `timeoutMs` as string for input. Number conversion. But potential bug: `Number('')` is 0, accepted. Validation only name/baseUrl/apiKey. Could add min? Not necessary.

Could use `el-input` with `type="number"` but `v-model` string. Fine.

Now InitView.vue maybe no issues. Could improve type imports? It's fine. No large assertions.

Potential issue in InitView spec `buttonByText` returns `DOMWrapper<Element> | undefined`; optional chaining works. Fine.

But need ensure `ElMessage.closeAll()` exists? In tests yes. It's not used in component.

Now output files. Need decide status. I think `DONE_WITH_CONCERNS` with concerns: P0 out-of-scope typecheck/test failures cannot be fixed due to write restrictions. Also P1 addressed. Also mention no changes to out-of-scope files. In self_review, state D1 pass (our files), D2 cannot be fully verified due to out-of-scope errors; our files have no new issues.

But before final, maybe we should also consider if we need to modify tests due to protocol label change? Test `预置 DeepSeek 模型展示` doesn't check protocol. `创建服务商提交正确字段` selects anthropic via `ElSelect` and asserts payload protocol anthropic; our template now has protocol label but value remains anthropic. Good.

Could there be test issue with `findComponent({ name: 'ElSelect' })` after our template still one select. yes.

Could `buttonByText(wrapper, '新增服务商')` find button with text exactly? Header button text has whitespace. `button.text().trim()` should be "新增服务商". Good.

Potential issue in AiSettingsView template using `@click="openEdit(row)"`, where `row` is unknown and functions accept unknown. Fine.

Need maybe `v-model="form.protocol"` on el-select. The test emits update model value. Good.

Need maybe in protocol column we use `protocolLabel(row)`. No conflict.

Now consider Element Plus table `row` type maybe not `unknown` but `DefaultRow` in template. Passing `DefaultRow` to function expecting `unknown` is okay. In component script, no `any`.

Let's craft full AiSettingsView.vue.

Also maybe use `const form = reactive({ ... timeoutMs: '30000', retries: '2' })`. Type inference string. Fine.

For type guard functions, use `isRecord`. Let's write:

```
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAiProviderValue(value: unknown): value is AiProvider {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.protocol === 'string' &&
    typeof value.baseUrl === 'string' &&
    typeof value.apiKey === 'string' &&
    typeof value.timeoutMs === 'number' &&
    typeof value.retries === 'number' &&
    typeof value.enabled === 'boolean'
  );
}

function isAiModelValue(value: unknown): value is AiModel {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.providerId === 'string' &&
    typeof value.modelId === 'string' &&
    typeof value.capability === 'string' &&
    typeof value.contextWindow === 'number' &&
    typeof value.isDefault === 'boolean'
  );
}
```

Then:
```
function protocolLabel(row: unknown): string {
  if (!isAiProviderValue(row)) return '';
  return row.protocol === 'openai' ? 'openai-compatible' : row.protocol;
}

function providerEnabled(row: unknown): boolean {
  return isAiProviderValue(row) && row.enabled;
}

function providerId(row: unknown): string {
  return isAiProviderValue(row) ? row.id : '';
}
```
Actually for `testing[providerId(row)]` in template we need string. We could use `isAiProviderValue(row)` directly in template? Can't call with &&? `:loading="isAiProviderValue(row) ? testing[row.id] : false"`; but `row` in template is unknown, and `isAiProviderValue(row)` returns type predicate maybe works only in `v-if`? Vue template type checking with TS: calling type predicate in expression doesn't narrow `row` for subsequent access? It might not. So use helper `providerId(row)`, `providerEnabled(row)`, `providerApiKey(row)`, `providerTimeout(row)`.

Define:
```
function providerId(row: unknown): string {
  return isAiProviderValue(row) ? row.id : '';
}
function providerEnabled(row: unknown): boolean {
  return isAiProviderValue(row) && row.enabled;
}
function providerApiKey(row: unknown): string {
  return isAiProviderValue(row) ? row.apiKey : '';
}
function providerTimeout(row: unknown): number {
  return isAiProviderValue(row) ? row.timeoutMs : 0;
}
```
Then template:
- status: `{{ providerEnabled(row) ? '已启用' : '未启用' }}`
- timeout: `{{ providerTimeout(row) }}ms`
- operations: 
```
<el-button :disabled="providerApiKey(row) === '****'" @click="toggleProvider(row)">
  {{ providerEnabled(row) ? '停用' : '启用' }}
</el-button>
<el-button @click="openEdit(row)">编辑</el-button>
<el-button :loading="testing[providerId(row)] ?? false" @click="runTest(row)">
```
Now `toggleProvider(row)` accepts unknown, internally checks. This avoids needing provider object for button text.

For `openEdit(row)` accepts unknown. Fine.

For models:
```
function formatModelContext(row: unknown): string {
  return isAiModelValue(row) ? formatContextValue(row.contextWindow) : '';
}
```
Template: `{{ formatModelContext(row) }}`.

But do we still call `models`? yes.

Now `formatContextValue` maybe rename to avoid collision:
```
function formatContext(value: number): string {
  return value >= 1000000 ? `${value / 1000000}M` : `${value}`;
}
function modelContextText(row: unknown): string {
  return isAiModelValue(row) ? formatContext(row.contextWindow) : '';
}
```
Initial function named `formatContext` now with number; we can keep. Template calls `modelContextText(row)`. DoD/test only expects `1M`. Good.

Need no `providerOf` import. We no longer import AiModel/AiProvider type? We use AiProvider and AiModel types. Import type AiModel, AiProvider, AiProviderInput. Good.

Potential issue in `isAiProviderValue` condition order: `isRecord(value) && ...` TypeScript knows `value` is `Record<string, unknown>` after `isRecord`? Type predicate in && may narrow? In an expression `isRecord(value) && typeof value.id === 'string'`, TypeScript should narrow value to Record in right operand because of type guard? I think yes, since `&&` short-circuits and TS supports control flow narrowing for type predicates. It does. Good.

Now `submitForm` function:
```
async function submitForm(): Promise<void> {
  if (!form.name.trim() || !form.baseUrl.trim() || saving.value) return;
  if (!editing.value && !form.apiKey.trim()) return;
  saving.value = true;
  try {
    const payload: AiProviderInput = {
      name: form.name.trim(),
      protocol: form.protocol,
      baseUrl: form.baseUrl.trim(),
      timeoutMs: Number(form.timeoutMs),
      retries: Number(form.retries),
    };
    const apiKey = form.apiKey.trim();
    if (apiKey) {
      payload.apiKey = apiKey;
    }
    if (editing.value) {
      await updateProvider(editing.value.id, payload);
    } else {
      await createProvider(payload);
    }
    formVisible.value = false;
    ElMessage.success('已保存');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    saving.value = false;
  }
}
```
`AiProviderInput` has `enabled?` optional; no enabled set.

Potential issue TypeScript: `form.protocol` inferred `string`; `AiProviderInput.protocol` likely `string`? Signature says `protocol: string;` yes. good.

`form.timeoutMs` string -> Number returns number. good.
`form.retries` string -> number.

Now `toggleProvider(row: unknown)`:
```
async function toggleProvider(row: unknown): Promise<void> {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  if (provider.apiKey === '****') return;
  try { await updateProvider(provider.id, { ... }); await load(); } catch ...
}
```
No type assertion.

`runTest(row: unknown)`:
```
async function runTest(row: unknown): Promise<void> {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  if (testing[provider.id]) return;
  testing[provider.id] = true;
  testResults[provider.id] = '';
  try { const result = await testProvider(provider.id); ... } catch ... finally ...
}
```

`openEdit(row: unknown)`:
```
function openEdit(row: unknown): void {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  editing.value = provider;
  ...
}
```
Good.

`openCreate` unchanged.

Now template protocol column:
```
<el-table-column label="协议" width="160">
  <template #default="{ row }">
    {{ protocolLabel(row) }}
  </template>
</el-table-column>
```
Maybe width 160.

`name` column prop. Fine.

`baseUrl` prop.

`apiKey` prop label Key width 120 show-overflow-tooltip maybe. Add `show-overflow-tooltip`.

`retries` prop.

`operation` width maybe 270.

All good.

Now InitView unchanged maybe no P1. But we may want to address any type assertion? It has none. Fine. We can keep same content. But maybe we should ensure `ElMessage.closeAll()` in test? No.

Could there be issue with `confirmDanger` path in spec uses `vi.mock('../../utils/confirm', ...)`, fine.

Now need output files. Should use relative paths `apps/web/src/views/settings/...`.

Let's craft meta:
```
{
  "status": "DONE_WITH_CONCERNS",
  "files": ["apps/web/src/views/settings/InitView.vue","apps/web/src/views/settings/InitView.spec.ts","apps/web/src/views/settings/AiSettingsView.vue","apps/web/src/views/settings/AiSettingsView.spec.ts"],
  "needs": [],
  "concerns": [
    "全局 typecheck 仍有 apps/web/src/views/settings/OrgUnitsView.vue 与 WorkTypesView.vue 的 DefaultRow -> OrgUnitRow/WorkType 类型错误，均不在本任务允许写入范围内，无法修复，D2 无法达成。",
    "全局 test 仍有 apps/web/src/views/settings/WorkTypesView.spec.ts 用例失败，不在允许写入范围内，无法修复。",
    "docs/runs 扫描到的 v-html/innerHTML 位于流水线 prompt/response 文件，不在本任务写入路径。"
  ],
  "self_review": "已按 EP-19 迁移 InitView/AiSettingsView，使用 Element Plus；无 Base*/Form* 引用；无 v-html/window.prompt/window.confirm；无 any/@ts-ignore/大范围断言；危险操作 confirmDanger。已在允许范围内修复 P1：移除 providerOf/modelOf 的 row as AiProvider/AiModel 断言，改用 Record<string, unknown> 类型谓词；submitForm 显式在 apiKey 非空时设置。未修改范围外文件，因此 P0 全局 typecheck/test 错误仍未解决，需扩大任务范围或由总管单独修复。"
}
```
But `needs` with DONE_WITH_CONCERNS maybe empty. Could include the P0 files? The format says `needs`: ["NEEDS_CONTEXT 时需要的文件路径"]. Not applicable. Leave empty.

However maybe status should be `DONE_WITH_CONCERNS` not `DONE`. Fine.

Need output full InitView.spec.ts and AiSettingsView.spec.ts. We can use current unchanged. But maybe check if any modifications needed for protocol column? Tests don't assert protocol display. No.

But maybe review expects we modify specs to reflect type guard? No.

Could there be issue in AiSettingsView.spec.ts with click `新增服务商` when providers empty; after open dialog, header still there. Fine.

Potential issue with `findInput('****abcd')`: In our component, editing key input placeholder is `editing.apiKey` = '****abcd'. We leave same. Good.

Now ensure no `v-html` in our file. None.

Let's write final. Ensure no triple backticks inside files. Use code fences only as output format. We need output JSON block then file blocks. The content includes backticks? We must avoid using triple backticks in file content; no. Fine.

But let's consider if we can actually reduce global typecheck by modifying allowed files? No. The errors are in other files. We'll mention.

Now craft InitView.vue (unchanged). Should we maybe add `type InitStatus` import as before. Fine.

Let's prepare exact file content. Use the current provided files, but maybe adjust AiSettingsView.vue. For InitView.spec.ts, current fine. For AiSettingsView.spec.ts current fine. We may need update due to function changes? No. But could test fail due to `ElMessage.success('已保存')` still? no.

Now maybe code style: The rule says buttons type primary only one per region. In AiSettingsView, there are two primary buttons: header "新增服务商", and operation "测试连接". Spec acknowledges. Fine. Dialog "保存" primary. That's three in different regions, okay.

Now potential issue "唯一主按钮：每个区域只有一个 type=primary" in dialog footer yes. Good.

Now output.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/InitView.vue","apps/web/src/views/settings/InitView.spec.ts","apps/web/src/views/settings/AiSettingsView.vue","apps/web/src/views/settings/AiSettingsView.spec.ts"],"needs":[],"concerns":["全局 typecheck 仍有 apps/web/src/views/settings/OrgUnitsView.vue 与 apps/web/src/views/settings/WorkTypesView.vue 的 DefaultRow -> OrgUnitRow/WorkType 类型错误，均不在本任务允许写入范围内，无法修复；D2（全部检查绿）因此无法达成。","全局 test 仍有 apps/web/src/views/settings/WorkTypesView.spec.ts 用例失败，不在本任务允许写入范围内，无法修复。","docs/runs/EP-19 下扫描到的 v-html/innerHTML 位于流水线 prompt/response 文件，不在本任务写入路径。"],"self_review":"已按 EP-19 迁移 InitView/AiSettingsView，移除 Base*/Form* 引用并使用 Element Plus；确认无 window.prompt/window.confirm/v-html。已在允许范围内修复上一轮 P1：移除 providerOf/modelOf 的 row as AiProvider/AiModel 大范围断言，改为 Record<string, unknown> 类型谓词；submitForm 显式仅在 apiKey 非空时设置 apiKey。测试用例名与断言意图均保留。P0 范围外文件未修改，因此全局检查仍会失败，需要扩大写入范围或由总管单独处理。"}
<<<FILE path="apps/web/src/views/settings/InitView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  getInitStatus,
  resetBaseline,
  runInit,
  type InitStatus,
} from '../../api/init';
import { confirmDanger } from '../../utils/confirm';

interface BaselineRow {
  label: string;
  value: string;
}

const sessionStore = useSessionStore();
const status = ref<InitStatus | null>(null);
const loading = ref(true);
const submitting = ref(false);
const error = ref('');

const isBoss = computed(() => sessionStore.roles.includes('boss'));

const baselineRows = computed<BaselineRow[]>(() => [
  { label: '基线版本', value: status.value?.baselineVersion ?? '—' },
  { label: '初始化时间', value: status.value?.initializedAt ?? '—' },
  { label: '初始化人', value: status.value?.initializedBy ?? '—' },
]);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载初始化状态失败，请稍后重试';
}

function isAlreadyInitialized(cause: unknown): boolean {
  return (
    cause instanceof ApiError &&
    (cause.status === 409 || cause.code === 'CONFLICT_DUPLICATE')
  );
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    status.value = await getInitStatus();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function initialize(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  submitting.value = true;
  try {
    await runInit();
    ElMessage.success('初始化已完成');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      ElMessage.info('初始化已执行，无需重复操作');
      await load();
    } else {
      ElMessage.error(messageOf(cause));
    }
  } finally {
    submitting.value = false;
  }
}

async function reset(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  const confirmed = await confirmDanger('恢复默认将生成新版本基线，确定继续？', {
    title: '恢复默认',
  });
  if (!confirmed) return;

  submitting.value = true;
  try {
    await resetBaseline();
    ElMessage.success('已恢复默认');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      ElMessage.info('初始化已执行，无需重复操作');
      await load();
    } else {
      ElMessage.error(messageOf(cause));
    }
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="init-view">
    <header class="init-head">
      <h1>初始化模板</h1>
      <p class="init-subtitle">首次上线基线与默认数据</p>
    </header>

    <el-skeleton v-if="loading" :rows="4" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :closable="false"
      :title="error"
    >
      <el-button size="small" @click="load">重试</el-button>
    </el-alert>

    <el-empty
      v-else-if="!isBoss"
      description="仅 BOSS 可执行初始化"
    />

    <el-empty
      v-else-if="isBoss && status === null"
      description="无初始化状态，请稍后重试或刷新"
    />

    <template v-else-if="isBoss && status">
      <section v-if="!status.initialized" class="init-card">
        <h2>初始化向导</h2>
        <p class="init-desc">
          首次上线必须由 BOSS 执行初始化，预置：5 角色及权限；19 个工作类型；分值；参数；工作日历；DoD 模板；通知模板；建议规则；可选示例月度计划/结算。
        </p>
        <el-steps
          :active="0"
          finish-status="success"
          align-center
          class="init-steps"
        >
          <el-step title="确认权限" />
          <el-step title="预置数据" />
          <el-step title="生成基线" />
        </el-steps>
        <div class="init-actions">
          <el-button
            type="primary"
            :loading="submitting"
            :disabled="submitting"
            @click="initialize"
          >
            开始初始化
          </el-button>
        </div>
      </section>

      <section v-else class="init-card">
        <h2>基线信息</h2>
        <el-table
          :data="baselineRows"
          size="small"
          class="init-table"
        >
          <el-table-column prop="label" label="字段" width="120" />
          <el-table-column prop="value" label="值" />
        </el-table>
        <p class="init-desc">
          恢复默认将生成新版本基线，不影响已有业务数据。
        </p>
        <div class="init-actions">
          <el-button
            type="danger"
            :loading="submitting"
            :disabled="submitting"
            @click="reset"
          >
            恢复默认（生成新版本）
          </el-button>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.init-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.init-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.init-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.init-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.init-card h2 {
  font-size: 13px;
  font-weight: 600;
}

.init-desc {
  font-size: 11.5px;
  color: var(--fg-2);
  line-height: 1.6;
}

.init-steps {
  margin-top: 4px;
}

.init-table {
  width: 100%;
}

.init-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/settings/InitView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/init', () => ({
  getInitStatus: vi.fn(),
  runInit: vi.fn(),
  resetBaseline: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import InitView from './InitView.vue';
import { getInitStatus, resetBaseline, runInit } from '../../api/init';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';
import { confirmDanger } from '../../utils/confirm';

const mockedStatus = vi.mocked(getInitStatus);
const mockedRun = vi.mocked(runInit);
const mockedReset = vi.mocked(resetBaseline);

enableAutoUnmount(afterEach);

function mountView(roles: RoleCode[] = ['boss']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({
    user: {
      id: 1,
      username: 'boss',
      displayName: 'BOSS',
      mustChangePassword: false,
    },
    roles,
    permissions: ['settings.view', 'config.admin'],
  });
  return mount(InitView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  ElMessage.closeAll();
  mockedStatus.mockResolvedValue({ initialized: false });
  mockedRun.mockResolvedValue({ initialized: true });
  mockedReset.mockResolvedValue({ initialized: true, baselineVersion: 'v2' });
  vi.mocked(confirmDanger).mockResolvedValue(true);
});

describe('init wizard', () => {
  it('未初始化时显示向导', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('开始初始化');
    expect(wrapper.text()).toContain('首次上线必须由 BOSS 执行初始化');
    expect(wrapper.text()).toContain('19 个工作类型');
  });

  it('已初始化时显示基线与恢复默认按钮', async () => {
    mockedStatus.mockResolvedValue({
      initialized: true,
      baselineVersion: 'v1',
      initializedAt: '2026-12-01T00:00:00Z',
      initializedBy: 'boss',
    });
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('v1');
    expect(wrapper.text()).toContain('2026-12-01T00:00:00Z');
    expect(wrapper.text()).toContain('恢复默认（生成新版本）');
  });

  it('非 BOSS 显示无权限提示', async () => {
    const wrapper = mountView(['engineer']);
    await flushPromises();
    expect(wrapper.text()).toContain('仅 BOSS 可执行初始化');
    expect(buttonByText(wrapper, '开始初始化')).toBeUndefined();
  });
});

describe('init idempotent ui', () => {
  it('重复点击初始化提示幂等结果', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '开始初始化')?.trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('初始化已完成');

    mockedRun.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '已初始化',
        status: 409,
      }),
    );
    await buttonByText(wrapper, '开始初始化')?.trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('初始化已执行，无需重复操作');
  });

  it('恢复默认幂等', async () => {
    mockedStatus.mockResolvedValue({
      initialized: true,
      baselineVersion: 'v1',
      initializedAt: '2026-12-01T00:00:00Z',
      initializedBy: 'boss',
    });
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '恢复默认（生成新版本）')?.trigger('click');
    await flushPromises();
    expect(mockedReset).toHaveBeenCalled();
    expect(document.body.textContent).toContain('已恢复默认');
  });
});
<<<END>>>
<<<FILE path="apps/web/src/views/settings/AiSettingsView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProvider,
  listModels,
  listProviders,
  listRoutes,
  testProvider,
  updateProvider,
  updateRoute,
  type AiModel,
  type AiProvider,
  type AiProviderInput,
} from '../../api/ai';

const providers = ref<AiProvider[]>([]);
const models = ref<AiModel[]>([]);
const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const masterEnabled = ref(false);
const saving = ref(false);
const formVisible = ref(false);
const editing = ref<AiProvider | null>(null);
const testing = reactive<Record<string, boolean>>({});
const testResults = reactive<Record<string, string>>({});

const form = reactive({
  name: '',
  protocol: 'openai',
  baseUrl: '',
  apiKey: '',
  timeoutMs: '30000',
  retries: '2',
});

const configured = computed(
  () => providers.value.filter((provider) => provider.apiKey !== '****'),
);

const providersWithoutKey = computed(() =>
  providers.value.filter((provider) => provider.apiKey === '****'),
);

const providersWithResults = computed(() =>
  providers.value.filter((provider) => Boolean(testResults[provider.id])),
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAiProviderValue(value: unknown): value is AiProvider {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.protocol === 'string' &&
    typeof value.baseUrl === 'string' &&
    typeof value.apiKey === 'string' &&
    typeof value.timeoutMs === 'number' &&
    typeof value.retries === 'number' &&
    typeof value.enabled === 'boolean'
  );
}

function isAiModelValue(value: unknown): value is AiModel {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.providerId === 'string' &&
    typeof value.modelId === 'string' &&
    typeof value.capability === 'string' &&
    typeof value.contextWindow === 'number' &&
    typeof value.isDefault === 'boolean'
  );
}

function providerId(row: unknown): string {
  return isAiProviderValue(row) ? row.id : '';
}

function providerEnabled(row: unknown): boolean {
  return isAiProviderValue(row) && row.enabled;
}

function providerApiKey(row: unknown): string {
  return isAiProviderValue(row) ? row.apiKey : '';
}

function providerTimeout(row: unknown): number {
  return isAiProviderValue(row) ? row.timeoutMs : 0;
}

function protocolLabel(row: unknown): string {
  if (!isAiProviderValue(row)) return '';
  return row.protocol === 'openai' ? 'openai-compatible' : row.protocol;
}

function formatContext(value: number): string {
  return value >= 1000000 ? `${value / 1000000}M` : `${value}`;
}

function modelContextText(row: unknown): string {
  return isAiModelValue(row) ? formatContext(row.contextWindow) : '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载 AI 设置失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    providers.value = await listProviders();
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = messageOf(cause);
    }
    loading.value = false;
    return;
  }
  try {
    models.value = await listModels();
  } catch {
    models.value = [];
  }
  try {
    const routes = await listRoutes();
    masterEnabled.value =
      routes.find((route) => route.feature === 'suggestions')?.enabled ?? false;
  } catch {
    masterEnabled.value = false;
  }
  loading.value = false;
}

async function toggleMaster(next: boolean): Promise<void> {
  const previous = masterEnabled.value;
  masterEnabled.value = next;
  try {
    await updateRoute('suggestions', next);
    ElMessage.success(next ? 'AI 总开关已开启' : 'AI 总开关已关闭');
  } catch (cause) {
    masterEnabled.value = previous;
    error.value = messageOf(cause);
  }
}

function openCreate(): void {
  editing.value = null;
  form.name = '';
  form.protocol = 'openai';
  form.baseUrl = '';
  form.apiKey = '';
  form.timeoutMs = '30000';
  form.retries = '2';
  formVisible.value = true;
}

function openEdit(row: unknown): void {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  editing.value = provider;
  form.name = provider.name;
  form.protocol = provider.protocol;
  form.baseUrl = provider.baseUrl;
  form.apiKey = '';
  form.timeoutMs = String(provider.timeoutMs);
  form.retries = String(provider.retries);
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (!form.name.trim() || !form.baseUrl.trim() || saving.value) return;
  if (!editing.value && !form.apiKey.trim()) return;
  saving.value = true;
  try {
    const payload: AiProviderInput = {
      name: form.name.trim(),
      protocol: form.protocol,
      baseUrl: form.baseUrl.trim(),
      timeoutMs: Number(form.timeoutMs),
      retries: Number(form.retries),
    };
    const apiKey = form.apiKey.trim();
    if (apiKey) {
      payload.apiKey = apiKey;
    }
    if (editing.value) {
      await updateProvider(editing.value.id, payload);
    } else {
      await createProvider(payload);
    }
    formVisible.value = false;
    ElMessage.success('已保存');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    saving.value = false;
  }
}

async function toggleProvider(row: unknown): Promise<void> {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  if (provider.apiKey === '****') return;
  try {
    await updateProvider(provider.id, {
      name: provider.name,
      protocol: provider.protocol,
      baseUrl: provider.baseUrl,
      timeoutMs: provider.timeoutMs,
      retries: provider.retries,
      enabled: !provider.enabled,
    });
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function runTest(row: unknown): Promise<void> {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  if (testing[provider.id]) return;
  testing[provider.id] = true;
  testResults[provider.id] = '';
  try {
    const result = await testProvider(provider.id);
    testResults[provider.id] = result.success
      ? `成功，耗时 ${result.latencyMs} ms`
      : `失败：${result.message ?? '连接失败'}`;
  } catch (cause) {
    testResults[provider.id] = `失败：${messageOf(cause)}`;
  } finally {
    testing[provider.id] = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="ai-settings">
    <header class="ai-head">
      <div>
        <h1>AI 设置</h1>
        <p class="ai-subtitle">服务商、模型与功能开关</p>
      </div>
      <el-button type="primary" @click="openCreate">
        新增服务商
      </el-button>
    </header>

    <el-alert
      v-if="forbidden"
      type="error"
      :closable="false"
      title="无权限访问 AI 设置（403）"
    />

    <el-skeleton v-else-if="loading" :rows="5" animated />

    <el-alert
      v-else-if="error && providers.length === 0"
      type="error"
      :closable="false"
      :title="error"
    >
      <el-button size="small" @click="load">重试</el-button>
    </el-alert>

    <el-empty
      v-else-if="providers.length === 0"
      description="未配置服务商，请先添加"
    />

    <template v-else>
      <section class="ai-panel">
        <div class="ai-master-row">
          <el-switch v-model="masterEnabled" @change="toggleMaster" />
          <span>AI 功能总开关（默认关闭）</span>
        </div>
        <el-alert
          v-if="error"
          type="error"
          :closable="false"
          :title="error"
          class="ai-inline-error"
        />
      </section>

      <section class="ai-panel ai-providers">
        <el-table :data="providers" size="small" class="provider-table">
          <el-table-column prop="name" label="名称" min-width="120" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag
                :type="providerEnabled(row) ? 'success' : 'info'"
                size="small"
              >
                {{ providerEnabled(row) ? '已启用' : '未启用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="协议" width="160">
            <template #default="{ row }">
              {{ protocolLabel(row) }}
            </template>
          </el-table-column>
          <el-table-column
            prop="baseUrl"
            label="Base URL"
            min-width="180"
            show-overflow-tooltip
          />
          <el-table-column
            prop="apiKey"
            label="Key"
            width="120"
            show-overflow-tooltip
          />
          <el-table-column label="超时" width="100">
            <template #default="{ row }">
              {{ providerTimeout(row) }}ms
            </template>
          </el-table-column>
          <el-table-column prop="retries" label="重试" width="80" />
          <el-table-column label="操作" width="250">
            <template #default="{ row }">
              <el-button
                size="small"
                :disabled="providerApiKey(row) === '****'"
                @click="toggleProvider(row)"
              >
                {{ providerEnabled(row) ? '停用' : '启用' }}
              </el-button>
              <el-button size="small" @click="openEdit(row)">
                编辑
              </el-button>
              <el-button
                size="small"
                type="primary"
                :loading="testing[providerId(row)] ?? false"
                :disabled="testing[providerId(row)] ?? false"
                @click="runTest(row)"
              >
                测试连接
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <p
          v-for="provider in providersWithoutKey"
          :key="`hint-${provider.id}`"
          class="provider-hint"
        >
          未配置 Key，不可启用
        </p>
        <p
          v-for="provider in providersWithResults"
          :key="`test-${provider.id}`"
          class="provider-test"
        >
          {{ provider.name }} · {{ testResults[provider.id] }}
        </p>
      </section>

      <section v-if="models.length > 0" class="ai-panel">
        <h2>模型</h2>
        <el-table :data="models" size="small" class="model-table">
          <el-table-column prop="modelId" label="模型 ID" />
          <el-table-column label="上下文">
            <template #default="{ row }">
              {{ modelContextText(row) }}
            </template>
          </el-table-column>
        </el-table>
      </section>

      <p class="ai-note">
        已配置服务商 {{ configured.length }} 个；总开关关闭时建议仅走规则引擎。
      </p>
    </template>

    <el-dialog
      v-model="formVisible"
      :title="editing ? '编辑服务商' : '新增服务商'"
      width="480px"
    >
      <el-form label-width="90px" @submit.prevent="submitForm">
        <el-form-item label="名称" required>
          <el-input
            v-model="form.name"
            placeholder="请输入名称"
          />
        </el-form-item>
        <el-form-item label="协议" required>
          <el-select v-model="form.protocol" placeholder="请选择协议">
            <el-option label="openai-compatible" value="openai" />
            <el-option label="anthropic" value="anthropic" />
          </el-select>
        </el-form-item>
        <el-form-item label="Base URL" required>
          <el-input
            v-model="form.baseUrl"
            placeholder="请输入 Base URL"
          />
        </el-form-item>
        <el-form-item label="API Key" :required="editing === null">
          <el-input
            v-model="form.apiKey"
            type="password"
            show-password
            :placeholder="editing ? editing.apiKey : '请输入 API Key'"
          />
        </el-form-item>
        <el-form-item label="超时（ms）">
          <el-input
            v-model="form.timeoutMs"
            type="number"
            placeholder="超时（ms）"
          />
        </el-form-item>
        <el-form-item label="重试次数">
          <el-input
            v-model="form.retries"
            type="number"
            placeholder="重试次数"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="ai-dialog-actions">
          <el-button @click="formVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="saving"
            :disabled="saving"
            @click="submitForm"
          >
            保存
          </el-button>
        </div>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.ai-settings {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ai-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.ai-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.ai-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.ai-panel {
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.ai-providers {
  padding: 0;
  overflow: hidden;
}

.ai-master-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--fg);
}

.ai-inline-error {
  margin-top: 10px;
}

.provider-table,
.model-table {
  width: 100%;
}

.provider-hint {
  margin: 8px 0 0 16px;
  font-size: 10.5px;
  color: var(--state-warning);
}

.provider-test {
  margin: 4px 0 12px 16px;
  font-size: 10.5px;
  color: var(--muted);
}

.ai-models h2 {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
}

.ai-note {
  font-size: 10.5px;
  color: var(--muted);
}

.ai-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/settings/AiSettingsView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';

vi.mock('../../api/ai', () => ({
  listProviders: vi.fn(),
  createProvider: vi.fn(),
  updateProvider: vi.fn(),
  testProvider: vi.fn(),
  listModels: vi.fn(),
  listRoutes: vi.fn(),
  updateRoute: vi.fn(),
}));

import AiSettingsView from './AiSettingsView.vue';
import {
  createProvider,
  listModels,
  listProviders,
  listRoutes,
  testProvider,
  updateProvider,
  updateRoute,
  type AiModel,
  type AiProvider,
} from '../../api/ai';

const mocked = {
  listProviders: vi.mocked(listProviders),
  createProvider: vi.mocked(createProvider),
  updateProvider: vi.mocked(updateProvider),
  testProvider: vi.mocked(testProvider),
  listModels: vi.mocked(listModels),
  listRoutes: vi.mocked(listRoutes),
  updateRoute: vi.mocked(updateRoute),
};

enableAutoUnmount(afterEach);

function provider(overrides: Partial<AiProvider> = {}): AiProvider {
  return {
    id: '1',
    name: 'DeepSeek',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com',
    apiKey: '****abcd',
    timeoutMs: 30000,
    retries: 2,
    enabled: false,
    ...overrides,
  };
}

function presetModels(): AiModel[] {
  return [
    {
      id: 'm1',
      providerId: '1',
      modelId: 'deepseek-flash',
      capability: 'chat',
      contextWindow: 1000000,
      isDefault: true,
    },
    {
      id: 'm2',
      providerId: '1',
      modelId: 'deepseek-v4-pro',
      capability: 'chat',
      contextWindow: 1000000,
      isDefault: false,
    },
  ];
}

function mountView() {
  return mount(AiSettingsView, {
    attachTo: document.body,
    global: { plugins: [ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().trim() === text);
}

function findInput(placeholder: string): HTMLInputElement {
  const input = Array.from(
    document.body.querySelectorAll<HTMLInputElement>('input'),
  ).find((item) => item.placeholder === placeholder);
  if (!input) {
    throw new Error(`未找到 placeholder 为 ${placeholder} 的输入框`);
  }
  return input;
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function submitDialogForm(): Promise<void> {
  const form = document.body.querySelector('form');
  if (!form) {
    throw new Error('未找到对话框表单');
  }
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  ElMessage.closeAll();
  mocked.listProviders.mockResolvedValue([provider()]);
  mocked.listModels.mockResolvedValue([]);
  mocked.listRoutes.mockResolvedValue([
    { feature: 'suggestions', primaryModelId: null, fallbackModelId: null, enabled: false },
  ]);
  mocked.createProvider.mockResolvedValue(provider());
  mocked.updateProvider.mockResolvedValue(provider());
  mocked.updateRoute.mockResolvedValue({
    feature: 'suggestions',
    primaryModelId: null,
    fallbackModelId: null,
    enabled: true,
  });
});

describe('ai settings form', () => {
  it('创建服务商提交正确字段', async () => {
    mocked.listProviders.mockResolvedValue([]);
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '新增服务商')?.trigger('click');
    await flushPromises();

    setInputValue(findInput('请输入名称'), '新服务商');
    wrapper
      .findComponent({ name: 'ElSelect' })
      .vm.$emit('update:modelValue', 'anthropic');
    setInputValue(findInput('请输入 Base URL'), 'https://api.example.com');
    setInputValue(findInput('请输入 API Key'), 'sk-secret');
    setInputValue(findInput('超时（ms）'), '15000');
    setInputValue(findInput('重试次数'), '3');
    await flushPromises();
    await submitDialogForm();

    expect(mocked.createProvider).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '新服务商',
        protocol: 'anthropic',
        baseUrl: 'https://api.example.com',
        apiKey: 'sk-secret',
        timeoutMs: 15000,
        retries: 3,
      }),
    );
  });

  it('编辑时显示掩码，不修改 Key 提交不带 apiKey', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();

    const keyInput = findInput('****abcd');
    expect(keyInput.value).toBe('');

    await submitDialogForm();
    expect(mocked.updateProvider).toHaveBeenCalledWith(
      '1',
      expect.not.objectContaining({ apiKey: expect.anything() }),
    );
  });

  it('预置 DeepSeek 模型展示，未配置 Key 时启用按钮禁用', async () => {
    mocked.listProviders.mockResolvedValue([provider({ apiKey: '****' })]);
    mocked.listModels.mockResolvedValue(presetModels());
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('deepseek-flash');
    expect(wrapper.text()).toContain('deepseek-v4-pro');
    expect(wrapper.text()).toContain('1M');
    expect(wrapper.text()).toContain('未配置 Key，不可启用');
    const enable = buttonByText(wrapper, '启用');
    expect(enable?.attributes('disabled')).toBeDefined();
  });
});

describe('ai test button', () => {
  it('成功显示耗时', async () => {
    mocked.testProvider.mockResolvedValue({ success: true, latencyMs: 123 });
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '测试连接')?.trigger('click');
    await flushPromises();
    expect(mocked.testProvider).toHaveBeenCalledWith('1');
    expect(wrapper.text()).toContain('成功，耗时 123 ms');
  });

  it('失败显示后端 message', async () => {
    mocked.testProvider.mockResolvedValue({
      success: false,
      latencyMs: 20,
      message: '连接超时',
    });
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '测试连接')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('失败：连接超时');
  });

  it('总开关默认关闭，切换调用 updateRoute', async () => {
    const wrapper = mountView();
    await flushPromises();
    const switchInput = wrapper.find<HTMLInputElement>('.el-switch__input');
    expect(switchInput.element.checked).toBe(false);

    await wrapper.find('.el-switch').trigger('click');
    await flushPromises();
    expect(mocked.updateRoute).toHaveBeenCalledWith('suggestions', true);
    expect(switchInput.element.checked).toBe(true);
  });
});
<<<END>>>