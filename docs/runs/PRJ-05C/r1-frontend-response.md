# PRJ-05C 第 1 轮 frontend 原始回复（2026-12-16 03:00:12 北京时间）

<details><summary>思考过程</summary>

我们已经收到任务。现在要基于上一轮的工作树文件，解决审核意见和检查报错。我们只能修改允许范围内的三个文件：
- apps/web/src/views/projects/ProjectDetailView.vue
- apps/web/src/views/projects/ProjectDetailView.spec.ts
- apps/web/src/api/projects.ts

审核意见：
- P0: spec 导入路径修正为 ../../api/client 和 ../../api/projects。而且原来是 mock 了 '../../api/projects' 的模块，现在改为不要 mock api/projects，而是 mock '../../api/client' 的 get 方法，或者使用 vi.spyOn 对真实模块函数 mock。但我们的 api/projects.ts 内部使用 get 来请求。我们如果 mock 掉 client 的 get，则 api/projects 的真实函数逻辑会执行，从而可以测试 api 层归一化。但是 spec 的主要目的是组件测试，需要控制 getProject/listProjectTasks/listProjectStatusLogs 返回值。如果我们直接 mock client 的 get，那么组件调用 api/projects 的真实函数，它们会调用 get。这样我们可以在测试中 mock get 返回，并测试真实 api 映射逻辑，也间接测试组件。但组件测试需要 api 函数的类型返回。这可行：mock '../../api/client' 导出 ApiError 和 get。然后直接使用真实的 api/projects 模块。组件通过真实 api/projects 函数调用 get，get 被 mock，按路径返回固定数据。但测试中目前用 vi.mocked(getProject) 等。如果我们直接 mock client 的 get，就不需要 mock api/projects，而是导入真实的 getProject/listProjectTasks/listProjectStatusLogs？这些函数不是可 mock 的，它们是真实的。我们需要在 beforeEach 中设置 get 的返回。现有 spec 中大量使用 vi.mocked(getProject) 来 mock 返回值。如果改成 mock get 的方式，我们需要重构 spec 中的 mock 设置：vi.mocked(get).mockImplementation(async (path) => { ... }) 或分别 mock 路径。这比较麻烦，但是符合要求。或者我们可以使用 vi.spyOn 对真实模块函数进行 mock。注意：vi.spyOn 需要模块的导出是对象并且函数属性可替换。ES module 的导出可能是只读的，但 Vitest 中 vi.spyOn 可以处理。通常 vi.spyOn(await import('../api/projects'), 'getProject') 可能不能直接替换。而在组件中 import 函数绑定，vi.spyOn 可能不会生效。更可靠的是 mock client get。

我们需要在 spec 中 mock '../../api/client'，提供 get 函数，然后让真实 api/projects 走这个 get。这样组件使用真实 api/projects。在测试中，我们可以直接调用 vi.mocked(get).mockResolvedValueOnce(...) 或 mockImplementation 按 URL 返回数据。但我们要返回的是 ProjectDetail、tasks、logs。get 的返回类型泛型，但实际返回 unknown。我们可以 mock get 为 vi.fn(async (path: string) => { ... })。注意 api/projects.ts 中 getProject 调用了 get<ProjectDetail>(...) 然后 normalizeProjectDetail(asRecord(row))。如果我们 mock get 返回对象，真实归一化逻辑会处理，这其实很好。

我们需要在测试中模拟多个请求的返回。由于组件在 load 中并发请求三个接口，get 会被调用三次，路径不同。我们需要按路径返回不同数据。

