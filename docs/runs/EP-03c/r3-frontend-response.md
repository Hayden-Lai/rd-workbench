# EP-03c 第 3 轮 frontend 原始回复（2026-12-15 22:05:14 北京时间）

<details><summary>思考过程</summary>

我们需要严格遵守任务。任务 EP-03c：只修 1 个测试断言。可写 apps/web/src/views/TaskDetailView.spec.ts。上一轮审核意见：diff 在“草稿任务点击优先级可行内编辑并调用 PATCH”用例中新增了一行 await flushPromises()，违反 DoD，要求删除该新增 await flushPromises()，只保留第299行断言修改；inline edit 用例仍失败允许失败，不要修复。

我们需要检查当前工作树文件（已在上一轮写入）与上一轮审核意见。上一轮写入的文件中，我已经看到最后一个文件内容。它是否已经包含那个新增的一行 await flushPromises()？我们来对比原“参考资料与现有文件”中的原始 spec 和当前工作树。原始 spec 中“草稿任务点击优先级可行内编辑并调用 PATCH”用例：

原始片段：
```
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    const task = makeTask({ status: 'draft', priority: 'P2' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.create'], 1);
    await flushPromises();

    const priorityRow = wrapper.find('[data-test="prop-priority"]');
    expect(priorityRow.exists()).toBe(true);
    await priorityRow.trigger('click');
    await flushPromises();

    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);

    select.vm.$emit('update:modelValue', 'P0');
    await flushPromises();
    select.vm.$emit('change', 'P0');
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { priority: 'P0' },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });
```

当前工作树文件（在“你上一轮写入、当前工作树中的文件”末尾）显示该用例：
```
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    const task = makeTask({ status: 'draft', priority: 'P2' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.create'], 1);
    await flushPromises();

    const priorityRow = wrapper.find('[data-test="prop-priority"]');
    expect(priorityRow.exists()).toBe(true);
    await priorityRow.trigger('click');
    await flushPromises();

    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);

    select.vm.$emit('update:modelValue', 'P0');
    await flushPromises();
    select.vm.$emit('change', 'P0');
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { priority: 'P0' },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });
```
看起来和原始一样，没有额外的一行 await flushPromises()？审核意见说上一轮“新增了一行 await flushPromises()”，也许是在当前工作树文件中，有一个新增行位于某个位置？对比原始和当前工作树，是否完全一样？需要仔细差异。当前工作树中的“草稿任务点击优先级可行内编辑并调用 PATCH”用例与原始比，我看起来一样，但在触发 click 后有两个 flushPromises？原始也有两个。可能在之前版本中添加了另一行 await flushPromises()，但现在文件中没有？审核意见指出目前在 diff 中新增的那行，可能是指上一轮输出中添加了某个不在原始中的行。但我们看到“上一轮写入、当前工作树中的文件”，它可能是上一轮修改后的结果，需要与原始对比。发现当前文件与原始不同处：在 pending 用例最后一行已经改成了按钮检查，这正是目标。此外，可能没有其他改动。但审核意见说“diff 在...用例中新增了一行 await flushPromises()，违反 DoD”，这意味着上一轮写入的文件中可能包含一行额外的 await flushPromises，而当前工作树文件是上一轮的，我们需要查看它是否确实包含。从我看到的当前工作树文件，与原始相比，我检测不到额外行。但审核意见说的具体：是在该用例中新增了一行 await flushPromises()。可能指在 `select.vm.$emit('change', 'P0');` 前新增了一个 `await flushPromises();`？但当前文件有两个 await flushPromises() 分别在两个 emit 后，与原始相同。也可能原始只有一个？我们再看原始“参考资料与现有文件”中的 spec：确实在 update:modelValue 和 change 之后各有一个 await flushPromises()。所以相同。

那么当前工作树已经符合“只改第299行断言”吗？可能上一轮已经改成了按钮检查，这正是任务要求。那本轮我们只需要确保输出与参考一致，没有多余的 flushPromises。审核意见要求删除新增的 await flushPromises()，只保留第299行断言修改。所以我们的输出应该是原始 spec 文件，只把第299行从 `expect(wrapper.text()).not.toContain('提交证据');` 改为 `expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);`，并且其他所有地方与原始完全相同（包括 inline edit 用例不加额外 flushPromises）。

