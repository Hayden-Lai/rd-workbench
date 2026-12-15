# EP-19 第 1 轮 frontend 原始回复（2026-12-16 01:29:39 北京时间）

<details><summary>思考过程</summary>

We need solve issues in 4 files: InitView.vue/spec, AiSettingsView.vue/spec. Need produce full files. Need comply. We have context. Need modify AiSettingsView to fix v-for/v-if, row typing. Also need ensure tests pass. Need maybe adjust InitView? Review P1 says dangerous button type maybe okay. Need understand current failures.

Current AiSettingsView has v-for with v-if on provider hints and test results. Need move filters to computed arrays. Type row slots explicitly. In template, el-table-column scoped slot row type. Use destructure with type? `#default="{ row }: { row: AiProvider }"` maybe Vue template supports? likely. Need ensure not using v-if inside v-for. Also in current template v-for inside `p` with v-if same element: error. We can use computed `providersWithoutKey` (apiKey === '****') and `providersWithResults` maybe. Then iterate these computed arrays. Note duplicate provider names. We need display hint per provider missing key; test results per provider. Do not mix v-if and v-for.

Also fix row type in `el-table-column` #default for providers table: currently template `#default="{ row }"`, we can type. For model table too? Typecheck only lines 257,261,269 maybe row usage in provider table. Need explicit types for all template default slots where row used. Also model table uses `row.contextWindow` maybe not reported? maybe because not typechecked due earlier? We should type.

Need inspect current file fully from "上一轮写入" already includes entire file. We'll rewrite.

Need also consider tests failing. Let's reason why test fails:

- "编辑时显示掩码..." failed because couldn't find input placeholder ****abcd. In current template placeholder `editing ? editing.apiKey : '请输入 API Key'`. When editing, placeholder should be "****abcd". But test failed says not found. Could be due to el-dialog teleport? But attachTo body and inputs in document.body. Maybe form didn't render because `buttonByText(wrapper, '编辑')` didn't find? It did trigger? Actually test output text only "AI 设置服务商、模型与功能开关 新增服务商" indicates providers list empty? Wait default `mocked.listProviders.mockResolvedValue([provider()])`. After flushPromises, providers length > 0 should render table. But test failing "编辑时显示掩码" couldn't find input, perhaps because clicking 编辑 button didn't open dialog due to buttonByText exact match maybe works? In current template, buttons in table row. In test `buttonByText(wrapper, '编辑')` finds button exact text '编辑'. Should trigger. Then dialog should open, placeholder set to `editing.apiKey` which is `****abcd`. But maybe el-dialog content not rendered because ElementPlus plugin? Wait mount attacheTo body. el-dialog teleports to body and should render. But maybe `formVisible` didn't update? The test could fail because `buttonByText` returned undefined? It uses optional chaining and then `await buttonByText(...).trigger` would error if undefined? The failure says keyInput not found, not undefined trigger. It may be clicked. Then why no placeholder? Possibly because `editing` is a ref; template placeholder uses `editing ? editing.apiKey : '请输入 API Key'`. In template `editing` unwrapped to AiProvider|null. `editing.apiKey` should be `****abcd`. But maybe `editing` is not unwrapped? It is. Hmm.

Maybe issue is `findInput` searches all inputs in document.body, but el-input renders input with placeholder maybe `****abcd` yes. But test failed because dialog didn't render due to ElementPlus's `<el-dialog>` by default `append-to-body` false? Actually Element Plus dialog renders in place but overlay teleport? In Element Plus, `el-dialog` uses `teleported`? In EP 2.x dialog has `append-to-body`? default false; overlay append to body? With current, maybe dialog rendered inside wrapper, not document.body? But test attached to body; wrapper itself is body children. Should find. Previous failure lines show render errors reading undefined apiKey. That indicates v-for with v-if issue caused render crash before dialog maybe. After fixing v-for, render should work.