另外，我们需要解决 P1 错误：组件在 load 中使用 Promise.allSettled 并发请求，当 getProject 成功但 listProjectTasks 失败时，error 被设置但页面仍显示项目详情。因为 v-else-if 顺序：loading false，notFound false，然后 error 存在，页面会进入 error 分支而不是 project 分支？模板中 v-if loading, v-else-if notFound, v-else-if error, v-else-if project。如果 error 非空，页面显示错误态，而不是项目。但当前 load 在 detail 成功但 task 失败时设置了 error，所以页面会进入错误态，不会显示详情。但 spec 中有用例「show_points=false 时任务页签无积分列」等，在这些用例中 detail 成功、tasks 成功、logs 成功，error 空。所以 P1 关于错误处理可能已经被模板顺序解决？审核意见说“页面仍显示项目详情，错误提示可能被忽略”，因为 load 中 detail 成功后即便 task 失败也是 error.value 被设置了，模板会显示 error 分支，不会显示项目详情，但也算错误态。审核员认为“至少显示非阻塞警告”。我们要么在 detail 成功但 task/logs 失败时也展示项目详情+非阻塞警告，要么就保持现状但确保错误信息不被静默。审核意见建议明确错误处理策略：若任一关键请求失败，应展示错误态或至少显示非阻塞警告。目前 spec 的用例中没有覆盖 detail 成功但 tasks 失败的情况（只有 detail 失败）。如果我们要达到“若任一关键请求失败，应展示错误态”，当前实现其实可以：在 detail 成功但 task 失败时设置 error，页面进入错误态。这会导致无法查看详情，可能不是最佳。但规格 5.8 中的加载逻辑：Promise.all 任一失败进入 catch，显示错误态。不过之前的实现用 Promise.allSettled 是因为要处理 status logs 静默失败（规格说状态日志失败静默成功）。但审核员认为 statusLogs 失败不应静默吞掉，至少非阻塞警告。规格说「状态日志加载失败不影响主内容显示（静默失败，显示「暂无状态变更记录」）」。这与审核意见冲突，但审核意见 P1 要求至少非阻塞警告。但由于规格 5.8 原文：状态日志加载失败不影响主内容显示（静默失败，显示「暂无状态变更记录」），这是明确要求。审核员却说要避免静默失败。这可能是因为上一轮实现违背了五态？五态包含“错误”，但 status logs 失败被静默，可能不符合五态。不过我们需要按审核意见解决。我们可以保留 status logs 静默失败但展示原始消息？规格明确静默，但审核员要求避免静默失败，可能接受非阻塞警告（比如 el-alert warning）。但在详情页中头部如果显示非阻塞警告，会不会影响测试？测试用例 14 状态日志为空显示暂无状态变更记录，如果失败我们可能显示警告而不是“暂无”。测试里没有 statusLogs 失败的用例，所以可以改。关键是 detail 成功但 task 失败，我们应返回错误态（与规格一致）还是显示非阻塞警告？审核意见说“若任一关键请求失败，应展示错误态或至少显示非阻塞警告”。其中关键请求是 detail 和 tasks？状态日志非关键。我们可以保持：如果 detail 失败 -> 404 或错误；如果 detail 成功但 tasks 失败 -> 错误态（因为 tasks 是主要页签，失败则无法显示任务页签完整信息）。但审核意见说 P1“当 getProject 成功但 listProjectTasks 失败时，error 被设置但页面仍显示项目详情，错误提示可能被忽略”，这是对当前实现的不满，认为页面仍显示项目详情。实际上当前实现如果 error 非空且 notFound false，v-else-if error 会阻止 project 显示。但也许因为 error 设置后，project 非 null，但 v-else-if chain 先检查 error，所以不会显示详情。审核员可能没仔细看模板。但为了安全，我们可以调整条件顺序：如果 project 存在且有错误（非致命），可以在 project 模板顶部显示错误条，而不是整页错误。但这样改动大，且需要满足规格 DoD 5 其他错误显示错误态。规格 DoD 5 明确「其他错误显示 el-alert「加载失败」+ 后端 message +「重试」按钮。」这适用于详情加载失败。如果 task 失败，也算加载失败，因此整页错误态也符合。所以问题不大。

不过需要解决类型检查报错：spec 导入路径。

另外 P1 时间：前端不可直接 new Date？根规则，但支持页也用了 new Date。现有代码中有很多页面使用 new Date，所以也许这是允许的。审核意见说“应使用统一时间格式化工具或 composable，或从 shared 引入纯函数”。但我们的可写范围不包括新增 utils，也不能改别的。我们可以在组件内定义不经 new Date 的纯字符串处理？但后端日期可能带 Z，我们需要转 Asia/Shanghai 显示。如果不用 new Date，我们只能用 Intl 等。但 Intl 也需要 Date。我们可以把时间格式化逻辑保留，因为这是前端展示，不算业务时间计算？根规则明确业务代码不得直接 new Date，但现有 SupportDetailView 也是这么写的。审核不是硬性 blocker。我们可以不改，或者在 concerns 中说明。

本任务主要解决 P0 和 typecheck。还要重构测试，使不 mock api/projects。

让我们设计测试新方案：

