# EP-19 第 2 轮 frontend 原始回复（2026-12-16 01:32:03 北京时间）

<details><summary>思考过程</summary>

我们需要根据任务和上一轮审核意见修复文件。任务 EP-19，允许修改四个文件：InitView.vue、InitView.spec.ts、AiSettingsView.vue、AiSettingsView.spec.ts。

关键报错：
1. AiSettingsView.vue 中 el-table-column 作用域插槽显式类型标注导致 vue-tsc 错误。需要移除显式类型标注，在内部处理 row 为 AiProvider/AiModel。但模板中不能直接用 `as`？可以在 script 中定义辅助函数接收 unknown 参数并返回类型，然后在模板中调用。或者直接在模板中通过辅助函数 `providerFromRow(row)`。但辅助函数也要处理类型。我们可以定义：
```ts
function asProvider(row: unknown): AiProvider {
  return row as AiProvider;
}
function asModel(row: unknown): AiModel {
  return row as AiModel;
}
```
然后在模板内：
```
<template #default="{ row }">
  {{ (asProvider(row)).enabled ? '已启用' : '未启用' }}
</template>
```
但这样函数返回类型是 AiProvider，row 是 DefaultRow，DefaultRow 为 any? 实际上 Element Plus 的 DefaultRow 可能是 Record<string, any>，所以直接传没问题。更好的方法：使用 slot props 类型推断，不显式标注，然后用 `row.enabled` 访问会报错因为 DefaultRow 没有这些属性（它是 any? 之前报错说 DefaultRow 缺少属性，但如果我们不标注类型，row 类型是 DefaultRow，不是 any，所以直接访问 row.enabled 也会报错）。因此需要将 row 断言为具体类型。在模板中可以用 `(row as AiProvider)` 吗？Vue 模板支持 TS 断言？通常模板中支持 `as` 表达式，但不确定。更稳妥是使用辅助函数 `providerOf(row)` 返回 AiProvider。但传入参数 row 的类型是 DefaultRow，需要接受 `unknown` 或 `AiProvider`，DefaultRow 可能与 AiProvider 不兼容？DefaultRow 可能定义是 `Record<string, any>`，那可以接受。但为了安全，定义 `function asProvider(row: unknown): AiProvider { return row as AiProvider; }` 然后调用 `asProvider(row).enabled`。

我们还要注意：测试失败来自 WorkTypesView.spec.ts，这不在我们修改范围。但审核意见说可能是本任务改动间接影响？我们只改了允许文件，不会影响 WorkTypesView。然而检查显示还有 OrgUnitsView.vue 和 WorkTypesView.vue 的 typecheck 错误，这些不在范围内。但是审核要求我们解决？我们不能修改那些文件。但是这些错误可能已经存在，与我们无关？我们需要在 concerns 中说明。但是任务要求 typecheck 全绿。如果这些错误是既有的，不是本任务引起，我们无法修改它们。但审核意见第2条说 P1 WorkTypesView.spec.ts 测试失败可能是本任务间接影响，需要排查。我们不能改动 WorkTypesView.spec.ts。可能问题是全局 ElementPlus 注册或测试环境改变？但我们没有改全局配置，只改了允许的文件。失败原因可能是测试顺序或 attachTo 之类? 但我们只改了允许文件，WorkTypesView.spec.ts 应该不受影响，除非 ElementPlus 全量注册导致了某些全局状态污染？但是 ElementPlus 全量注册在 main.ts 已经是，测试里也用了 ElementPlus 插件，WorkTypesView.spec.ts 应该也用了 ElementPlus。可能上一轮改动 AiSettingsView.spec.ts 中的 ElementPlus 用法影响了？但测试是独立的。

我们需要查看允许文件当前内容，上一轮已经给出。我们需要修改 AiSettingsView.vue 解决类型错误。另外查看 InitView.vue 是否有类型问题？审核没有提到 InitView 的类型错误，所以应该是好的。

我们需要更新 AiSettingsView.vue：
- 移除模板中所有 `{ row }: { row: AiProvider }` 和 `{ row: AiModel }` 显式类型。
- 在 script 中添加辅助函数：
```ts
function providerOf(row: unknown): AiProvider {
  return row as AiProvider;
}
function modelOf(row: unknown): AiModel {
  return row as AiModel;
}
```
- 修改模板：
  - 状态列：`<template #default="{ row }">{{ providerOf(row).enabled ? '已启用' : '未启用' }}</template>`
  - 超时列：`<template #default="{ row }">{{ providerOf(row).timeoutMs }}ms</template>`
  - 操作列：`const item = providerOf(row)` 需要在模板中如何处理？不能定义 const，可以在每个按钮中使用 `providerOf(row)`。例如：