Maybe row type mismatch causing runtime error: row undefined? Actually error "Cannot read properties of undefined (reading 'apiKey')" from `provider.apiKey` due v-for variable issue? In template v-for on `<p>` with v-if same element might produce `provider` not defined on instance causing crash. Fix should resolve all.

Need also ensure `el-table` row slots type. In Vue 3 template TS, to type scoped slot we can use `<template #default="{ row }: { row: AiProvider }">`? I know in Vue 3.3+ supports typing slots with destructure? In Volar yes as `#default="{ row }: { row: AiProvider }"` but may generate `row` type. Need use this. Alternatively avoid passing row to function call: use `row` and type assertion not allowed? Could define functions accepting `unknown`? But no any. We can use `AiProvider` type in slot destructure. Let's confirm syntax for typed slot props in Vue SFC: `<template #default="{ row }: { row: AiProvider }">`. Some examples: `<template #default="{ row }: { row: User }">`. This should work with vue-tsc. If not, could use `v-slot="{ row }"` and within call `(row as AiProvider)` but asks no large assertions. Could import and use type predicate? Better typed slot.

However there might be issue with el-table-column default slot types: Element Plus table column type defines `DefaultRow` as `any` maybe. Typed slot should override? Might error if type incompatible? It likely accepts.

Need also handle model table row type `AiModel`. Define imported AiModel already imported.

Need computed filtered arrays:
```
const providersWithoutKey = computed(() => providers.value.filter(p => p.apiKey === '****'));
const providersWithResults = computed(() => providers.value.filter(p => testResults[p.id]));
```
But in template we need both provider and test result. For `providersWithResults`, filter returns AiProvider[]; then display `testResults[provider.id]`. Good.
Then replace:
```
<p v-for="provider in providersWithoutKey" :key="`hint-${provider.id}`" class="provider-hint">
  未配置 Key，不可启用
</p>
<p v-for="provider in providersWithResults" :key="`test-${provider.id}`" class="provider-test">
  {{ provider.name }} · {{ testResults[provider.id] }}
</p>
```
No v-if. No need `v-if` inside.

Need ensure import computed included in script: currently `import { computed, onMounted, reactive, ref } from 'vue';` yes.

Need maybe add `type AiProvider, type AiModel` import already.

Need inspect InitView maybe lint alerts? The previous lint issues only AiSettings v-for. InitView seems okay. But test may fail? We need ensure InitView spec passes. It likely passes. But there may be typecheck error in InitView? No.

Need also ensure no other warnings become errors? `vue/attributes-order` warning not failing? `pnpm lint` may fail only errors, warnings okay. We need no `v-for` v-if.

Need ensure full file content. We can output exactly existing with modifications. For AiSettings, we modify template and maybe script computed. Need maybe adjust test specs? The existing specs may pass after component fix. But we need consider test reset due ElementPlus. Need maybe debug remaining test outcomes:

After fix, tests:
- ai settings form creation should pass.
- edit should pass.
- preconfigured model should pass.
- test button should pass.
- total switch should pass.
Let's ensure no issues.

Potential issue with `findInput("超时（ms）")` if there are multiple? Currently there is only dialog. Fine.

Potential issue with `mockResolvedValue` and `ElMessage` asynchronous: test waits flushPromises. Fine.

Potential issue with `ElMessage` message may appear in document.body but `wrapper.text()` excludes body; test uses document.body.textContent for some. Fine.

Potential issue with `toggleProvider` not showing success message; but no test.

Potential issue with `ElMessage` import in spec. Fine.

Need ensure `el-table` type for row slots. Let's write.

Potential issue with `el-table-column` typed slot may not compile if using `#default="{ row }: { row: AiProvider }"` but v-slot destructuring uses `AiProvider` imported separately. Good. For nested templates:
```
          <el-table-column label="状态" width="90">
            <template #default="{ row }: { row: AiProvider }">
              <el-tag :type="row.enabled ? 'success' : 'info'" size="small">
                {{ row.enabled ? '已启用' : '未启用' }}
              </el-tag>
            </template>
          </el-table-column>
...
          <el-table-column label="超时" width="100">
            <template #default="{ row }: { row: AiProvider }">
              {{ row.timeoutMs }}ms
            </template>
          </el-table-column>
...
          <el-table-column label="操作" width="250">
            <template #default="{ row }: { row: AiProvider }">
...
```
`prop="baseUrl"` doesn't require slot but type no issue. `prop="apiKey"` direct.