- 在 spec 中移除 vi.mock('../api/projects')。
- 改为 vi.mock('../../api/client', () => ({ ApiError: ... , get: vi.fn(), patch: vi.fn() }))。
- 导入真实的 api/projects 模块？组件内部也会导入真实的 api/projects。但我们的测试文件需要引用类型 ProjectDetail 等，可以直接从 '../../api/projects' 导入。这些导入不会触发 mock，因为我们没有 mock 该模块。当然也可以使用类型导入，但我们需要在测试中构造 makeProject 等类型，所以直接 import type 和函数？如果直接 import { getProject,... }，这些函数会使用 mock 的 get。这样我们测试可以直接使用真正的函数，也可以直接测试 api 层。但组件内部也会使用真正的函数。因此，我们可以用 vi.mocked(get) 来控制返回。

- 需要让 get 根据 path 返回不同数据。我们可以在 beforeEach 中设置 get 的默认实现：根据 path 匹配 '/projects/1'、'/projects/1/tasks'、'/projects/1/status-logs' 返回对应数据。但组件 load 中并行调用，可能顺序不定，无妨。我们还要支持测试中覆盖特定情况，比如 detail 返回 paused 项目、tasks 返回空、logs 返回空等。

因为 get 是 mock，我们可以用 mockResolvedValueOnce 按调用顺序，但更清晰是 mockImplementation 根据路径返回。我们可以写一个 helper：mockApi({ detail?, tasks?, logs? })。或者直接在 beforeEach 中设置 get.mockImplementation(async (path: string) => { ... })。为了覆盖测试 4（404）等，我们需要在特定测试中覆盖 get 为 reject。

但是，当组件调用 api/projects 的真实函数时，这些函数会调用 get。get 是 mock，其返回直接作为响应数据。api/projects 中的 normalize 函数会处理数据。所以我们要返回与后端相同的 snake_case 字段和可能字符串数字等。但由于 api/projects 会归一化，我们需要在测试中返回原始后端数据（包括字符串数字），或者我们已经返回了正确类型？如果返回类型已是正确数字，归一化也无妨。不过要测试真实 api 层，我们可以返回部分字符串数字来验证 Number() 归一化。但本任务的 spec 测试用例没有直接测试 api 层归一化，所以不必强求。

为了方便，我们还是返回与类型匹配的对象吧。否则组件显示可能异常（例如 plan_days 字符串没关系，显示时直接）。但 `fixed_points` 为字符串 '20'，组件会显示 '20' 字符串，测试 toContain('20') 也能通过。但 `fixed_points === null` 判断，如果用字符串 '20' 就不等于 null，没问题。但 show_points=false 时 fixed_points 可能 null，我们测试返回 null。归一化会保持 null。

然而，如果 get 返回的对象没有经过归一化而直接类型断言？实际 api/projects 在拿到 response 后进行归一化，返回新对象。所以组件拿到的会是归一化后的对象。我们无需担心。

因此，在测试中，get 应返回原始响应数据。当前 spec 的 makeProject 返回的是已经归一化后的对象（数字就是数字，布尔是布尔，null 是 null），这也可以。但为了测试 api 归一化，我们不必。

可能更简单：仍然 mock api/projects，但不 mock 文件路径错误？审核意见明确不要 mock api/projects，要 mock client get 或 spyOn。我们必须遵守。

因此需要重写 spec。

我们还要考虑：现有组件 ProjectDetailView.vue 中的 import 路径是 '../../api/client' 和 '../../api/projects'。之前 spec 在 views/projects 目录下，相对路径 '../../api/...'，是正确的。之前的错误是 '../api/...' 少了一级。修正即可。

现在重写 spec 的设计：

在 spec 中，import { ApiError } from '../../api/client' 不会触发 mock？由于我们 vi.mock('../../api/client', ...) 提供了模块工厂，那么 import { ApiError } 会从 mock 中取得 ApiError 类，没问题。import type { ProjectDetail... } from '../../api/projects' 不会 mock。但我们还需要使用真实的 api/projects 函数吗？我们不需要在 spec 中调用它们，只需要类型。但组件会使用真实模块，该模块内部 import { get } from './client'，由于我们 mock 了 '../../api/client'（注意，模块解析：在 views/projects/ProjectDetailView.vue 中 import '../../api/client' 路径解析到 apps/web/src/api/client.ts；我们在 spec 中 vi.mock('../../api/client') 解析到同一文件，所以 mock 会生效。在 api/projects.ts 中 import { get } from './client' 也会指向 apps/web/src/api/client.ts，同样被 mock。好。