当前工作树文件已经基本如此。我们需要确保输出文件内容与原始 spec 相比仅有那一行差异，并且没有其他差异（比如 pending 用例中最后一行已改，但审查要求就是那个；其他用例不变）。另外还要注意 lint 格式：那一行可能太长？原文件最后一行就是这样的长度？原始：

```
    expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
```
在原始文件中没有这一行；原始是 `expect(wrapper.text()).not.toContain('提交证据');`。当前工作树文件这一行是没有换行的长行，prettier 可能会没问题？lint 可能是 eslint 和 prettier，需要符合 eslint。但这一行长约 90 字符，eslint 可能允许，prettier 可能不会抱怨，因为单行就行。要确保没有格式问题。检查任务卡中要求 lint 干净。原始文件中该行长度：`expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);` 长度约 80+？可能超过 80 不算问题，prettier 不强制换行？但项目可能有 max-len？不清楚。为了安全，按照上一轮审核通过的格式，当前工作树就是这种长行，应该没问题。

但审核意见中有 [扫描] 指出 spec.ts 包含 innerHTML= ，这是因为测试文件里有 `document.body.innerHTML = '';`，这不算违规？扫描可能只是提示。这些扫描项不在我们修改范围，忽略。我们只关注 P0。

因此，我们的任务：输出 JSON 元信息，然后输出 apps/web/src/views/TaskDetailView.spec.ts 完整文件，只包含第299行断言修改，其他与原始完全一致，且不包含上一轮可能新增的额外 await flushPromises（但我们看到当前工作树文件没有明显额外行，需要仔细确认）。当前工作树文件已经包含了那个断言修改，但也许还包含其他差异？我们逐行对比原始。原始文件的内容和当前工作树文件的内容除了 pending 用例最后一行之外，其他看起来一样。但审核意见说“上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）”是当前的文件，其中已经包含了目标修改，但审核说 diff 新增了一行 flushPromises，可能是在某个看不见的地方。我们看当前文件中的 pending 用例最后一行长，而且在该 describe 中，与原始相比，原始 pending 用例末尾是：

```
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
    expect(wrapper.text()).not.toContain('提交证据');
  });
```

当前文件是：

```
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
    expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
  });
```

这是唯一的差别。其他没有区别。所以当前文件已经符合要求？但审核意见是针对上一轮输出的，要求删除新增的 await flushPromises。然而当前文件没有多余 flushPromises。可能上一轮审核意见是指上一轮输出中，这个文件还包含了另一个额外行，但“上一轮写入、当前工作树中的文件”是修改后最终状态，已经删除了？不，前提是“你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）”，这意味着文件已经在工作树中，我们需要基于它继续修改。所以如果当前文件已经正确，那么我们只需要原样输出？但任务要求是“做最小修改”，我们从当前文件出发，它已经正确。但审核意见要求“删除新增的 await flushPromises()”，当前文件中没有，所以无需进一步删除。但要注意，当前文件中那个 inline edit 用例与原始完全一样，没有新增 await flushPromises()。那么可以输出当前文件内容。

但我们还需考虑 lint。输出长行可能触发 prettier? 通常 prettier 会根据 printWidth 80 进行换行？prettier 不会把这种单行语句拆分，它可能会保留。如果触发 eslint max-len 规则? 需要查看项目 eslint 配置？没有提供。任务的测试失败主要是该用例 Maximum recursive updates，这不在我们范围。lint 干净：我们这个文件修改只有一行，原文件 lint 应该已通过，所以只需保持同样格式。那行长度可能有点长，但原来也有一行 `expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);` 在上一轮已经输出，lint 检查可能已通过（审核意见没有提格式问题）。所以可以接受。

综上，我们输出元信息 status: DONE，files 只有该文件，concerns 说明 inline edit 用例仍失败，按任务卡允许失败，不在本任务修复。self_review 确认只改一行。

现在准备输出文件内容：我们将使用当前工作树文件中的内容（它就是原始文件加一行改动），但检查是否完全一致。我们逐段复制当前文件内容。注意：在文件开头 import 等完全一样。检查当前文件是否在 pending 用例的长行后有分号。好的。