Models table:
```
          <el-table-column label="上下文">
            <template #default="{ row }: { row: AiModel }">
              {{ formatContext(row.contextWindow) }}
            </template>
          </el-table-column>
```
Maybe `row` is `DefaultRow` not assignable to AiModel? Typed slot should handle. If compiler complains because slot prop has type `DefaultRow`, our type annotation may conflict? Actually in Vue template slot props, adding annotation overrides the generated type. It should.

Alternative avoid typed slot syntax if uncertain: use `#default="scope"` and create helper functions typed `function providerStatus(provider: AiProvider): ...` but still need cast `scope.row`. We can do `#default="{ row }"` and use `(row as AiProvider).enabled` inside template with TS as expression? In Vue template, `as` expression supported? Vue template expressions TS support `as`? Likely yes, but could be tricky with vue/no. Better typed slot.

Need check `el-table` itself generic? Element Plus might allow `:data` typed. But slot row prop type from table column is `DefaultRow` (Record<PropertyKey, any>?). The actual row type is maybe `any`, but vue-tsc catches as `DefaultRow` because Element Plus typed `ElTable` `row-class-name`? Actually errors indicate `DefaultRow` not assignable to `AiProvider` when passing to `toggleProvider(row)` etc. Typing slot should fix.

Let's compute if `formatContext(row.contextWindow)` with typed slot. Good.

Need maybe type `providersWithoutKey` and `providersWithResults` computed explicit type `ComputedRef<AiProvider[]>`. We can just return.

Need check `v-if="error && providers.length === 0"` etc no v-for.

Need maybe address P1 for InitView: no change needed. But maybe lint still has warnings but not errors. Could optionally improve attributes ordering in AiSettings? Not required. We can fix attributes ordering where v-if before :key in templates causing warnings? Actually warnings not fatal if lint config only errors. But to reduce warnings, maybe arrange attributes. But no need, though can. We should avoid touching outside. In AiSettings new template will not have that. Fine.

Need maybe not use `v-if` with `v-for`. done.

Need ensure `el-table` slots `row` type imported AiProvider and AiModel. Good.

Need maybe add CSS for computed hint/test? unchanged.

Let's output final. But before output, maybe need consider `InitView.spec.ts` import of `RoleCode` from @rdw/shared. That exists? Signature list says packages/shared/src/index.ts exports? Does it export RoleCode? Not in provided snippet, but existing test has `import type { RoleCode } from '@rdw/shared';`. It was in previous spec and likely passes. We shouldn't modify. However maybe `enums.js` exports RoleCode. Fine.

Need maybe `InitView.vue` uses `store.roles.includes('boss')` where roles type maybe RoleCode[]. Fine.

Now produce metainfo JSON. Need status DONE maybe. Concerns maybe mention existing WorkTypesView/OrgUnitsView type errors outside scope still present? But typecheck report included them as errors; task says only allowed files. But overall `pnpm typecheck` will fail if other files still have errors. The report notes typecheck failures from `OrgUnitsView.vue` and `WorkTypesView.vue` outside allowed range. How can we ensure all green if these remain? We are not allowed to modify them. But task says "pnpm lint/typecheck/test/build 全绿" and "写入范围外零改动". There may be hidden expectation that these errors are already fixed or not present in current worktree? The previous report included them, but maybe after our current work, those are outside scope but still failing. We can't fix them. However maybe those errors were from previous run but could be environmental? They are actual typecheck errors in other files. The task only allows our 4 files. If we can't modify, typecheck won't pass. But maybe those are not in current tree? We have no info. But audit might run typecheck and fail due those. Yet we can't fix outside allowed. In concerns, mention that `OrgUnitsView.vue` and `WorkTypesView.vue` typecheck errors are outside allowed range and remain; but is that acceptable? The instructions say "不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT." Could return BLOCKED if cannot achieve all green due pre-existing out-of-scope failures. But maybe we're expected to just fix our files and not worry? The task says "四项检查全绿" DoD, but also hard rule "写入范围外零改动." If outside errors block, we should say DONE_WITH_CONCERNS and mention. But status maybe DONE_WITH_CONCERNS. Need decide.