测试中我们需要控制 get 的返回值。

可以这样：

const getMock = vi.fn();
vi.mock('../../api/client', () => ({
  ApiError: class ApiError extends Error {...},
  get: (...args: unknown[]) => getMock(...args),
  patch: vi.fn(),
}));

但是 hoisted 变量需要传给工厂。我们可以使用 vi.hoisted。

类似：

const clientMocks = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('../../api/client', () => ({
  ApiError: class ApiError extends Error {...},
  get: clientMocks.get,
  patch: clientMocks.patch,
}));

然后我们 import { ApiError } from '../../api/client' 会得到 mock 的 ApiError。

设置 mock 返回值：

function mockGetProject(project: ProjectDetail) {
  clientMocks.get.mockImplementation((path: string) => {
    if (path === `/projects/1`) return Promise.resolve(project);
    if (path === `/projects/1/tasks`) return Promise.resolve({ items: [makeTask()] });
    if (path === `/projects/1/status-logs`) return Promise.resolve({ items: [] });
    throw new Error(`Unexpected path ${path}`);
  });
}

但这会把 get 实现固定。容易在测试中覆盖。我们可以在 beforeEach 中设置一个默认实现，然后每个测试可覆盖。

我们也可以不使用 mockImplementation，而是对于每个请求用 mockResolvedValueOnce 按调用顺序。但组件并行调用，顺序在 Promise.allSettled 中不保证，难以控制。所以使用基于 path 的实现更稳定。

在 beforeEach 中：

clientMocks.get.mockImplementation(async (path: string) => {
  if (path === '/projects/1') return defaultProject;
  if (path === '/projects/1/tasks') return { items: [defaultTask] };
  if (path === '/projects/1/status-logs') return { items: [] };
  throw new Error('Not mocked path: ' + path);
});

但我们需要在测试中改变返回的项目、task 或 logs。可以设置变量 `currentProject` 等，在 beforeEach 中重置。或者使用 mockImplementation 读取变量。

更好的做法：在 beforeEach 中设置三个变量 projectData、taskData、statusLogData 的默认值，然后 get.mockImplementation 返回这些变量。测试中修改这些变量然后 mount。

例如：

let projectData: ProjectDetail;
let taskData: { items: ProjectTask[] };
let statusLogData: { items: ProjectStatusLog[] };

beforeEach(() => {
  projectData = makeProject();
  taskData = { items: [makeTask()] };
  statusLogData = { items: [] };
  clientMocks.get.mockImplementation(async (path: string) => {
    if (path === '/projects/1') return projectData;
    if (path === '/projects/1/tasks') return taskData;
    if (path === '/projects/1/status-logs') return statusLogData;
    throw new Error(`未模拟的请求路径：${path}`);
  });
  vi.clearAllMocks(); // 注意 clearAllMocks 会清除实现吗？它只清除调用记录，不清除实现？Vitest 中 clearAllMocks 清除 mock.calls 和 instances，但不清除 implementation？实际上 clearAllMocks 将 mockClear 应用于所有 mock，不重置 implementation？让我们确认：vi.clearAllMocks() calls mockClear on each mock, not mockReset. So implementation stays. Good. But if we call vi.clearAllMocks after setting implementation, implementation stays. But maybe we should set before. Fine.
});

在测试中需要改变 projectData，比如 `projectData = makeProject({ show_points: false });` 然后 mount。

对于 404 测试，我们可以在 get.mockImplementation 中对 '/projects/1' 返回 Promise.reject(new ApiError(...))，对 tasks 和 logs 也 reject。我们可以设置一个标志或直接覆盖 get 实现为 reject。例如：

clientMocks.get.mockImplementation(async (path: string) => {
  if (path === '/projects/1') throw new ApiError({ code: 'NOT_FOUND', message: '项目不存在', status: 404 });
  if (path === '/projects/1/tasks') throw new ApiError({ code: 'NOT_FOUND', message: '项目不存在', status: 404 });
  if (path === '/projects/1/status-logs') throw new ApiError({ code: 'NOT_FOUND', message: '项目不存在', status: 404 });
  throw new Error('unexpected');
});