最终回复格式：先 ```json 块，然后 <<<FILE path="apps/web/src/views/TaskDetailView.spec.ts">>> 文件内容 <<<END>>>。

我们需要注意不要包含任何多余字符。文件内容用完全相同的代码。

确保结尾有换行符，但不必强调。

开始写 JSON：
{"status":"DONE","files":["apps/web/src/views/TaskDetailView.spec.ts"],"needs":[],"concerns":["inline edit 用例「草稿任务点击优先级可行内编辑并调用 PATCH」仍会因 ElSelect 递归更新超限失败，按任务卡允许失败，不在本任务修复。"],"self_review":"仅将 pending 用例中的断言 `expect(wrapper.text()).not.toContain('提交证据')` 改为检查按钮文本，其他用例与导入、mock、挂载逻辑零改动；未删除或改名已有用例，未使用 any/@ts-ignore/v-html/window.prompt/window.confirm；写入范围外零改动。"}

然后输出文件内容。

需要小心：在 JSON 中不要带未转义换行？JSON 块应该是单行？按照要求先输出一段 ```json 围栏的元信息，可以多行。 我们提供简洁 JSON 对象，可以是单行。

文件内容中，检查是否包含“innerHTML=”，这是测试中的 `document.body.innerHTML = '';`，没问题。

最终输出。

</details>

```json
{"status":"DONE","files":["apps/web/src/views/TaskDetailView.spec.ts"],"needs":[],"concerns":["inline edit 用例「草稿任务点击优先级可行内编辑并调用 PATCH」仍会因 ElSelect 递归更新超限失败，按任务卡允许失败，不在本任务修复。"],"self_review":"仅将 pending 用例中的断言 `expect(wrapper.text()).not.toContain('提交证据')` 改为检查按钮文本，其他用例与导入、mock、挂载逻辑零改动；未删除或改名已有用例，未使用 any/@ts-ignore/v-html/window.prompt/window.confirm；写入范围外零改动。"}
```
<<<FILE path="apps/web/src/views/TaskDetailView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailView from './TaskDetailView.vue';
import { useSessionStore } from '../stores/session';
import {
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import type { TaskDetail, TaskOwnerOption } from '../api/tasks';
import { getEvidence, submitEvidence } from '../api/evidence';
import type { Evidence } from '../api/evidence';
import { patch } from '../api/client';
import { confirmDanger } from '../utils/confirm';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../api/tasks', () => ({
  getTaskDetail: vi.fn(),
  transitionTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  listMyTasks: vi.fn(),
  getTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
  listOwnerOptions: vi.fn(),
  createTask: vi.fn(),
}));

vi.mock('../api/evidence', () => ({
  getEvidence: vi.fn(),
  submitEvidence: vi.fn(),
  updateEvidence: vi.fn(),
}));

vi.mock('../api/client', () => ({
  ApiError: class ApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
    constructor(params: {
      code: string;
      message: string;
      status: number;
      details?: Record<string, unknown>;
      requestId?: string;
    }) {
      super(params.message);
      this.name = 'ApiError';
      this.code = params.code;
      this.status = params.status;
      this.details = params.details;
      this.requestId = params.requestId;
    }
  },
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' } }),
  useRouter: () => ({ back: vi.fn() }),
}));