Looking at previous audit: They gave `[检查失败] typecheck` with errors in OrgUnitsView.vue and WorkTypesView.vue. We cannot modify them. The current task is only these 4 files. The correct approach: fix our files; if typecheck still fails due out-of-scope files, that's a concern, not something we can fix. But maybe the reviewer expects us to note, maybe they will handle. Status DONE_WITH_CONCERNS because we can't guarantee all green due known unrelated errors. But the prompt says output status DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT. DONE_WITH_CONCERNS fits.

Need maybe we should not include concerns about WorkTypesView/OrgUnitsView because maybe they were fixed by other tasks? But they were in review. We can mention.

Also concern about `InitView.vue` P1 button type? We can say retained `type="danger"` per spec for danger action; already uses `confirmDanger` before reset. That's fine.

Need ensure no missing files. We output 4 files. In metainfo files list exactly paths.

Now craft full AiSettingsView content.

Let's build script:
```
const providersWithoutKey = computed(() =>
  providers.value.filter((provider) => provider.apiKey === '****'),
);
const providersWithResults = computed(() =>
  providers.value.filter((provider) => Boolean(testResults[provider.id])),
);
```
Maybe computed depends on reactive testResults; yes fine.
Used in template. Need no type annotation necessary but maybe inferred `ComputedRef<AiProvider[]>`.

Template:
```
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
```
Attributes order: `v-for` before `:key` good. No v-if.

Need type slots. In `template #default="{ row }: { row: AiProvider }"` maybe `#default` accepts destructuring plus type. Let's use that.

Potential Vue parse issue: type annotation in template slot requires `vue/valid-v-slot`? It should support in Vue 3.3; however vue-eslint-parser may see as type assertion? It is standard.

Could use `#default="{ row }"` with `row` typed as `AiProvider` by `v-slot`? No.

Maybe alternative: define functions in script:
```
function providerName(row: AiProvider): string { return row.name; }
```
But direct `row.enabled` still requires type. We can use typed slot.

Let's ensure `el-table-column` prop `prop="name"` doesn't use row slot. Good.

Maybe type `editing` in dialog placeholder `:placeholder="editing ? editing.apiKey : '请输入 API Key'"` will be `string | null`; okay.

Now test fail "编辑时显示掩码" after fix: placeholder should be `****abcd`. Good.

But wait `editing` is `ref<AiProvider | null>`. In template, `editing ? editing.apiKey : ...` where editing unwrapped. TypeScript in template may not know `editing` non-null in ternary? It should.

Need maybe `v-model="form.protocol"` el-select emits string, okay.

Now tests use `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic');` Fine.

Potential issue with `buttonByText(wrapper, '编辑')`: There may be two '编辑' buttons? only one provider. fine.

Potential issue with `buttonByText` exact text `'测试连接'`; button text may include spaces? Element Plus button renders `<span>测试连接</span>`, trim okay. fine.

Now maybe `wrapper.find('.el-switch').trigger('click')` works. Good.

Need maybe `switchInput.element.checked` after `await wrapper.find('.el-switch').trigger('click')`; the `switchInput` is a DOMWrapper returned before click but element same. Should update. Fine.

Now final files. For InitView maybe no change except maybe retain. But perhaps need adjust test to not include `enabled`? No.

We need output entire file content. For InitView.spec and InitView.vue, output current content unchanged? The task says on basis of current worktree. We can output same as provided. But ensure no hidden errors. Fine.