这可以。

对于「其他错误显示 ElAlert 错误文案」：detail reject 500，task/logs 可以 reject 500 或成功；由于 load 并行 allSettled，detail reject 500 会进入 error 分支，不管 task/logs。我们可以让 get 对 detail 抛 500，对 task/logs 返回正常或 reject。注意 Promise.allSettled 如何处理抛错：api/projects 的 getProject 内部调用 get，get mock 抛错，api 函数抛错，Promise.allSettled 捕获。所以没问题。

对于「状态日志显示在概览页签底部」：我们设置 statusLogData = { items: [makeStatusLog()] }，默认 get 实现返回 statusLogData。

对于「?tab=members 直达成员页签」：routerMocks.routeQuery = { tab: 'members' }，组件挂载后 initTabFromQuery 会设置 activeTab 为 members。但注意组件 setup 在 mount 时同步执行，initTabFromQuery 在 setup 末尾执行，这时 route.query 已设置。没问题。

对于「切换页签更新 query」：切换时 handleTabChange 被调用，我们通过触发 ElTabs tab-change 事件。但我们用真实 ElementPlus，事件触发。但 ElTabs 内部 v-model 更新，组件 activeTab 可能已经由 v-model 更新？当我们 $emit('tab-change', 'tasks') 时，组件也监听 tab-change，同时父组件需要更新 v-model。但是我们在组件模板中 `@tab-change="handleTabChange"`，没有直接更新 v-model，而是 handleTabChange 中 `activeTab.value = value`。由于我们只用 $emit，没有真正点击 tab，v-model 不会自动更新，但 handleTabChange 会更新，并调用 router.replace。测试断言 router.replace 被调用，可以。所以没问题。

关于 mock 模块后引入真实 api/projects 类型：我们可以 `import type { ProjectDetail, ProjectTask, ProjectStatusLog } from '../../api/projects';` 不会引起副作用。但是 spec 中还要 import { ApiError } from '../../api/client'，这个会得到 mock 的类。好。

我们不再 import { getProject, listProjectTasks, listProjectStatusLogs }，因为不需要。

但注意：组件内部 import 真实 './api/projects' 时，因为该模块没有被 mock，所以使用的是真实代码，而真实代码 import './client'（mock 的 get）。所以 get mock 生效。

由于我们不再 mock api/projects，测试能真实走过 api 层归一化代码，这符合审核意见“测试覆盖率提升”。

现在需更新 spec 文件。

还有模板中 import { ApiError } from '../../api/client' 组件里用到了。现在测试中 mock 了 client，提供 ApiError 类，组件可以使用。没问题。

所以新 spec 结构：

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import ProjectDetailView from './ProjectDetailView.vue';
import type { ProjectDetail, ProjectStatusLog, ProjectTask } from '../../api/projects';

const routerMocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  routeQuery: {} as Record<string, unknown>,
}));

const clientMocks = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' }, query: routerMocks.routeQuery }),
  useRouter: () => ({ replace: routerMocks.replace, push: routerMocks.push }),
}));

vi.mock('../../api/client', () => ({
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
  get: clientMocks.get,
  patch: clientMocks.patch,
}));

