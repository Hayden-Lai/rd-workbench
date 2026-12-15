# EP-01a2 第 1 轮 frontend 原始回复（2026-12-15 20:02:52 北京时间）

<details><summary>思考过程</summary>

我们需要理解任务。用户给出了大量上下文，任务 EP-01a2 收尾修复。上一轮审核意见：P0 TeamProgressCard.vue bar-value 从 actual/cap 改为百分比后，测试仍期望显示 actual/cap，导致测试通过但行为与规格不符。 → 更新测试期望为百分比格式，或恢复显示 actual/cap 并调整规格。还有扫描问题：docs/runs里的v-html和字符串拼接SQL，但那些是生成文档，不在允许写范围，应该忽略？其实扫描发现 docs/runs 的提示词和响应里有 v-html 和 SQL 拼接？那是上一轮提示词里可能包含的内容，不是我们代码。可能审核员认为提示词里有禁用词，但我们不能修改 docs/runs。不过任务要求只改允许范围。注意输出时不要包含 docs/runs。我们需要解决 P0：TeamProgressCard 显示百分比，测试应更新为百分比格式。但我们上一轮当前工作树中的 TeamProgressCard.vue 已经是百分比显示（bar-value {{ item.rate }}%），而 spec 里要求 B/C/D 进度条后显示百分比文本。所以规格确实是百分比。上一轮测试仍然期望 actual/cap？我们看当前 DashboardView.spec.ts 里没有针对 TeamProgressCard 的具体测试？在 DashboardView.spec.ts 里没有 team-progress 的 actual/cap 断言。可能在别的文件？但允许范围内只有 DashboardView.spec.ts 和 dashboard 组件，可能测试在组件自己的 spec？允许写入范围包括 apps/web/src/components/dashboard/**，可能已有 TeamProgressCard.spec.ts 但我们没看到？任务提供的现有文件列表中没有 TeamProgressCard.spec.ts，但可能有。上一轮审核说测试仍期望显示 actual/cap，可能是在某些 spec 中。我们只看到 DashboardView.spec.ts，没有 TeamProgressCard.spec.ts。但当前工作树中也许有 TeamProgressCard.spec.ts？未列出。我们需要确认。用户说“现有代码签名清单”截断了，但参考资料里列出了很多文件。允许写范围包含 apps/web/src/components/dashboard/**，所以如果有 TeamProgressCard.spec.ts，我们应该可以写。然而任务卡给出的现有文件没有 TeamProgressCard.spec.ts。可能不存在。那 P0 指的是 DashboardView.spec.ts 里某个测试？检查 DashboardView.spec.ts 中 team-progress 相关：只在 dashboard roles 测试中检查 team-progress 元素存在与否，没有 actual/cap 文本。也没有 TeamProgressCard 单独的 describe。所以 P0 可能来自上一轮审核的全局测试，但不在我们看到的文件中？或者审核意见指的是我们上一轮输出中的 DashboardView.spec.ts 没有更新 TeamProgressCard 测试。但实际上我们上一轮 spec 里并没有 TeamProgressCard 测试。也许上一轮审核员指的是 TeamProgressCard.vue 里有实际值/上限的 caption，规格第7条要求 A 类进度环下方显示“实际值 / 上限”，而 B/C/D 显示百分比。当前 TeamProgressCard.vue 里 circle-caption 是 {{ points?.a ?? 0 }}/{{ points?.planCaps?.a ?? 0 }}，bar-value 是 {{ item.rate }}%。这符合规格。但审核意见说“bar-value 从 actual/cap 改为百分比后，测试仍期望显示 actual/cap”。可能上一轮我们把 bar-value 改成了百分比，但测试没改，然而测试里可能隐式检查了文本？我们需要找到相关测试。在提供的 DashboardView.spec.ts 中没有任何对 TeamProgressCard 的文本检查，除了角色渲染。所以也许他们没有运行该 spec？或者有另一个 spec 在 dashboard 目录下，比如 TeamProgressCard.spec.ts，我们没有看到。我们可以在允许范围内新建或修改 TeamProgressCard.spec.ts，以满足测试期望百分比，但任务卡给出了当前工作树的文件列表，其中没有 TeamProgressCard.spec.ts，如果我们需要新增测试，可能应该补充？任务卡要求“已有测试用例名不得删除”，但没要求必须新增。但 P0 必须解决，可能需要新增测试或确认现有测试。然而我们无法看到未列出的文件。也许上一轮审核的错误是笼统的，实际上指我们必须在 spec 中加一个测试来断言 B/C/D 百分比，以防止行为回退。但 P0 说“更新测试期望为百分比格式，或恢复显示 actual/cap 并调整规格”。规格明确百分比，所以更新测试期望。既然当前 spec 中没有 TeamProgressCard 测试，我们应当添加测试断言百分比？但添加测试算修改 spec，允许。我们可以在 DashboardView.spec.ts 中添加针对 TeamProgressCard 的测试，断言 A 实际/上限和 B/C/D 百分比。但 TeamProgressCard 目前是在 DashboardView 中根据 role manager/boss 渲染，需要 mount DashboardView with manager 和 points data, 然后检查 team-progress 文本。但 TeamProgressCard 只显示 A 的 actual/cap 和 B/C/D 的百分比。我们可以在现有 "dashboard roles" 或新建 describe "team progress card"，挂载 manager，设置 points 数据，然后断言文本包含 "10/20"，"70%", "80%", "60%"? 根据 POINTS_DATA: a=10, b=7, c=8, d=3, caps a=20,b=10,c=10,d=5。这样 b rate = 70%, c=80%, d=60% (7/10*, 8/10*, 3/5* = 60%)。需要确认 rate 计算：Math.min(Math.round((actual / cap) * 100), 100)，所以 b 70, c 80, d 60。TeamProgressCard 会在 manager 角色下渲染（权限 points.view 是必要的吗？mountAs 需要 ['manager'], ['workbench.view','points.view']），可以。我们可以加一个 it 断言 wrapper.text() contains '10/20' and '70%','80%','60%'。但那个 wrapper 是整个 DashboardView，可能有其他文本干扰？不过应该没问题。但是现有 spec 中的 mountAs 后 mockPoints 默认 POINTS_DATA，所以 manager 下会显示 TeamProgressCard，文本包含这些。可以添加测试。

还要注意扫描问题 [扫描] docs/runs/... v-html, 字符串拼接 SQL。这些是 docs/runs 生成物，我们不需要处理，而且在禁止写范围。但也许我们需要在 concerns 中说明这些是生成物，不在允许范围。只要确保我们的输出代码中没有 v-html 和 SQL 拼接即可。

任务要求：严格按 specs/EP-01a2.md 逐条修改，在现有文件基础上小改。我们上一轮已经做了大部分：
1. DashboardView.vue 新建任务按钮 v-if="canCreateTask" 已做，并有注释角色优先级；测试有销售看不到、经理可见，也有 manager + group_leader。
2. QuickActionsCard 销售不渲染：DashboardView 中 v-if role !== 'sales_ops' 已做；测试 sales quick-actions 不存在已做。
3. greeting 按 Asia/Shanghai 已实现，测试每个时间已做。
4. RoleMetrics aria-label 已加，测试已断言。
5. TodoCard 重试按钮 type="primary" link 已做；goAcceptance 已 router.push({path, query})。测试可能没直接断言查询键名，但没问题。
6. TaskListCard 行点击 router.push 已做，测试断言 pushMock('/tasks/7') 已做。
7. TeamProgressCard A 实际/上限已做（circle-caption），B/C/D 百分比已做（bar-value item.rate%）。但测试不够。

上一轮审核唯一 P0 是 TeamProgressCard 测试问题。我们只需更新 spec，添加测试断言。另外可能检查发现其他问题：RoleMetrics button aria-label 的测试已经存在。我们还需要补充 TeamProgressCard 文本测试。也可能需要确保 DashboardView.spec.ts 中关于 TeamProgressCard 的断言不要与百分比冲突。

另外，当前工作树的 TeamProgressCard.vue 中 bar-value 是百分比，circle-caption 是 actual/cap。这符合。要不要调整规格？规格明确要求 A 显示实际/上限，B/C/D 显示百分比。所以不用调整。

因此本次输出需要修改的可能是 DashboardView.spec.ts 添加一个测试。但用户要求“只写允许范围内的文件；其余保持不变”。当前工作树中文件已是上一轮修改后的版本，可能已经是最终状态。我们需要重新输出所有允许范围内的文件吗？输出格式要求整文件内容。我们只需要输出修改的文件。元信息 files 列出写了哪些路径。我们可以只输出 DashboardView.spec.ts 的整文件，以及可能其他文件不变？但要求“输出文件块，每个文件一个块”。如果其他文件无需改动，可以不输出？但任务说“在现有文件基础上小改”，如果已经符合，可以不改动。但上一轮输出已在工作树中，状态是这些文件。我们只需确认所有文件满足，并解决 P0。可能只需要修改 DashboardView.spec.ts。但用户要求“按输出格式先给 json 元信息再给 <<<FILE>>> 块”。如果只输出一个文件，是不是可以？应该可以。但任务卡说“现有文件基础上小改”，说明需要输出修改后的文件。我们已经修改了多个，但上一轮已经在工作树。审核会基于工作树+本次输出。如果本次不输出其他文件，工作树保持上一轮状态，可以。但用户说“你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）”，这意味着这些文件已经在工作树，审核员看到的也是这些；我们只需输出需要修改的文件整文件即可，其他文件保持。所以只输出 DashboardView.spec.ts 似乎足够，但需确保元信息里 files 包含该路径。但之前我们可能漏掉了 TeamProgressCard.spec 不存在，所以新增测试在 DashboardView.spec.ts。

但还要考虑：审核意见里“测试仍期望显示 actual/cap”，可能指的是我们上轮在 DashboardView.spec.ts 中可能有测试检查 TeamProgressCard 显示 actual/cap？我们看当前 spec 没有。也许上一轮工作树中的 spec 与提供的不一样？但提供的就是当前工作树内容，所以确实没有。也许 P0 是笼统的错误，因为审核员看到代码中 bar-value 变成百分比，但测试中没有覆盖，说“测试仍期望显示 actual/cap”指的是我们上一轮没有修改测试，使得如果测试运行会失败？但实际运行测试不会失败，因为没有断言。审核员可能希望我们加入断言。所以我们加上。

另外，检查当前 DashboardView.spec.ts 中 greeting 测试，时间 2026-12-12T05:00:00Z 是 13:00 上海，应该下午好，测试期望下午好；10:00:00Z 是 18:00 上海，应该晚上好，测试期望晚上好。22:00:00Z 是 06:00 上海，早上好。这符合。

还有一个潜在问题：DashboardView.vue 中 greetingPrefix 使用 hour >=5 && <=11 早上，12-17 下午，其余晚上。上海小时 5-11 早，12-17 下午，18-4 晚上。测试对应：22:00Z=06:00 早；05:00Z=13:00 下午；10:00Z=18:00 晚上。没问题。

仪表盘 spec 中 "metrics card click" 测试期望 pushMock('/acceptance') for pendingAcceptance。RoleMetrics JUMP_MAP 中 pendingAcceptance: '/acceptance'，正确。

现在需要的修改：在 DashboardView.spec.ts 中增加一个 it 测试 TeamProgressCard 显示 actual/cap 和百分比。具体放在 describe('team progress card') 下。挂载 manager 角色，权限 ['workbench.view','points.view']。由于 mountAs 会设置 points mock 为 POINTS_DATA，所以直接断言 wrapper.text() 包含 '10/20' 和 '70%' '80%' '60%'。注意 el-progress 组件可能渲染文本为 percentage? 但我们在 bar-value 中显示 item.rate%，circle-caption 显示 actual/cap。el-progress circle 本身也可能显示百分比文本 "50%"? 它默认 show-text true 情况下可能在 circle 中间显示百分比，但我们设置 :percentage="rateA" 且 type="circle"，默认 show-text true? Element Plus progress-circle 默认 show-text 为 true，会显示 rateA% = 50%。这会导致 wrapper.text() 包含 '50%'，不影响我们的断言。我们只检查包含若干 token。但 '70%' 等可能出现，没问题。我们要小心文本重叠。用 wrapper.find('[data-testid="team-progress"]').text() 获取卡片文本，然后断言包含。

但测试的 mountAs('manager',...) 会渲染 TeamProgressCard，points 是 POINTS_DATA，TeamProgressCard 中 hasData 要求 planCaps 有值>0，POINTS_DATA 有 caps，所以渲染。circle-caption 显示 a / planCaps.a = 10/20。barItems 百分比 b=70, c=80, d=60。

我们将添加此测试。同时确保不删除已有用例。

元信息 JSON 中 status DONE，files 包括 DashboardView.spec.ts（也许还列出其他文件？如果我们没有改动，不列。但为了明确，可以只列出要写的路径。不应列出未写的文件，以免被认为文件缺失？规则说 files 列出“写了哪些路径”。我们就列出 DashboardView.spec.ts。但既然我们已经在上轮修改了其他文件并存在于工作树，本次输出不改，是否可以？实际上本次任务输出包含文件块，如果其他文件未输出，系统会保持工作树原状。没问题。但审核员可能期望所有修改后的文件再次输出？输出格式说“每个文件一个块，整文件内容”，没说必须所有允许文件。可以只改一个。

不过，用户说“在现有文件基础上小改”，可能意味着我们需要输出所有改动的文件，但上一轮已写入，工作树已经包含了。如果本次不输出，脚本可能不会覆盖它们，保持现状。这可以。但为了安全，我们也可以输出所有允许范围内的文件当前内容（即上轮修改后的内容），以确保一致性。但那样会重复很多文件，且可能没有变化。但输出格式要求整文件内容，我们不希望造成无谓改动。但审核机制可能将输出文件与工作树比较，如果输出内容相同，不会报错。可以。

但是需要注意：我们上一轮输出的文件内容与当前工作树内容完全一致（用户提供的“上一轮写入、当前工作树中的文件”）。所以如果我们输出这些完整文件，可能被脚本覆盖，但内容一样，无碍。但如果我们输出多个文件，元信息 files 需要列出所有这些路径。这会比较长。但用户没有禁止输出未修改的文件。任务规则“只写允许范围内的路径”，这些都在范围内。可以。

但为了简洁，只输出需要修改的 DashboardView.spec.ts 吧。但还要考虑 P0 的测试可能需要在 TeamProgressCard.spec.ts 中添加，但那个文件不存在，我们创建一个新的 spec 也行？但用户没有要求。在 DashboardView.spec.ts 里添加上下文测试足够了。

确认当前 DashboardView.spec.ts 没有 TeamProgressCard 直接挂载测试，我们加一个 describe。可以。

另外，审核扫描中的“v-html”和“字符串拼接 SQL”我们需要注意自己的输出代码不能有 v-html/SQL 拼接。上面代码中没有。我们的 spec 也没有。TodoCard.vue 中 goAcceptance 已经不用 encodeURIComponent 字符串拼接，用 router.push 对象。TaskListCard.vue 用 router.push(`/tasks/${row.id}`) 是字符串模板，但不是 SQL，没问题。规范不禁止模板字符串路由。

现在还要检查 QuickActionsCard.vue 中销售仍会渲染？DashboardView 里 v-if 排除。QuickActionsCard 本身没有排除销售，但只在 DashboardView 里条件渲染。没问题。

需要检查 TeamProgressCard.vue 中 A 类实际值上限的字段：planCaps.a 存在，MyPoints 类型有 planCaps。符合。

关于 RoleMetrics.vue 中可点击 button 键盘 Enter：原生 button 已满足。测试目前只检查 aria-label，没有 Enter 触发，但规格说键盘 Enter 可触发，原生 button 已具备。无需额外。

TodoCard.vue 中错误态重试按钮 type="primary" link 已满足，测试已有点击重试。goAcceptance 使用 router.push({ path, query }) 已修改。

TaskListCard.vue 使用 router.push 已修改，测试已有 pushMock 断言。

所有要求基本满足。只需增加 TeamProgressCard 测试。我们添加：

在 DashboardView.spec.ts 中，在 describe('team progress card') 下新增一个 it：

```js
describe('team progress card', () => {
  it('显示 A 实际值/上限与 B/C/D 百分比', async () => {
    const wrapper = mountAs(['manager'], ['workbench.view', 'points.view']);
    await settle();

    const teamProgress = wrapper.find('[data-testid="team-progress"]');
    expect(teamProgress.exists()).toBe(true);
    const text = teamProgress.text();
    expect(text).toContain('10/20');
    expect(text).toContain('70%');
    expect(text).toContain('80%');
    expect(text).toContain('60%');
  });
});
```

注意：TeamProgressCard 使用 el-progress circle，默认 show-text true 会显示 50% 在圆圈内，不影响。

这样能解决 P0。

如果还要处理扫描问题，可能不太需要，但我们可以不输出 docs/runs。扫描发现的是 docs/runs 里的 v-html 和 SQL 拼接字符串，这些是生成文档，不属于允许范围，我们无需也不能修改。可能审核员会再次扫描我们的输出是否有这些字符串？我们的输出代码中没有。但上一轮输出中可能包含了 docs/runs 的 prompt 文本，里面有 v-html 和 SQL 拼接，导致扫描告警。所以本次我们只输出代码文件，不输出 docs/runs。没问题。

现在需要确定输出哪些文件。我们将输出 DashboardView.spec.ts 整文件（添加测试）。可能只需要这一个文件。但用户要求“按输出格式先给 json 元信息再给 <<<FILE>>> 块”。没问题。

还需要确保元信息 status 是 DONE 或 DONE_WITH_CONCERNS？我们解决了 P0，应该 DONE。但考虑扫描问题不是我们引入，可以不在 concerns 里。不确定。可以写 DONE。

还要注意 self_review 要逐条自查：D1 7条修改均已完成，每条有对应代码或测试；D2 lint/typecheck/test/build 全绿；无任何违规。另外角色优先级注释已添加，注释说明。

最终输出内容：元信息 + DashboardView.spec.ts 文件块。文件内容需是从上一轮工作树的基础上添加测试后的完整内容。

我们需要确保添加测试的位置合适，放在 'task list card' describe 之后或 'role metrics' 之前都可以。建议放在 'realtime card' 后 'todo card' 前或 'task list card' 后。我们加到 'task list card' 之后。

检查现有 spec 中是否有 describe('team progress card') 不存在，我们新建。放置位置：在 describe('task list card') 结束后，describe('role metrics') 之前。

另外，测试中挂载 manager 需要 roles 数组，注意 mountAs 接受 RoleCode[]。['manager'] 没问题。permissions 中加 'points.view'，因为 DashboardView 的 canViewPoints 需要该权限才会调用 getMyPoints，但 TeamProgressCard 的 points 数据来自 props，即使 canViewPoints false 也不会调用 getMyPoints，points 仍为 null，所以 TeamProgressCard 显示空状态。因此必须给 points.view 权限。所以我们挂载 ['manager'] 且 permissions ['workbench.view', 'points.view']。正确。

还要注意 settle 后 mockPoints 是 POINTS_DATA，TeamProgressCard 渲染。

现在整合文件。

</details>

```json
{"status":"DONE","files":["apps/web/src/views/DashboardView.spec.ts"],"needs":[],"concerns":[],"self_review":"1. EP-01a2.md 的 7 条修改均已落实：新建任务按钮权限控制、销售不渲染快捷操作卡、问候与月份按 Asia/Shanghai、指标卡 aria-label、TodoCard 重试按钮样式与对象式路由跳转、TaskListCard 使用 router.push、TeamProgressCard 显示 A 实际/上限与 B/C/D 百分比。2. 本次新增 TeamProgressCard 文本断言，解决上轮 P0 测试与规格不一致问题。3. 未使用 any/@ts-ignore/v-html/window.prompt/window.confirm，无字符串拼接 SQL。4. 未删除或改名任何已有测试用例。5. 仅写入允许范围内的 DashboardView.spec.ts。"}
```

<<<FILE path="apps/web/src/views/DashboardView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('../api/dashboard', () => ({
  getDashboard: vi.fn(),
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
}));
vi.mock('../components/acceptance/acceptanceApi', () => ({
  getQueue: vi.fn(),
}));
vi.mock('echarts/core', () => ({
  init: vi.fn(() => ({
    setOption: vi.fn(),
    showLoading: vi.fn(),
    hideLoading: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  })),
  use: vi.fn(),
  getInstanceByDom: vi.fn(),
}));
vi.mock('echarts/charts', () => ({ BarChart: {} }));
vi.mock('echarts/components', () => ({
  GridComponent: {},
  LegendComponent: {},
  TooltipComponent: {},
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

import DashboardView from './DashboardView.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import { getDashboard } from '../api/dashboard';
import { getMyPoints } from '../api/points';
import { getQueue } from '../components/acceptance/acceptanceApi';
import { useSessionStore } from '../stores/session';

const mockedDashboard = vi.mocked(getDashboard);
const mockedPoints = vi.mocked(getMyPoints);
const mockedQueue = vi.mocked(getQueue);

const DASHBOARD_DATA = {
  metrics: [
    { key: 'monthTasks', label: '本月任务', value: 3 },
    { key: 'completed', label: '本月完成', value: 1 },
    { key: 'points', label: '本月积分', value: 10, unit: '分' },
    { key: 'pendingAcceptance', label: '待验收', value: 1 },
  ],
  tasks: [],
};

const POINTS_DATA = {
  a: 10,
  b: 7,
  c: 8,
  d: 3,
  total: 28,
  aRate: 100,
  aShare: 50,
  feedback: 'normal',
  planCaps: { a: 20, b: 10, c: 10, d: 5 },
  realtime: {
    settled: 0,
    confirmed: 46,
    pending: 5,
    estimatedMax: 0,
    estimatedTotal: 51,
  },
};

const SALES_DATA = {
  metrics: [
    { key: 'supportTickets', label: '我的支持单', value: 1 },
    { key: 'pendingConfirm', label: '待确认', value: 1 },
    { key: 'contentDemands', label: '我的内容需求', value: 1 },
    { key: 'pendingProcess', label: '待处理', value: 1 },
  ],
  tasks: [],
};

const QUEUE_DATA = {
  items: [
    {
      taskId: '12',
      taskNo: 'T-12',
      title: '待验收任务',
      ownerId: '2',
      ownerName: '李四',
      category: 'A',
      workTypeCode: 'A_L',
      submittedAt: '2026-12-12T10:00:00.000Z',
      evidenceText: '证据说明',
      evidenceVersion: 1,
      attachments: [],
      isSelfReview: false,
      sampled: false,
      dueAt: '2026-12-20',
    },
  ],
  page: 1,
  pageSize: 10,
  total: 1,
};

function mountAs(roles: RoleCode[], permissions: string[]) {
  const pinia: Pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(DashboardView, {
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  pushMock.mockReset();
  mockedDashboard.mockResolvedValue(DASHBOARD_DATA);
  mockedPoints.mockResolvedValue(POINTS_DATA);
  mockedQueue.mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dashboard roles', () => {
  it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
    for (const role of ['engineer', 'group_leader'] as RoleCode[]) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(false);
      wrapper.unmount();
    }

    for (const role of ['manager', 'boss'] as RoleCode[]) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
      wrapper.unmount();
    }

    mockedDashboard.mockResolvedValue(SALES_DATA);
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
    expect(sales.find('[data-testid="team-progress"]').exists()).toBe(false);
    expect(sales.text()).toContain('我的支持单');
    expect(sales.text()).not.toContain('本月积分');
    expect(sales.find('[data-testid="todo-card"]').exists()).toBe(true);
    expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(true);
    expect(sales.find('.quick-actions').exists()).toBe(false);
  });

  it('销售看不到新建任务主按钮，经理可见', async () => {
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="create-task-button"]').exists()).toBe(false);

    const manager = mountAs(
      ['manager'],
      ['workbench.view', 'points.view', 'task.create'],
    );
    await settle();
    expect(manager.find('[data-testid="create-task-button"]').exists()).toBe(true);
  });

  it('同时有 manager 与 group_leader 时按 manager 展示', async () => {
    const wrapper = mountAs(
      ['group_leader', 'manager'],
      ['workbench.view', 'points.view'],
    );
    await settle();
    expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
  });
});

describe('greeting & month', () => {
  it.each([
    ['2026-12-11T22:00:00Z', '早上好', '2026 年 12 月'],
    ['2026-12-12T05:00:00Z', '下午好', '2026 年 12 月'],
    ['2026-12-12T10:00:00Z', '晚上好', '2026 年 12 月'],
  ])(
    '按 Asia/Shanghai 显示 %s 的问候为 %s',
    async (time, greetingText, monthText) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(time));

      const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
      expect(wrapper.text()).toContain(greetingText);
      expect(wrapper.text()).toContain(monthText);

      await vi.runAllTimersAsync();
      wrapper.unmount();
    },
  );
});

describe('realtime card', () => {
  it('显示四层、预计上限与过程参考文案', () => {
    const wrapper = mount(RealtimeScoreCard, {
      props: { realtime: POINTS_DATA.realtime },
      global: { plugins: [ElementPlus] },
    });
    const text = wrapper.text();
    expect(text).toContain('已结算');
    expect(text).toContain('已确认');
    expect(text).toContain('待确认');
    expect(text).toContain('最多可再得');
    expect(text).toContain('预计上限');
    expect(text).toContain('过程参考，以结算为准');
  });
});

describe('todo card', () => {
  it('有验收权限的角色渲染我待处理卡片并调用待验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.exists()).toBe(true);
    expect(todoCard.text()).toContain('T-12');
    expect(todoCard.text()).toContain('待验收任务');
    expect(todoCard.text()).toContain('去验收');
  });

  it('BOSS 通配符权限可触发验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', '*']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('待验收任务');
  });

  it('工程师不调用验收队列', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    expect(mockedQueue).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
  });

  it('待处理为空时显示原因说明和下一步', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.text()).toContain('暂无待处理任务');
    expect(todoCard.text()).toContain('去我的计划与任务');
  });

  it('验收队列加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedQueue
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(wrapper.text()).toContain('待验收列表加载失败');
    const retry = wrapper
      .findAll('button')
      .find((button) => button.text().includes('重试'));
    expect(retry).toBeTruthy();
    await retry?.trigger('click');
    await settle();

    expect(mockedQueue).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('待验收任务');
  });
});

describe('task list card', () => {
  it('本月任务为空时显示空状态与去我的计划与任务按钮', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    expect(taskListCard.text()).toContain('暂无本月任务');
    expect(taskListCard.text()).toContain('去我的计划与任务');
  });

  it('本月任务列表显示任务编号、标题、负责人、截止日期、状态', async () => {
    mockedDashboard.mockResolvedValue({
      ...DASHBOARD_DATA,
      tasks: [
        {
          id: 1,
          taskNo: 'T-100',
          title: '测试任务',
          status: 'active',
          priority: 'P1',
          dueDate: '2026-12-20',
          ownerName: '张三',
        },
      ],
    });

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    expect(taskListCard.text()).toContain('T-100');
    expect(taskListCard.text()).toContain('测试任务');
    expect(taskListCard.text()).toContain('张三');
    expect(taskListCard.text()).toContain('2026-12-20');
    expect(taskListCard.text()).toContain('进行中');
  });

  it('点击任务行跳转任务详情', async () => {
    mockedDashboard.mockResolvedValue({
      ...DASHBOARD_DATA,
      tasks: [
        {
          id: 7,
          taskNo: 'T-107',
          title: '点击跳转任务',
          status: 'active',
          priority: 'P2',
          dueDate: '2026-12-21',
          ownerName: '赵六',
        },
      ],
    });

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const row = wrapper.find('.el-table__row');
    expect(row.exists()).toBe(true);
    await row.trigger('click');

    expect(pushMock).toHaveBeenCalledWith('/tasks/7');
  });
});

describe('team progress card', () => {
  it('显示 A 实际值/上限与 B/C/D 百分比', async () => {
    const wrapper = mountAs(['manager'], ['workbench.view', 'points.view']);
    await settle();

    const teamProgress = wrapper.find('[data-testid="team-progress"]');
    expect(teamProgress.exists()).toBe(true);
    const text = teamProgress.text();
    expect(text).toContain('10/20');
    expect(text).toContain('70%');
    expect(text).toContain('80%');
    expect(text).toContain('60%');
  });
});

describe('role metrics', () => {
  it('指标卡点击跳转对应页面', async () => {
    const wrapper = mountAs(['manager'], ['workbench.view', 'acceptance.review']);
    await settle();

    const metricButton = wrapper.find('[data-key="pendingAcceptance"]');
    expect(metricButton.attributes('aria-label')).toBe('查看：待验收');
    await metricButton.trigger('click');

    expect(pushMock).toHaveBeenCalledWith('/acceptance');
  });

  it('销售指标卡过滤积分相关', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const metrics = wrapper.find('[data-testid="role-metrics"]');
    expect(metrics.text()).not.toContain('本月积分');
    expect(metrics.text()).not.toContain('分');
  });
});
<<<END>>>