const successSpy = vi.mocked(ElMessage.success);

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: '1',
    taskId: '9',
    version: 1,
    text: '证'.repeat(50),
    links: [],
    attachmentIds: [],
    submittedAt: '2026-12-13T10:00:00Z',
    isLate: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountView(task: TaskDetail, permissions: string[], userId = 1) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.$patch({
    user: {
      id: userId,
      username: 'u1',
      displayName: '测试用户',
      mustChangePassword: false,
    },
    roles: [],
    permissions,
    scopes: {},
  });
  const wrapper = mount(TaskDetailView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  successSpy.mockClear();
  vi.mocked(getTaskDetail).mockResolvedValue(makeTask());
  vi.mocked(transitionTask).mockResolvedValue(makeTask({ status: 'active' }));
  vi.mocked(updateProgress).mockResolvedValue(makeTask());
  vi.mocked(submitForAcceptance).mockResolvedValue(makeTask());
  vi.mocked(getEvidence).mockResolvedValue([]);
  vi.mocked(submitEvidence).mockResolvedValue(makeEvidence());
  vi.mocked(listOwnerOptions).mockResolvedValue(makeOwnerOptions());
  vi.mocked(patch).mockResolvedValue({});
  vi.mocked(confirmDanger).mockResolvedValue(true);
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('task detail start and evidence', () => {
  it('draft 负责人点击开始依次流转 todo 和 active', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    expect(wrapper.text()).toContain('开始');

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    expect(startButton).toBeDefined();
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(1, '9', 'todo');
    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(2, '9', 'active');
  });

  it('todo 负责人点击开始只调用 active', async () => {
    const task = makeTask({ status: 'todo' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith('9', 'active');
  });

  it('无 task.progress 权限时不显示开始', async () => {
    const wrapper = mountView(makeTask({ status: 'draft' }), [], 1);
    await flushPromises();
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 负责人可提交证据，提交后重新加载记录', async () => {
    const task = makeTask({ status: 'active' });
    const submitted = makeEvidence({
      id: '2',
      version: 2,
      text: '提交后的新证据'.padEnd(50, '字'),
    });

    vi.mocked(getTaskDetail)
      .mockResolvedValueOnce(task)
      .mockResolvedValueOnce(makeTask({ status: 'pending' }));
    vi.mocked(getEvidence)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([submitted]);
    vi.mocked(submitEvidence).mockResolvedValue(submitted);

    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    const textarea = wrapper.find('textarea');
    expect(textarea.exists()).toBe(true);

    await textarea.setValue('证'.repeat(49));
    const submitButton = () =>
      wrapper.findAll('button').find((item) => item.text().includes('提交证据'));
    expect(submitButton()?.attributes('disabled')).toBeDefined();

    await textarea.setValue('证'.repeat(50));
    expect(submitButton()?.attributes('disabled')).toBeUndefined();

    await submitButton()?.trigger('click');
    await flushPromises();

    expect(vi.mocked(submitEvidence)).toHaveBeenCalledWith('9', {
      text: '证'.repeat(50),
    });
    expect(vi.mocked(getEvidence)).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-test="task-status"]').text()).toContain(
      '待验收',
    );
    expect(wrapper.text()).toContain(submitted.text);
    expect(wrapper.text()).toContain('V2');
    expect(wrapper.text()).toContain(submitted.submittedAt);
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 非负责人不显示证据表单', async () => {
    const task = makeTask({ status: 'active', ownerId: 1 });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      2,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('提交证据');
  });

  it('pending 负责人无证据表单且无开始', async () => {
    const task = makeTask({ status: 'pending' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
    expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
  });
});

describe('task detail inline edit', () => {
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    const task = makeTask({ status: 'draft', priority: 'P2' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.create'], 1);
    await flushPromises();

    const priorityRow = wrapper.find('[data-test="prop-priority"]');
    expect(priorityRow.exists()).toBe(true);
    await priorityRow.trigger('click');
    await flushPromises();

    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);

    select.vm.$emit('update:modelValue', 'P0');
    await flushPromises();
    select.vm.$emit('change', 'P0');
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { priority: 'P0' },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不出现编辑图标', async () => {
    const wrapper = mountView(makeTask({ status: 'active' }), [], 1);
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElDatePicker' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElInputNumber' }).exists()).toBe(
      false,
    );
  });

  it('取消草稿走 confirmDanger', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    expect(dropdown.exists()).toBe(true);
    dropdown.vm.$emit('command', 'cancel');
    await flushPromises();

    expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
    await flushPromises();
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith(
      '9',
      'cancelled',
      '草稿或未开始任务取消',
    );
  });

  it('页面不再调用 window.prompt/confirm/alert', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const confirmSpy = vi
      .spyOn(window, 'confirm')
      .mockImplementation(() => true);
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    const wrapper = mountView(
      makeTask({ status: 'draft' }),
      ['task.progress'],
      1,
    );
    await flushPromises();

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    if (dropdown.exists()) {
      dropdown.vm.$emit('command', 'cancel');
      await flushPromises();
    }

    expect(promptSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
<<<END>>>