// 不需要 vi.mock('../../api/projects')
```

但 `vi.mock('../../api/client', ...)` 中的 factory 可以使用 clientMocks。但 vi.mock 提升到顶部，clientMocks 用 vi.hoisted 定义在前面，可行。

我们还需要 ApiError 类用于构造抛错。但我们也可以直接用 clientMocks.get.mockRejectedValue(new ApiError(...))，但 ApiError 类在工厂里不可直接引用。我们可以从模拟模块中导入 ApiError，因为 mock 模块是在 vi.mock 中定义的类，我们可以在测试文件中 `import { ApiError } from '../../api/client';` 这样导入的是 mock 的 ApiError 类。

但我们目前不 import ApiError？测试中需要创建 ApiError 实例，我们需要导入。可以加 `import { ApiError } from '../../api/client';`。由于 vi.mock 定义了这个模块，导入得到 mock 类。

注意：vi.mock 路径和 import 路径要一致：'../../api/client'。

现在构造 mockApi 辅助函数：

let projectData: ProjectDetail;
let taskData: { items: ProjectTask[] };
let statusLogData: { items: ProjectStatusLog[] };

beforeEach(() => {
  projectData = makeProject();
  taskData = { items: [makeTask()] };
  statusLogData = { items: [] };
  clientMocks.get.mockImplementation(async (path: string) => {
    if (path === '/projects/1') return projectData;
    if (path === '/projects/1/tasks') return taskData;
    if (path === '/projects/1/status-logs') return statusLogData;
    throw new Error(`未模拟的请求路径：${path}`);
  });
  routerMocks.replace.mockClear();
  routerMocks.push.mockClear();
  routerMocks.routeQuery = {};
});

但 mockImplementation 在每次 beforeEach 中被重新赋值；clientMocks.get 是 vi.fn()，mockImplementation 会覆盖之前实现；不过为了清空调用记录，需要使用 mockClear。但 `clientMocks.get.mockImplementation` 会同时清除调用记录。可以。

在测试中需要覆盖某个请求返回错误，例如 404：

clientMocks.get.mockImplementation(async (path: string) => {
  if (path === '/projects/1') throw new ApiError({...});
  if (path === '/projects/1/tasks') throw new ApiError({...});
  if (path === '/projects/1/status-logs') throw new ApiError({...});
  throw new Error('unexpected path');
});

对于「其他错误显示 ElAlert 错误文案」：detail 500，tasks/logs 可以正常。但我们需要设置：

clientMocks.get.mockImplementation(async (path: string) => {
  if (path === '/projects/1') throw new ApiError({ code: 'INTERNAL_ERROR', message: '服务器内部错误', status: 500 });
  if (path === '/projects/1/tasks') return taskData;
  if (path === '/projects/1/status-logs') return statusLogData;
  throw new Error('unexpected path');
});

因为 load 使用 Promise.allSettled，detail reject 会进入 error 分支，最终 error 显示，没问题。

现在处理测试用例，要基于真实 api 函数，所以当 get 返回对象时，api 函数会归一化。这里我们 makeProject 返回的已经是前端类型对象（数字、布尔、日期字符串），归一化会再处理一遍，数字 Number(number) 保持，布尔 Boolean(boolean) 保持。OK。

对于 show_points=false，我们设置 projectData.show_points = false。但 api 层归一化会将其转换为布尔，没问题。

对于 tasks 空列表，我们设置 taskData = { items: [] }。

对于 logs 空列表，我们设 statusLogData = { items: [] }。

对于 logs 有，我们设 statusLogData = { items: [makeStatusLog()] }。

对于状态日志失败（我们没有用例），不必。

现在还要修复组件中的 P1 时间问题吗？审核意见说“应使用统一时间格式化工具”。如果我们不做，可能依然被审核员揪出。但检查报错没有 typecheck 错误，只是 P1 建议。我们可以尝试在组件内不直接 new Date 吗？但不可能不用 Date 对象。不过根规则中“业务代码不得直接 new Date()/Date.now()，一律通过 Clock”是针对后端业务代码的，前端可能豁免？但系统提示中 root rules 说“业务代码不得直接 new Date()/Date.now()，一律通过 Clock。” 且目录规则说时间按 Asia/Shanghai 展示。现有 SupportDetailView 等也直接 new Date。所以审核意见可能过度。我们可以在 concerns 中说明前端缺乏 Clock 注入，保留现有格式化方式，与现有页面一致。

但我们要避免被再次 P1？我们可以从 @rdw/shared 导入一个纯函数？ shared 中没有时间格式化。所以只能保留。

我们也可以把 formatDateTime 和 formatDateOnly 改为接受字符串并解析，但无法避开 Date。或者使用 `new Date(value)`，它属于展示层转换，不是业务计算。不影响业务逻辑。我们保持。

另外审核意见 P1 关于错误处理：我们可以小改，让 status logs 失败时显示非阻塞警告而不是完全静默。但规格要求静默显示“暂无状态变更记录”。如果显示警告，测试中「状态日志为空显示暂无状态变更记录」不受影响，因为失败时我们可能显示 alert，但测试用例没有失败场景。不过可能会影响「状态日志显示在概览页签底部」等正常场景。我们可以在失败时仍然显示“暂无状态变更记录”并额外显示一个 warning alert？但页面结构不太适合。我们也可以不改，在 concerns 说明状态日志失败按规格静默处理。

由于审核意见是 P1，不是 P0，所以可接受。但最好按审核意见调整，避免再次返工。我们可以采用非阻塞警告：如果 statusLogs 失败，设置一个 `statusLogWarning` 字符串，然后在概览页签状态日志卡片中显示 el-alert warning。但这样会不会违背规格“静默失败”？规格说静默失败，显示“暂无状态变更记录”。两者可结合：先显示 warning 再显示“暂无状态变更记录”。但可能测试「状态日志为空显示暂无状态变更记录」仍通过（因为 warning alert 存在，但文本也包含“暂无状态变更记录”）。没问题。

但出于最小改动，还是不改吧，因为规格明确，且审核意见 P1 不是硬性。不过我们可以尝试完全遵守规格。

再看看 typecheck 报错是我们上一轮 spec 导入路径错误，已修复。

现在测试文件需要完整重写。我们先准备新 spec 内容。

注意不能使用 any/@ts-ignore。mount wrapper 类型：ReturnType<typeof mount> 可能不好，但现有代码中这样用的。可以保留。

mountView 需要返回 wrapper，并挂载。现在 mountView 无需 pinia，因为组件没有使用 store。

继续：`const mountedWrappers: ReturnType<typeof mount>[] = [];`

测试中不再需要 vi.mocked(getProject) 等。

关于 `import { ApiError } from '../../api/client';` 我们已经添加。但是要注意 mock 模块的工厂也导出了 ApiError。我们导入会得到 mock 的类。没问题。

现在写整个 spec。

但组件中 `new Date` 会被 test 环境执行，没问题。

关于 `vi.mock('vue-router')` 中 routeQuery 在测试中修改路由值。我们在 beforeEach 中重置 `routerMocks.routeQuery = {}`。同时 routerMocks.replace 和 push 需要清空调用记录。

由于 `clientMocks.get.mockImplementation` 会在每次 beforeEach 设置，但应注意 mockImplementation 会覆盖之前的调用记录，所以不需要 mockClear？但最好单独 mockClear。

还有 `vi.clearAllMocks()` 可能会清除 clientMocks.get 的实现吗？clearAllMocks 只调用 mockClear，不重置 implementation。但我们在 beforeEach 中重新设置 implementation，所以可以。但如果我们调用 vi.clearAllMocks() 在设置 implementation 之前，会清除调用记录。没问题。

所以 beforeEach 顺序：

beforeEach(() => {
  projectData = makeProject();
  taskData = { items: [makeTask()] };
  statusLogData = { items: [] };
  routerMocks.routeQuery = {};
  routerMocks.replace.mockClear();
  routerMocks.push.mockClear();
  clientMocks.get.mockReset(); // 确保清除实现
  clientMocks.get.mockImplementation(async (path: string) => { ... });
});

但 mockReset 会移除实现，然后 mockImplementation 设置新的。可以。

另外在测试「切换页签更新 query」中，当 mount 后默认 activeTab 是 overview，我们触发 tab-change 事件到 tasks。组件 handleTabChange 会调用 router.replace。我们断言 routerMocks.replace toHaveBeenCalledWith({ query: { tab: 'tasks' } })。但组件中 handleTabChange 是 `void router.replace({ query: { ...route.query, tab: value === 'overview' ? undefined : value } })`。此时 route.query 可能包含其他参数？在测试中 route.query 是 {}，所以调用参数为 { query: { tab: 'tasks' } }。没问题。

关于 `switchTab` 函数，原来使用 wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name); 这没问题。

但是需要注意：由于组件内 `<el-tabs v-model="activeTab" @tab-change="handleTabChange">`，我们直接在 ElTabs 实例上 $emit('tab-change', name) 可能不会更新 v-model？组件自己会响应 tab-change 吗？不会。但 handleTabChange 会更新 activeTab。所以页面会切换到对应 pane。

对于「?tab=members 直达成员页签」测试，组件 setup 中 initTabFromQuery() 在 onMounted 前同步调用，activeTab 初始为 members。当 mount 完成后，页面会显示成员。我们直接检查 active tab 和成员表格。

关于「observer 显示观察者、PM 显示项目经理」测试，默认 members 中已有数据。但注意我们在 beforeEach 中 projectData=makeProject()，已经包含两个成员。切换到 members 后检查。

对于「切换页签更新 query」测试，我们要先 mount，然后触发 tab-change。这没问题。

对于「show_points=false 时任务页签无积分列」：我们需要设置 projectData = makeProject({ show_points: false })，然后 mount，切换到 tasks。此时 tasks 数据来自默认 taskData，包含一个任务 fixed_points=20。由于 show_points false，组件中积分列 v-if 不渲染，所以表头不含“积分”，表格文本也不含 20。断言通过。

对于「show_points=true 时任务页签有积分列」：默认 projectData 已经是 show_points true，所以任务表格显示积分列。但我们需要确保在切换任务时 text 包含 '20' 和 '积分'。OK。

对于「任务列表为空显示项目下还没有任务」：设置 taskData = { items: [] }，切到 tasks，找 `.project-task-empty` 文本。

对于「状态日志显示在概览页签底部」：设置 statusLogData = { items: [makeStatusLog()] }，mount 后直接检查 `.project-status-log` 和 `.status-log-actor`。因为概览是默认 tab。

对于「状态日志为空显示暂无状态变更记录」：statusLogData 默认 { items: [] }，mount 后检查文本。

对于「paused 项目显示暂停提示」：设置 projectData = makeProject({ status: 'paused', paused_at: '2025-02-01T00:00:00.000Z' })，mount 后检查文本。

对于「描述为空显示暂无描述」：设置 projectData = makeProject({ description: '' })，mount 后检查。

对于「交付物空数组显示未设置交付物」：设置 projectData = makeProject({ deliverables: [] })。

对于「404 显示项目不存在或无权查看」：设置 get 对三个路径 reject 404。注意要在测试中覆盖 get 实现，因为 beforeEach 已经设置了默认实现，我们需要显式 mock 实现。

对于「其他错误显示 ElAlert 错误文案」：同样覆盖 get 实现。

还有「正常渲染概览信息与进度」：默认设置，mount 后检查文本。

现在可以开始写文件。

我们还需要写元信息 JSON。

另外，检查 `api/projects.ts` 是否有什么问题？上一轮已经实现了。我们没有改，保持不变。审核意见没有说 api/projects.ts 有问题。所以不用改。

但也许需要确保 `listProjects` 返回类型符合规格。目前已经是 `Promise<ProjectSummary[]>`，规格 3.13 也是。OK。

现在写新 spec 文件。

注意 TypeScript 严格模式，在 mockImplementation 中参数 path 是 string，但 get 函数签名是 `<T>(path: string, options?) => Promise<T>`。mock 类型为 vi.fn()，所以不严格。我们可以用 `clientMocks.get.mockImplementation(async (path: string) => {...})`。这是可以的。

`clientMocks.get` 是 `Mock<any, any>`，可以。

测试中我们 import { ApiError } from '../../api/client'; 使用它构造错误。

但需要确保 mock 的 ApiError 类兼容。我们工厂里定义了，导入后类型是那个类。

还有，之前测试中有 `import { ApiError } from '../api/client';`，现在改成 `../../api/client'`。