We need maybe update InitView.vue? The audit P1 not a hard failure. But `confirmDanger` call okay. Button type danger okay for dangerous operation. No change.

Let's produce JSON.

Need mention self_review: DoD: UI migration uses Element Plus; no Base components; ElMessage; confirmDanger before reset; password show-password; unique primary buttons; tests no teleport stubs, mount ElementPlus; API calls unchanged; permissions preserved; Chinese states; v-for/v-if fixed; typed row slots. Note out-of-scope typecheck errors could remain. concerns mention.

Let's produce.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/InitView.vue","apps/web/src/views/settings/InitView.spec.ts","apps/web/src/views/settings/AiSettingsView.vue","apps/web/src/views/settings/AiSettingsView.spec.ts"],"needs":[],"concerns":["上一轮 typecheck 报错中包含 apps/web/src/views/settings/OrgUnitsView.vue 与 apps/web/src/views/settings/WorkTypesView.vue 的 DefaultRow 类型错误，均为本任务禁止修改的文件；本次仅修复允许范围内的 AiSettingsView 行类型与模板问题，若这些外部文件当前工作树仍报错，typecheck 无法单凭本任务变为全绿。","InitView 恢复默认按钮保留 type=\"danger\"，符合危险操作二次确认规范（已先 await confirmDanger）。"],"self_review":"已按 DoD 逐项自查：两个页面均使用 Element Plus 组件且不再引用 components/base 或 components/form；提示使用 ElMessage；恢复默认前 await confirmDanger 且取消不执行 resetBaseline；API Key 输入框 type=password 并 show-password；各区域仅一个 type=primary 主按钮；权限行为保持；状态/协议显示中文；测试文件不 stub Teleport，挂载 ElementPlus；修复 AiSettingsView v-for 与 v-if 混用导致 lint error，改用 computed 过滤数组；修复 el-table 插槽 row 类型导致 typecheck error，显式标注 AiProvider/AiModel；保留全部现有测试用例名与断言意图。"}
```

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

function openEdit(provider: AiProvider): void {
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
    const payload = {
      name: form.name.trim(),
      protocol: form.protocol,
      baseUrl: form.baseUrl.trim(),
      timeoutMs: Number(form.timeoutMs),
      retries: Number(form.retries),
      ...(form.apiKey ? { apiKey: form.apiKey } : {}),
    };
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

async function toggleProvider(provider: AiProvider): Promise<void> {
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

async function runTest(provider: AiProvider): Promise<void> {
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

function formatContext(value: number): string {
  return value >= 1000000 ? `${value / 1000000}M` : `${value}`;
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
            <template #default="{ row }: { row: AiProvider }">
              <el-tag :type="row.enabled ? 'success' : 'info'" size="small">
                {{ row.enabled ? '已启用' : '未启用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="protocol" label="协议" width="140" />
          <el-table-column
            prop="baseUrl"
            label="Base URL"
            min-width="180"
            show-overflow-tooltip
          />
          <el-table-column prop="apiKey" label="Key" width="120" />
          <el-table-column label="超时" width="100">
            <template #default="{ row }: { row: AiProvider }">
              {{ row.timeoutMs }}ms
            </template>
          </el-table-column>
          <el-table-column prop="retries" label="重试" width="80" />
          <el-table-column label="操作" width="250">
            <template #default="{ row }: { row: AiProvider }">
              <el-button
                size="small"
                :disabled="row.apiKey === '****'"
                @click="toggleProvider(row)"
              >
                {{ row.enabled ? '停用' : '启用' }}
              </el-button>
              <el-button size="small" @click="openEdit(row)">
                编辑
              </el-button>
              <el-button
                size="small"
                type="primary"
                :loading="testing[row.id] ?? false"
                :disabled="testing[row.id] ?? false"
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
            <template #default="{ row }: { row: AiModel }">
              {{ formatContext(row.contextWindow) }}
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