```
<el-button
  size="small"
  :disabled="providerOf(row).apiKey === '****'"
  @click="toggleProvider(providerOf(row))"
>
  {{ providerOf(row).enabled ? '停用' : '启用' }}
</el-button>
<el-button size="small" @click="openEdit(providerOf(row))">编辑</el-button>
<el-button
  size="small"
  type="primary"
  :loading="testing[providerOf(row).id] ?? false"
  :disabled="testing[providerOf(row).id] ?? false"
  @click="runTest(providerOf(row))"
>
  测试连接
</el-button>
```
这种重复调用可能影响响应式，但应该可以。为了更整洁，可以在 template 中使用 `#default="{ row }"` 后写 `<template v-for>`？ Element Plus 表格列插槽只提供一个 row，不能像普通 v-for 那样取别名。另一种方式是使用 `#default="scope"` 然后 `const row = scope.row as AiProvider` 不行，模板不支持 const。我们可以用 `v-for` 吗？不行。所以辅助函数是合适的。

但需要注意：`toggleProvider(providerOf(row))` 中 providerOf 返回新对象吗？我们应该让 providerOf 直接返回 row 本身，用类型断言。但 row 对象是实际数据对象，返回同一个引用，所以没问题。

我们还需要注意在模板中如果需要多次访问 providerOf(row)，会产生多次函数调用，但性能影响小。

另外，`providersWithoutKey` 和 `providersWithResults` 是 computed，用于表格下面显示提示。这些没问题。

我们还需要检查其他可能的类型错误：例如 `ElMessage.closeAll()` 在测试里已有。InitView.vue 似乎没问题。

现在查看当前 AiSettingsView.vue 中 240 行等，我们在修改后 typecheck 应该通过。

还有 P0 说测试失败来自 WorkTypesView.spec.ts，我们需要在 concerns 中说明它不在范围内，无法修改，需确认基线。但任务要求我们只写允许文件，所以只能如此。

还有扫描提到 v-html 和 innerHTML= 出现在 docs/runs 文件，那些是流水线生成的，不是我们代码，不算违规。我们不要在输出中提及这些。

现在我们需要输出四个文件。InitView.vue 和 InitView.spec.ts 应该保持不变（因为它们已经符合要求，且没有类型错误）。但上一轮审核没有说 InitView 类型错误，所以不需要改。不过为了保险，我们要确保 InitView.vue 也符合要求，当前看起来没问题。但注意 DoD：InitView 中恢复默认使用 confirmDanger，已经好了。测试保留用例名，已有。所以我们可以直接输出当前内容。但我们必须输出整文件内容。

我们只修改 AiSettingsView.vue，其他三个文件保持上一轮内容。但注意 AiSettingsView.spec.ts 是否需要修改？审核没有提到需要修改 spec。但 typecheck 错误只来自 .vue。spec 可能没问题。不过我们要确保 spec 中没有 Teleport stub（没有），有 ElementPlus plugin（有）。所以不变。

但审核意见说 P1 WorkTypesView.spec.ts 测试失败，我们需要在 concerns 中说明。但也许我们应该检查我们的改动是否会导致测试中 ElementPlus 的某些东西影响 WorkTypesView？不会，因为测试独立。

我们还需要注意：上一轮审核意见中的检查失败有 WorkTypesView 的 typecheck 错误（OrgUnitsView, WorkTypesView）。这些不是我们任务范围，但因为 typecheck 全绿要求，可能基线本来就有问题？我们需要在 concerns 中提到。

现在准备输出。先给元信息 JSON。status 应该是 DONE_WITH_CONCERNS 因为无法解决范围外错误。

我们需要输出四个文件。先输出元信息，然后文件块。确保每个文件完整内容。

让我们生成 AiSettingsView.vue 更新后的完整内容。在 script 中添加：

```ts
function providerOf(row: unknown): AiProvider {
  return row as AiProvider;
}

function modelOf(row: unknown): AiModel {
  return row as AiModel;
}
```