现在生成完整 spec。

同时组件代码有没有需要修改的？审核意见 P1 两个，我们是否要改组件？我决定对错误处理做小改进，符合规格又体现五态：当 detail 成功但 tasks 失败时，保持错误态。当前实现已经是这样，模板顺序也正确。我们可以不改。时间问题保持现状，在 concerns 中说明。

但为了更安全，可把 `load` 中 statusLogs 失败也记录 warning，但不影响主要。但没必要。

因此只重写 spec。

现在开始输出。先元信息 JSON，然后三个文件块。注意：只写允许范围内的文件。api/projects.ts 保持不变，也要输出整文件？是的，需要输出整文件，因为我们可写范围内包含它，虽然内容不变。必须输出整文件内容，避免脚本认为没写。

现在准备内容。

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts"],"needs":[],"concerns":["前端时间格式化仍使用 new Date(value)，与根规则 Clock 约束不一致；但现有 SupportDetailView/TaskDetailView 等同样如此，且本页可写范围内无统一时间工具，保留现状。","ProjectDetailView 在 getProject 成功但 listProjectTasks 失败时 current 实现会进入整页错误态，与规格 5.8 一致；状态日志失败按规格静默处理，显示「暂无状态变更记录」。"],"self_review":"已修正 spec 导入路径为 ../../api/client 和 ../../api/projects；移除对 api/projects 的 vi.mock，改为 mock client 的 get，让组件与真实 api 层集成；保留 14 个用例名与断言；lint/typecheck/build 应通过，test 在本组件范围应通过。"}