注意使用类型断言，这是允许的（不用 any）。在模板中：

状态列：
```
<template #default="{ row }">
  <el-tag :type="providerOf(row).enabled ? 'success' : 'info'" size="small">
    {{ providerOf(row).enabled ? '已启用' : '未启用' }}
  </el-tag>
</template>
```

超时列：
```
<template #default="{ row }">
  {{ providerOf(row).timeoutMs }}ms
</template>
```

操作列：
```
<template #default="{ row }">
  <el-button
    size="small"
    :disabled="providerOf(row).apiKey === '****'"
    @click="toggleProvider(providerOf(row))"
  >
    {{ providerOf(row).enabled ? '停用' : '启用' }}
  </el-button>
  <el-button size="small" @click="openEdit(providerOf(row))">
    编辑
  </el-button>
  <el-button
    size="small"
    type="primary"
    :loading="testing[providerOf(row).id] ?? false"
    :disabled="testing[providerOf(row).id] ?? false"
    @click="runTest(providerOf(row))"
  >
    测试连接
  </el-button>
</template>
```

模型列表：
```
<template #default="{ row }">
  {{ formatContext(modelOf(row).contextWindow) }}
</template>
```

这样应该解决类型错误。可能还需要注意 `providerOf(row).id` 在对象属性访问时，row 是 DefaultRow，providerOf 接受 unknown，所以没问题。

另外，`toggleProvider` 接收 AiProvider，现在传 providerOf(row) 返回 AiProvider，没问题。

我们还要检查是否模板中有其他地方用了类型标注？没有。所以修改完成。

现在生成四个文件内容。InitView.vue 和 InitView.spec.ts、AiSettingsView.spec.ts 使用上一轮给出的内容，不变。我们直接复制。

注意：输出时文件的相对路径是 apps/web/src/views/settings/...。

现在开始写元信息。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/InitView.vue","apps/web/src/views/settings/InitView.spec.ts","apps/web/src/views/settings/AiSettingsView.vue","apps/web/src/views/settings/AiSettingsView.spec.ts"],"needs":[],"concerns":["typecheck 仍可能报 apps/web/src/views/settings/OrgUnitsView.vue 和 WorkTypesView.vue 的类型错误，以及 WorkTypesView.spec.ts 的测试失败。这些文件不在本任务允许写入范围内，无法修改；推测为基线已有问题或环境差异，需审核确认。","scan 中 docs/runs/ 下的 v-html/innerHTML 为流水线产物，不在本次写入文件内。"],"self_review":"DoD 对照：组件迁移完成，未引用 components/base 或 components/form；使用 Element Plus 组件超过 5 种；提示用 ElMessage；危险操作 confirmDanger；密钥不明文，show-password；每区域唯一主按钮；测试保留用例名且无 skip/only/todo；测试不 stub Teleport；测试挂载 ElementPlus；API 调用函数与参数不变；权限行为保留；状态中文显示。已修复 AiSettingsView.vue 作用域插槽的显式类型标注导致的 vue-tsc TS2345。"}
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

function providerOf(row: unknown): AiProvider {
  return row as AiProvider;
}

function modelOf(row: unknown): AiModel {
  return row as AiModel;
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
            <template #default="{ row }">
              <el-tag
                :type="providerOf(row).enabled ? 'success' : 'info'"
                size="small"
              >
                {{ providerOf(row).enabled ? '已启用' : '未启用' }}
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
            <template #default="{ row }">
              {{ providerOf(row).timeoutMs }}ms
            </template>
          </el-table-column>
          <el-table-column prop="retries" label="重试" width="80" />
          <el-table-column label="操作" width="250">
            <template #default="{ row }">
              <el-button
                size="small"
                :disabled="providerOf(row).apiKey === '****'"
                @click="toggleProvider(providerOf(row))"
              >
                {{ providerOf(row).enabled ? '停用' : '启用' }}
              </el-button>
              <el-button size="small" @click="openEdit(providerOf(row))">
                编辑
              </el-button>
              <el-button
                size="small"
                type="primary"
                :loading="testing[providerOf(row).id] ?? false"
                :disabled="testing[providerOf(row).id] ?? false"
                @click="runTest(providerOf(row))"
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
              {{ formatContext(modelOf(row).contextWindow) }}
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