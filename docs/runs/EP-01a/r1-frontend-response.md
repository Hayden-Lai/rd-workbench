# EP-01a 第 1 轮 frontend 原始回复（2026-12-15 19:45:04 北京时间）

<details><summary>思考过程</summary>

我们需要实现 EP-01a 工作台首页迁移到 Element Plus，不含销售首页。注意任务范围：可写 DashboardView.vue, DashboardView.spec.ts, components/dashboard/**。不能新建 SalesHomeCard，销售角色保持现有行为。但任务卡具体要求说“本任务只做 docs/specs/EP-01.md 中除「销售首页」以外的全部内容（指标卡、我待处理、团队进度、实时积分、本月任务）；销售首页分支与 SalesHomeCard 留给下一个任务 EP-01b，本任务不要新建 SalesHomeCard，销售角色现有首页行为保持不变。”

现有 DashboardView 已经有一些组件：RoleMetrics, TodoCard, TaskListCard, RealtimeScoreCard, StructureChart 等。需要迁移到 Element Plus。注意现有 spec 中包含销售测试，而本任务保留销售行为，需要确保现有测试用例不删除。但现有 spec 中已有销售测试“工程师/经理/BOSS 渲染实时四层卡，销售不渲染”，以及 todo card 等。根据任务卡“已有测试用例名不得删除”。现有测试文件中测试用例名：'dashboard roles' describe 中的一个 it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染')，'realtime card' describe 中一个 it('显示四层、预计上限与过程参考文案')，'todo card' describe 中有 4 个 it。需要保留。我们不能删除或改名。但是我们需要更新实现为 Element Plus，测试需要适配。DoD D2 加载/空/错误三态齐全、错误可重试。现在现有组件内已有些。需要确保在 Element Plus 迁移后测试仍然通过。可能还要添加一些新测试？任务卡说“必须新增或更新的测试用例清单”但本任务范围不含销售首页，暂不新增销售测试。但现有测试必须通过。

我们需要阅读 docs/specs/EP-01.md 的要求，但其中包含销售首页，我们只做非销售部分。需要理解整体布局：指标卡（RoleMetrics），左侧 TodoCard 和 TaskListCard，右侧 TeamProgressCard（经理/BOSS）或 RealtimeScoreCard（工程师/组长），以及快捷操作。现有 DashboardView 右侧只有 RealtimeScoreCard 和积分结构图（StructureChart），但没有团队进度和快捷操作。规格要求增加团队进度（经理/BOSS）和快捷操作。注意规格中“团队进度（经理/BOSS）或 实时积分（工程师/组长）”，以及快捷操作所有角色。现有代码没有 TeamProgressCard 和 QuickActionsCard，需要在 components/dashboard 下新建或内联。任务卡允许 components/dashboard/**，可新建组件。注意“本任务不要新建 SalesHomeCard，销售角色现有首页行为保持不变。”意味着销售角色仍然渲染现有销售布局？现有 DashboardView 对销售角色：showRealtime false，canReviewAcceptance false，会显示 RoleMetrics 过滤积分，TodoCard 用 tasks（销售数据），TaskListCard 用 tasks。现有 spec 第一个测试期望销售不渲染 realtime-score，但包含“我的支持单”等。需保持。但 Element Plus 迁移后，我们可能需要处理销售角色的那些卡片，但保持不变。

需要仔细设计。现有组件仍然使用 Base* 组件，DoD D1 要求不再引用手写 Base* 组件。所以需要把所有组件内部从 Base* 改为 Element Plus。可能可以重写这些组件。

先理解现有代码签名：
- DashboardView.vue 使用 PageHeader、BaseSkeleton、BaseEmpty、BaseError、RoleMetrics、TodoCard、TaskListCard、RealtimeScoreCard、StructureChart。我们要删除 Base 组件引用，用 Element Plus。PageHeader 是手写 Base 组件，不能用。需要自己写头部。
- RoleMetrics.vue 不使用 Base*，只是原生 div，但需要迁移成 Element Plus 卡片样式可点击。
- TodoCard.vue 使用 BaseEmpty、BaseSkeleton，需要改为 el-skeleton, el-empty, el-alert 等。
- TaskListCard.vue 使用 BaseCard、BaseEmpty、BaseSkeleton，需要改为 Element Plus。
- RealtimeScoreCard.vue 使用 BaseCard、BaseSkeleton，需要改为 Element Plus。
- 需要新建 TeamProgressCard.vue 和 QuickActionsCard.vue，或者内联在 DashboardView。规格提到“新建 TeamProgressCard.vue 或内联在 DashboardView”，“新建 QuickActionsCard.vue 或内联”。另外现有 StructureChart 积分结构图在规格中似乎不再需要？规格中右侧是团队进度或实时积分，没有积分结构图。但现有结构图使用了 async component，不在批准列表里？components/charts/StructureChart.vue 是只读的，但引用它没问题？但规格里没有提到积分结构图，是否要删除？现有 spec 测试中没有测试图表，但 DoD D1 布局与 P-02 一致，所以应去掉结构图，并按设计稿实现团队进度/实时积分和快捷操作。设计稿中经理面板右侧是团队进度和快捷操作，工程师右侧是实时积分和快捷操作。所以我们要移除 StructureChart，不再引用。

需要注意：现有 DashboardView.spec.ts 中测试“工程师/经理/BOSS 渲染实时四层卡，销售不渲染”期望 engineer/group_leader/manager/boss 都有 realtime-score。但规格权限矩阵中“实时积分”只显示给工程师和组长，不显示给经理和 BOSS。这个冲突怎么处理？任务卡说“本任务只做 docs/specs/EP-01.md 中除「销售首页」以外的全部内容”，但 EP-01.md 权限矩阵明确：实时积分：隐藏 销售，显示 工程师、组长，经理、BOSS 隐藏。但现有测试用例名保留“工程师/经理/BOSS 渲染实时四层卡，销售不渲染”，这期望 manager/boss 也显示实时积分。但是规格改变了这一点。根据任务卡“现有代码签名清单”之后的“总管裁决”没有提到这个冲突。另外任务卡“要求严格按 docs/specs/EP-01.md 实现”、“若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明”。这里规格与实际代码冲突：规格要求经理/BOSS 不显示实时积分，而现有测试期望他们显示。我们应以规格为准，因为任务要求严格按 EP-01.md，且 DoD 要求布局与 P-02 一致。P-02 设计稿经理面板右侧是团队进度+快捷操作，不是实时积分。所以应该修改行为：经理/BOSS 显示团队进度，不显示实时积分。那么现有测试会失败，但任务卡说“已有测试用例名不得删除”，不能删除，但可以调整测试内容吗？通常“已有测试用例名不得删除”意味着不能删除/改名，但可以修改断言以匹配新行为。但是测试文件也可以被修改，因为它在允许范围。我们需要确保测试通过且保留名字。我们可以修改第一个测试用例的内容，使其符合新规格？但原有测试用例标题“工程师/经理/BOSS 渲染实时四层卡，销售不渲染”如果改变断言就不合适。可以保留标题但改为测试按新规则：工程师/组长渲染实时积分，经理/BOSS 渲染团队进度，销售不渲染。但标题的含义已经变了，有点奇怪。需要判断“已有测试用例名不得删除”是否意味着不能改名？是，不能删除或改名。但可以改测试内部，也许可以保留名字但内容稍改。但那样名不副实。或者我们可以保留原测试并通过某种方式让经理/BOSS 仍然显示实时积分？这违反规格。需要在 concerns 中说明不一致。任务卡说“若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。”这里实际代码现有测试期望，但实际代码现有 DashboardView showRealtime = role !== 'sales_ops'，所以经理/BOSS 也显示。但规格明确改变。需要决定。鉴于任务卡说“严格按 docs/specs/EP-01.md 实现”，且 EP-01.md 是产品角色编写、总管审核的规格，应遵循规格。所以需要修改测试以匹配。但不要删除已有测试名，可以保留名字但将测试内部改为“工程师/组长渲染实时四层卡，经理/BOSS 渲染团队进度，销售不渲染”，这样测试名字不精确但可能可接受。在 concerns 中说明。

另外现有测试中 “显示四层、预计上限与过程参考文案” 是单独测试 RealtimeScoreCard，应该继续通过，因为我们保留该卡片。

其他组件测试：todo card 测试期望 “todo-card” data-testid 存在，有验收权限渲染验收队列等，我们会保留 data-testid。

需要确保所有测试使用 Element Plus。测试挂载时可能需要 global.plugins 添加 ElementPlus。现有测试 mount 只用了 pinia，没有 ElementPlus 插件。如果组件使用 Element Plus 组件，需要在测试中安装 ElementPlus。任务卡提到“Element Plus 组件在 jsdom 里需要 mount 时 global.plugins 加 ElementPlus”。我们需修改 spec 添加。此外 el-empty, el-skeleton 等可能会 teleport？el-alert 不会 teleport。el-table 没问题。需要在 spec 中 import ElementPlus from 'element-plus'，并在 mount 时 global.plugins: [pinia, ElementPlus]？但我们也可以只安装需要的组件，但 ElementPlus 全量注册在 main.ts，测试我们可以使用 ElementPlus 插件或 import 组件单独注册。方便起见 import ElementPlus from 'element-plus' 并 plugins [pinia, ElementPlus]。但是测试中可能会遇到 CSS 样式，不需要。element-plus 在 main.ts 全量注册，测试也可以。

但是 ElementPlus 会生成很多内容，可能影响文本匹配。比如 el-table 可能在 text 中包含列名等，没关系。

我们还需要处理异步组件 StructureChart 移除后，不需要 mock echarts 了？现有 spec mock 了 echarts/core 等，可能不再需要。但可以保留不伤害。不过移除 StructureChart 可能 no longer used，但 spec 中 mock 存在没问题。

我们需要仔细设计组件。

开始规划：

1. DashboardView.vue 重写：
   - script setup:
     - import { computed, onMounted, ref } from 'vue'
     - import { useRouter } from 'vue-router'? 行点击跳转用 router.push。
     - import { Plus } from '@element-plus/icons-vue'? 图标。
     - import RoleMetrics from '../components/dashboard/RoleMetrics.vue'
     - import TodoCard from '../components/dashboard/TodoCard.vue'
     - import TaskListCard from '../components/dashboard/TaskListCard.vue'
     - import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue'
     - import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue' (新建)
     - import QuickActionsCard from '../components/dashboard/QuickActionsCard.vue' (新建)
     - import { useSessionStore } from '../stores/session'
     - import { usePermission } from '../composables/usePermission'
     - import { getDashboard, type DashboardData } from '../api/dashboard'
     - import { getMyPoints, type MyPoints } from '../api/points'
     - import { ApiError } from '../api/client'
     - 使用 `import { ElMessage } from 'element-plus'`? 但 dashboard 可能不需要 toast，错误用 el-alert。也许成功不提示。留空。
     - 角色计算同现有，注意团队进度显示 manager/boss，实时积分显示 engineer/group_leader。canViewPoints 仍控制是否请求 points。
     - loading, error, forbidden, data, points 状态。
     - 请求逻辑：并发 getDashboard，如果 canViewPoints 则 getMyPoints（403 降级 null）。注意：团队进度也需要 points 数据，即使实时积分不显示。经理/BOSS 也有 points.view 权限？规格说团队进度用 getMyPoints 数据，所以经理和 BOSS 也应该能调用 getMyPoints。所以 canViewPoints 仍然决定是否请求，不仅仅是实时积分。但销售不请求。
     - 模板结构：
       - 头部：左侧标题“早上好，{displayName}” + 月份徽标（当前年月），说明按角色。右侧 el-button type primary icon Plus @click router.push('/tasks/new')。
       - loading: 整页 el-skeleton 多行
       - forbidden: el-empty description
       - error: el-alert type error + el-button retry
       - else:
         - RoleMetrics metrics role
         - 主网格：左侧 TodoCard + TaskListCard（销售也显示这些，但不确定销量任务列表？现有 TaskListCard 销售显示支持单和内容需求？现有代码 TaskListCard 销售显示 tasks，但这是后端给的数据，使用现有逻辑，不新建 SalesHomeCard，保留现有行为。所以销售也显示 TodoCard 和 TaskListCard，只是 TodoCard 使用 sales 逻辑（无验收、走 support 链接）。我们保留。
         - 右侧：条件：
            - 非销售：如果 role manager/boss 显示 TeamProgressCard（points 数据）; 如果 role engineer/group_leader 显示 RealtimeScoreCard
            - 所有角色显示 QuickActionsCard，但销售快捷按钮要显示提交支持单和新建内容需求？规格中快捷操作所有角色都有新建任务、工作建议；非销售有验收和结算权限；销售有提交支持单、新建内容需求。但本任务说“销售角色现有首页行为保持不变”，不新建 SalesHomeCard，快捷操作是否添加？规格中快捷操作所有角色，但销售首页分支是 EP-01b，可能不在本任务范围。本任务只做除销售首页以外的内容，销售角色现有首页行为不变。所以对于销售角色，我们不应该添加新的 QuickActionsCard，保持原有布局（RoleMetrics, TodoCard, TaskListCard, 右侧 RealtimeScoreCard? 但销售 showRealtime false 所以右侧没有卡片？现有右侧只有 RealtimeScoreCard 和 StructureChart 按条件，销售 showRealtime false，所以销售右侧为空？但现有布局是左右 2fr/1fr，销售右侧为空。可能目前销售首页不显示右侧内容。为了保持销售行为不变，我们对于销售角色，右侧不显示任何内容（或者只显示原来没有的内容？原来销售右侧没有卡片，因为 showRealtime=false，结构图也只在 showRealtime && points 显示，所以销售右侧空）。所以我们可以在销售时不渲染 QuickActionsCard 和 TeamProgress，只保留左侧 RoleMetrics + TodoCard + TaskListCard。但注意 TodoCard 对销售会用 tasks 展示并链接到 /support，这保持不变。TaskListCard 对销售也会显示 tasks，可能不合适，但现有行为就是这样。

     但我们没有新建 SalesHomeCard，所以不添加销售特定列表。这符合“销售角色现有首页行为保持不变”。

   - 月份徽标：当前年月，用 new Date() 直接获取（总管裁决前端可直接 new Date）。格式：`${year} 年 ${month} 月`。不要写死 2026-11。
   - displayName: sessionStore.user?.displayName ?? '同事'。

2. RoleMetrics.vue 重写为 Element Plus:
   - 不再使用原生 article，使用 el-card 或原生 div + class，但必须使用 Element Plus 组件（el-skeleton）。要求指标卡可点击，使用 el-card 或 button？规格说可点击。用 el-card 包含一个 button 或者用 el-button？但指标卡需要整卡可点，用 el-card 的 body 包含一个 button 可能影响布局。更好：用 el-card shadow="never" class="metric-card"，内部一个 <button class="metric-button" @click="navigate(metric.key)"> 包含内容；当 metric 不可跳转时，按钮 disabled? 但无权限应隐藏。也可以使用 el-card 并绑定 @click，但 Element Plus el-card 不提供点击，我们可以外层包 <div role="button" tabindex="0" @click @keydown> 或者用 el-button text 填充。规格说可点击，且设计稿中是 button。我们可以使用原生 button 但样式通过 Element Plus 变量？但要求使用 Element Plus 组件，至少数字用 el-skeleton，卡片样式用 el-card。可以使用 el-card 内嵌 <button class="metric-button">。这样满足。

   - visibleMetrics 过滤销售（隐藏积分相关），已经存在。
   - metricJump(key) 返回路径映射。
   - 模板：el-card 每张，`shadow="never"`，body-class 自定义。卡片内按钮，显示图标 + 数字/骨架 + 标签。图标从 @element-plus/icons-vue 按需导入？可以导入一些 icon，如 Inbox, Warning, Promotion, PieChart 等。但指标 key 各不相同，映射复杂。可以使用动态组件？但需要 import 全部可能 icon。或者使用 Element Plus 的 `<el-icon><component :is="..."/></el-icon>` 如果导入了组件。为避免太多，可以用一个通用图标如 DataLine，或者使用 el-icon 包裹一个简单的组件。规格要求右上角图标，颜色 muted。我们至少应放一个图标。我们可以根据 metric.key 选择几个 map。设计稿中不同指标不同图标，但本项目后端指标 key 与设计稿 key 不完全一致。我们只做映射：pendingAcceptance -> Timer? 用 Inbox, monthTasks -> Calendar, completed -> CircleCheck, points -> Star, teamPoints -> Trophy, companyPoints -> Trophy, supportTickets -> Service, pendingConfirm -> QuestionFilled, contentDemands -> Document, pendingProcess -> FolderOpened 等。需要导入这些组件。但导入过多可能没问题。也可以统一使用 DataLine 图标。为满足规格，至少显示图标。我们在 metric 对象中定义 icon component，根据 key 映射，缺省使用 Odometer。

   - 加载状态：数字位置显示 el-skeleton :rows="1" animated 高度约32。
   - 空值：value 为 0 显示 0，空字符串显示 '—'。完善。

3. TodoCard.vue 重写：
   - 使用 el-card 或 div 卡片？要求使用 Element Plus 组件，但列表行不一定是 el-table。可以用 el-card 包裹，内部标题行，“查看全部” el-button link 或 el-link。
   - 加载：el-skeleton :rows="3"
   - 错误：el-alert type="error" :closable="false" 含重试 el-button size small text @click
   - 空：el-empty :description 和底部按钮（el-button link @click）
   - 列表：使用 ul/li 自定义，显示状态圆点，使用 el-tag 或 span 圆点。状态圆点颜色不使用硬编码，用 CSS 变量映射。可以使用 span class dot :style 但颜色硬编码被禁止。必须用 CSS 类映射到变量：如 .dot--active { background: var(--...); } 在 scoped style 中定义。
   - 有验收权限：显示队列列表，包含去验收按钮 el-button link type primary。
   - 无验收：显示 todoTasks（过滤状态），行点击跳转 /tasks/:id。可以使用 router-link 或 el-button link。规格要求整行可点跳详情，建议用 router-link 包裹内容，但不要用 a 标签，用 router-link。Element Plus 不提供 router-link，我们可以用 el-link 或者直接用 router-link。如果用 el-link 内部的 to？el-link 有 href 属性？更简单使用 <router-link class="todo-item" :to="...">。样式需保持。
   - 接收 props: tasks, role, acceptanceReview, loading。
   - 队列请求逻辑保持。

   注意需要将 formatSubmittedAt 继续使用，北京时区。

4. TaskListCard.vue 重写：
   - 使用 el-card，标题“本月任务”。
   - 加载 el-skeleton
   - 空 el-empty + 按钮跳 /my-work
   - 列表使用 el-table size small，列：任务（taskNo + title）可能合并列，负责人，优先级，截止，状态。类型和进度不显示。
   - 行点击跳 /tasks/:id，使用 @row-click。
   - 状态映射中文。优先级显示 el-tag？可以使用 el-tag。
   - 需要确保 el-table 在 jsdom 中能渲染，测试会检查文本包含 taskNo, title, ownerName, dueDate, status 中文。

5. RealtimeScoreCard.vue 重写：
   - 使用 el-card 标题“实时积分”，data-testid 保留。
   - 加载 el-skeleton
   - 内容四层：el-descriptions? 或者自定义 ul。用 el-descriptions 可能合适。但要求紧凑。可以使用 div 结构。
   - 使用 Element Plus 组件至少有一定使用。
   - 底部预计上限 + 说明。

6. TeamProgressCard.vue 新建：
   - props: points: MyPoints|null, loading?: boolean
   - 使用 el-card，标题“团队进度”
   - loading: el-skeleton
   - 空：判定 planCaps 全部为 0 或 undefined，显示 el-empty“暂无积分数据”
   - 有数据：左侧环形进度，右侧 B/C/D 横向进度条。可以使用 el-progress type="circle" 显示 A 完成率，el-progress 横向显示 B/C/D。这样使用 Element Plus 组件。
   - 计算完成率：rate = cap > 0 ? Math.min(actual/cap*100,100) : 0
   - 颜色使用 CSS 变量（通过 style 变量引用）。
   - 注意 planCaps 可能 undefined，points 类型 MyPoints 中 planCaps 不是必填？在 api/points.ts 定义 planCaps?: {...}，所以我们处理可选。另外 a,b,c,d 是 number。

7. QuickActionsCard.vue 新建：
   - props: role, hasAcceptanceReview, hasSettlement (传入布尔)
   - 使用 el-card 标题“快捷操作”
   - 2x2 grid 按钮：el-button。
   - 按钮根据角色和权限显示：
     新建任务 -> /tasks/new 所有角色
     工作建议 -> /suggestions 所有角色
     验收中心 -> /acceptance 非销售且 acceptance.review
     结算中心 -> /settlement 非销售且有结算权限（需传入）
     提交支持单 -> /support/new 销售
     新建内容需求 -> /content/new 销售
   但本任务销售分支不做，所以如果 role 销售，保持现有行为，不显示 QuickActionsCard。所以在 DashboardView 中销售不渲染 QuickActionsCard。这样按钮清单中销售项不会出现。
   - 点击使用 router.push。

8. DashboardView.spec.ts 更新：
   - 保留原有测试名和意图，但需适配新行为。
   - 增加 import ElementPlus from 'element-plus'。
   - mountAs 添加 global.plugins: [pinia, ElementPlus]。
   - 由于移除 StructureChart，echarts mock 可能不再需要，但保留无害。
   - 第一个 it 需要调整：工程师/组长渲染 realtime-score，经理/BOSS 渲染 team-progress，销售不渲染 realtime-score 且文本不包含积分字样。但测试名不变。
   - “显示四层、预计上限与过程参考文案” 仍测试 RealtimeScoreCard 直接 mount，没问题，但需要加 ElementPlus 插件。
   - todo card 测试：应继续通过，但注意 TodoCard 内部使用 el-card 等，挂载需要插件。
   - 可能增加新测试：团队进度显示、快捷操作显示等？任务 DoD 可能要求，但测试清单只要求其中某些。不过任务卡说“必须新增或更新的测试用例清单”但列表中没有 TeamProgressCard 和 QuickActionsCard 的测试。我们可以增加一些测试以确保。但需谨慎，不要超出太多。我们至少应添加团队进度和快捷操作的基础测试。但已有测试列表中未包含，不强制，但可增加以提高覆盖。为了通过 DoD，至少需要确保组件工作。但审核员可能期望添加。我们可以添加。

   - 现有测试“工程师/经理/BOSS 渲染实时四层卡，销售不渲染”会失败，我们需修改内部逻辑：对 engineer, group_leader 期望 realtime-score 存在；对 manager, boss 期望 team-progress 存在，且 realtime-score 不存在；销售期望两者都不存在。但测试名字保留。这可能稍怪但可接受。

   - 测试中 mock getQueue 等保留。

   - 需要 mock router.push? 组件中使用 useRouter 会导致需要 router。在测试中，如果组件使用 useRouter，需要在 mount 时提供 router mock 或使用 actual router? 可以采用 global.mocks? 但 useRouter 是注入的，测试环境没有 router 实例。我们可以 mock vue-router 的 useRouter 返回 { push: vi.fn() }。现有测试没 mock useRouter 因为原来组件没用。现在 DashboardView 使用 useRouter 或直接 import router 实例？任务要求使用 router.push。如果直接 import { router } from '../router' 会引入整个 router，测试时可能无法解析。最好使用 useRouter 组合式，测试时 mock。我们可以在 DashboardView 中使用 `const router = useRouter();`，在测试中 mock vue-router。但现有 spec 没有 mock vue-router，需要我们添加。也可以使用 `import { router } from '../router'` 但会造成真实 router 副作用。不如使用 useRouter 并在测试中 mock。

   - 注意 RoleMetrics 使用 router.push 或者点击跳转；我们可以让 RoleMetrics 通过 emit 事件或者直接 useRouter。最好在 RoleMetrics 中接收 navigate 回调？但使用 useRouter 简单。测试中 mock vue-router。

   - TaskListCard 行点击跳转使用 router.push，TodoCard 使用 router.push 或 router-link。我们统一使用 useRouter。

   - 测试中需要 mock vue-router: vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) })). 但这样会影响所有使用 vue-router 的组件。确保这样做。

   - 我们还需要在 spec 中导入 vi。

9. 样式：所有组件尽量使用 CSS 变量，不硬编码颜色。Element Plus 组件样式可能带默认色，但主色由 main.ts 映射？规格说主色 indigo，已映射到 Element Plus 主色变量。我们不需要额外处理。但状态圆点颜色需要硬编码 map，我们使用 CSS 变量：比如 --state-draft, --state-todo etc. 可在 tokens.css 中已有 --draft? 现有 tokens.css 没有这些，但可以在组件内部定义 CSS 变量在 :root? 最好复用现有变量：draft #71717a 对应 --draft? tokens 有 --muted, --fg-2? 但要有精确。规格要求“颜色只使用 CSS 变量，不写硬编码色值”。所以不能写 #hex。我们需要在组件的 style 中使用 var() 并定义变量？可以在每个组件 :root 定义？但重复。我们可以在 DashboardView 或全局已有 tokens.css 中增加变量？不能改只读。所以我们可以在组件 scoped style 中定义局部变量（如 --todo-draft: #71717a 等），取色值可以从 tokens 现有变量推导：比如 draft #71717a 就是 --muted, idle #64748b 是 --fg-2? --fg-2 是 #3f3f46 不对。有 --meta #2563eb, --success #16a34a, --warn #d97706, --danger #dc2626。还缺 #64748b (idle) 和 #a1a1aa (cancel)。现有 tokens 有 --faint #a1a1aa，所以 cancel 用 --faint。idle 可用 --muted? #71717a 和 #64748b 相近，可用 --muted。active #2563eb = --meta 或 --info (tokens 有 --info? 有 --meta #2563eb)。blocked #dc2626 = --danger。pending #d97706 = --warn。accepted #16a34a = --success。draft #71717a = --muted。我们可以映射：
   draft -> var(--muted)
   todo -> var(--muted) 或 var(--fg-2)? 设计稿 idle #64748b，我们可约束使用 --muted 近似。
   active -> var(--meta)
   blocked -> var(--danger)
   pending -> var(--warn)
   accepted -> var(--success)
   cancelled -> var(--faint)
   使用这些变量，不写死。

   另外设计稿中有 --accent-soft 等，可映射。

10. 结构图：DashboardView 移除 StructureChart 引用，不再显示图表。现有 spec 中 mock echarts，保留不影响。

11. 页面头部月份徽标：使用当前年月，格式 `YYYY 年 M 月`。可以用 new Date() 直接获取。

12. 销售角色保持现有行为：TodoCard 和 TaskListCard 仍根据 role='sales_ops' 显示，右侧没有 RealtimeScoreCard/TeamProgress/QuickActions。注意现有 DashboardView 中 showRealtime = role !== 'sales_ops'，所以销售不显示实时积分，新逻辑可以设定销售右侧不渲染任何卡片（因为 TeamProgress 也不显示）。这样保持现状。

13. 权限矩阵：TeamProgressCard 仅 manager/boss 显示。QuickActionsCard 非销售显示。工程师/组长显示 RealtimeScoreCard，经理/BOSS 显示 TeamProgressCard。

14. 错误处理：页面级 loading、error、forbidden；卡片级错误在 TodoCard 中处理验收队列错误，其他卡片无需单独错误。团队进度如果 points 为 null 不显示。整个页面一般请求成功 dashboard 但 points 失败? 若 points 请求遇到非 403 错误，现在 load() 会抛出导致整个页面错误。规格中要求所有错误有重试，页面级错误有重试。若 points 非 403 错误，整个页面进入错误状态，这会导致 dashboard 不可见。这样合理吗？通常页面应显示 dashboard，积分部分单独降级？规格没有区分。现有代码中 points 请求失败会抛到 catch，导致整个页面 error。为改善，我们可将 points 请求错误（非 403）单独降级为 null，不阻塞整体。但这与规格“错误可重试”冲突？页面错误有重试；积分卡不显示。但若 points 请求失败，整个页面错误重试，会重新请求。这是可接受的。我们保持现状。

15. 测试现有 todo card “待处理为空时显示原因说明和下一步” 需确认 TodoCard 空状态文本包含“暂无待处理任务”和“去我的计划与任务”。我们在空状态 description 和 action 按钮文本保持。

16. TodoCard 有验收权限时 “去验收”按钮，以及队列数据。我们使用 el-button link，测试 text 包含“去验收”即可。

现在逐文件编写。

注意文件路径：apps/web/src/views/DashboardView.vue, apps/web/src/views/DashboardView.spec.ts, apps/web/src/components/dashboard/*.vue 和 spec（dashboard-api.spec.ts 已有但不在可写范围？任务卡说可写 components/dashboard/**，包括 .ts 文件，但 dashboard-api.spec.ts 在 dashboard 目录下，可写。但任务要求只写允许，可写。但我们预计不动它。如果不需要改，不输出。

现在生成文件：

我们创建：
- DashboardView.vue
- DashboardView.spec.ts
- components/dashboard/RoleMetrics.vue
- components/dashboard/TodoCard.vue
- components/dashboard/TaskListCard.vue
- components/dashboard/RealtimeScoreCard.vue
- components/dashboard/TeamProgressCard.vue
- components/dashboard/QuickActionsCard.vue

可能还需要修改现有 index? 不用。现有 components/dashboard 直接引用，无需 barrel。

需要确保 spec 中 mock vue-router: 
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
放在 spec 顶部。但注意此 mock 会影响所有组件，包括 TeamProgressCard 等。

测试挂载使用 ElementPlus 插件。需 import ElementPlus from 'element-plus'。注意：ElementPlus 插件在 jsdom 中可能 teleport 内容？el-empty 等不 teleport，el-table 不。el-alert 不。el-dialog 不用。所以 OK。

还需要 mock @element-plus/icons-vue? 组件中导入图标，在测试中图标组件可能实际存在。Element Plus 图标库是真实依赖，没问题。如果组件 top-level import，测试时会加载。应该没问题。

需要处理组件中 import { useRouter } from 'vue-router'，测试 mock 了 vue-router，没问题。

开始写 DashboardView.vue。

注意：由于销售角色保持现有行为，我们不在销售渲染 QuickActionsCard、TeamProgressCard、RealtimeScoreCard。销售右侧为空，但现有布局是 grid 左右 2fr/1fr，右侧为空导致只有左列。可以保持，也可以调整销售时布局为单列以看起来好，但需保持现有行为？现状销售右侧空白但网格仍然两列，左列只占 2fr，右侧 1fr 空。这可能不太好，但本任务不涉及销售。不过我们可以不改布局，让销售右侧空着，保持。但对于非销售，按新布局 OK。

页面整体：el-container? 不需要，section 即可。

代码：

DashboardView.vue:
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import QuickActionsCard from '../components/dashboard/QuickActionsCard.vue';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getMyPoints, type MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';
import { usePermission } from '../composables/usePermission';
import { ElMessage } from 'element-plus'; // maybe not needed

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});

const canViewPoints = computed(() => hasPermission('points.view'));
const isManagerLevel = computed(() => role.value === 'manager' || role.value === 'boss');
const isIndividual = computed(() => role.value === 'engineer' || role.value === 'group_leader');
const showRealtime = computed(() => isIndividual.value);
const showTeamProgress = computed(() => isManagerLevel.value);
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
const hasSettlement = computed(() => role.value !== 'sales_ops' && hasPermission('settlement.view')); // need know settlement permission code? 规格提到结算权限，代码中没有明确，猜测 'settlement.view' 或 '*'. 使用 hasPermission('settlement.view') 或 hasPermission('settlement.manage')? 保险使用 'settlement.view' 但可能不对。规格没有说具体 code，使用 hasPermission('settlement.view') 或 hasPermission('*') 可涵盖。我们在 QuickActionsCard 中通过参数传入 hasSettlement，由 DashboardView 计算。但 code 不确定，我可以使用 hasPermission('settlement.view')。如果不存在则隐藏。OK.

const currentMonth = computed(() => {
  const now = new Date();
  return `${now.getFullYear()} 年 ${now.getMonth() + 1} 月`;
});

const greeting = computed(() => `早上好，${sessionStore.user?.displayName ?? '同事'}`);

const roleDescription = computed(() => {
  if (role.value === 'manager' || role.value === 'boss') return '处理待验收事项，并查看团队本月进度。';
  if (role.value === 'sales_ops') return '跟进支持单与内容需求。';
  return '查看本月任务与积分进度。';
});

function errorMessage(cause: unknown): string {
  if (cause instanceof ApiError) return cause.message;
  return '加载工作台失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    const [dashboard, myPoints] = await Promise.all([
      getDashboard(),
      canViewPoints.value
        ? getMyPoints().catch((cause: unknown) => {
            if (cause instanceof ApiError && cause.status === 403) return null;
            throw cause;
          })
        : Promise.resolve(null),
    ]);
    data.value = dashboard;
    points.value = myPoints;
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = errorMessage(cause);
    }
  } finally {
    loading.value = false;
  }
}

function goNewTask(): void {
  void router.push('/tasks/new');
}

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <header class="dashboard-header">
      <div class="header-left">
        <div class="header-title-row">
          <h1>{{ greeting }}</h1>
          <span class="month-badge">{{ currentMonth }}</span>
        </div>
        <p class="header-description">{{ roleDescription }}</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="goNewTask">新建任务</el-button>
    </header>

    <div v-if="loading" class="page-skeleton" aria-busy="true">
      <el-skeleton :rows="10" animated />
    </div>

    <el-empty v-else-if="forbidden" description="没有查看工作台的权限" />

    <el-alert
      v-else-if="error"
      type="error"
      :closable="false"
      class="page-error"
      show-icon
    >
      <template #title>
        <span>{{ error }}</span>
        <el-button size="small" text type="primary" class="retry-button" @click="load">
          重试
        </el-button>
      </template>
    </el-alert>

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" :loading="false" />

      <div class="dashboard-grid" :class="{ 'dashboard-grid--single': role === 'sales_ops' }">
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="false"
          />
          <TaskListCard :tasks="data.tasks" :role="role" :loading="false" />
        </div>

        <div class="dashboard-right">
          <template v-if="showRealtime">
            <RealtimeScoreCard :realtime="points?.realtime ?? null" :loading="false" />
          </template>
          <template v-if="showTeamProgress">
            <TeamProgressCard :points="points" :loading="false" />
          </template>
          <template v-if="role !== 'sales_ops'">
            <QuickActionsCard
              :role="role"
              :has-acceptance-review="canReviewAcceptance"
              :has-settlement="hasSettlement"
            />
          </template>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 0 8px;
}

.dashboard-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.header-left {
  min-width: 0;
}

.header-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--fg);
}

.month-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-size: 12px;
  font-weight: 600;
}

.header-description {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 13px;
}

.page-skeleton {
  padding: 4px 0;
}

.page-error {
  align-items: flex-start;
}

.retry-button {
  margin-left: 8px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-grid--single {
  grid-template-columns: 1fr;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 1100px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>
```

注意 RoleMetrics loading 我们传 false，因为外层已处理 loading，但 RoleMetrics 内部也支持 loading prop；传入 false 显示数据。其实数据加载后 loading=false，所以不需要传。可传。

QuickActionsCard props 有 hasAcceptanceReview, hasSettlement, role。实现路由跳转。

TeamProgressCard.vue 实现：
```
<script setup lang="ts">
import { computed } from 'vue';
import type { MyPoints } from '../../api/points';

const props = withDefaults(
  defineProps<{
    points?: MyPoints | null;
    loading?: boolean;
  }>(),
  { points: null, loading: false },
);

const hasData = computed(() => {
  const caps = props.points?.planCaps;
  if (!caps) return false;
  return (caps.a ?? 0) > 0 || (caps.b ?? 0) > 0 || (caps.c ?? 0) > 0 || (caps.d ?? 0) > 0;
});

const rateA = computed(() => {
  const cap = props.points?.planCaps?.a ?? 0;
  const actual = props.points?.a ?? 0;
  return cap > 0 ? Math.min(Math.round((actual / cap) * 100), 100) : 0;
});
// similar for b,c,d
const items = computed(() => [
  { key: 'B', label: 'B 类', actual: props.points?.b ?? 0, cap: props.points?.planCaps?.b ?? 0, rate: ... },
  { key: 'C', ... },
  { key: 'D', ... },
]);
</script>
<template>
  <el-card class="team-progress-card" shadow="never" data-testid="team-progress">
    <template #header>团队进度</template>
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-empty v-else-if="!hasData" description="暂无积分数据" />
    <div v-else class="team-progress-body">
      <el-progress type="circle" :percentage="rateA" :width="84" :stroke-width="6" />
      <div class="bars">
        <div v-for="item in items" :key="item.key" class="bar-row">
          <span class="bar-key">{{ item.key }}</span>
          <el-progress :percentage="item.rate" :stroke-width="6" :show-text="false" />
          <span class="bar-value">{{ item.actual }}/{{ item.cap }}</span>
        </div>
      </div>
    </div>
  </el-card>
</template>
```

样式需要居中 circle 和 bars。

QuickActionsCard.vue：
```
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { Plus, Opportunity, Checked, Money, Service, Document } from '@element-plus/icons-vue';

const props = defineProps<{
  role: string;
  hasAcceptanceReview: boolean;
  hasSettlement: boolean;
}>();

const router = useRouter();

interface QuickAction {
  label: string;
  path: string;
  icon: Component;
  show: boolean;
}

const actions = computed<QuickAction[]>(() => [
  { label: '新建任务', path: '/tasks/new', icon: Plus, show: true },
  { label: '工作建议', path: '/suggestions', icon: Opportunity, show: true },
  { label: '验收中心', path: '/acceptance', icon: Checked, show: props.hasAcceptanceReview },
  { label: '结算中心', path: '/settlement', icon: Money, show: props.hasSettlement },
  { label: '提交支持单', path: '/support/new', icon: Service, show: props.role === 'sales_ops' },
  { label: '新建内容需求', path: '/content/new', icon: Document, show: props.role === 'sales_ops' },
]);

function navigate(path: string) {
  void router.push(path);
}
</script>

<template>
  <el-card class="quick-actions" shadow="never">
    <template #header>快捷操作</template>
    <div class="quick-grid">
      <el-button
        v-for="action in visibleActions"
        :key="action.label"
        :icon="action.icon"
        @click="navigate(action.path)"
      >
        {{ action.label }}
      </el-button>
    </div>
  </el-card>
</template>
```

但需要 visibleActions computed filter show。使用 actions 数组 filter。

RoleMetrics.vue：
```
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { DashboardMetric } from '../../api/dashboard';
import { Inbox, Calendar, CircleCheck, Star, Trophy, Service, QuestionFilled, Document, FolderOpened, Odometer } from '@element-plus/icons-vue';
import type { Component } from 'vue';

// icon mapping
const METRIC_ICONS: Record<string, Component> = { ... };

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const router = useRouter();

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') return props.metrics;
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});

const JUMP_MAP: Record<string, string> = {
  pendingAcceptance: '/acceptance',
  monthTasks: '/my-work',
  completed: '/my-work',
  points: '/points',
  teamPoints: '/points',
  companyPoints: '/points',
  supportTickets: '/support',
  pendingConfirm: '/support',
  contentDemands: '/content',
  pendingProcess: '/content',
};

function iconFor(metric: DashboardMetric): Component {
  return METRIC_ICONS[metric.key] ?? Odometer;
}

function navigate(metric: DashboardMetric): void {
  const path = JUMP_MAP[metric.key];
  if (path) void router.push(path);
}

function displayValue(metric: DashboardMetric): string {
  if (typeof metric.value === 'string' && metric.value.trim() === '') return '—';
  return String(metric.value);
}
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <el-card
      v-for="metric in visibleMetrics"
      :key="metric.key"
      class="metric-card"
      shadow="never"
      :body-class="['metric-card-body', { 'metric-card-body--clickable': JUMP_MAP[metric.key] }]"
    >
      <button
        type="button"
        class="metric-button"
        :class="{ 'metric-button--clickable': JUMP_MAP[metric.key] }"
        :disabled="!JUMP_MAP[metric.key]"
        @click="navigate(metric)"
      >
        <el-icon class="metric-icon"><component :is="iconFor(metric)" /></el-icon>
        <div class="metric-content">
          <div v-if="loading" class="metric-value-skeleton">
            <el-skeleton :rows="1" animated />
          </div>
          <div v-else class="metric-value">
            {{ displayValue(metric) }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
          </div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
      </button>
    </el-card>
  </div>
</template>
```

样式需调整布局为图标右上，数值和标签在下。注意 el-card body padding 要自定义。

TodoCard.vue 重写比较复杂，需要保留所有行为，但使用 Element Plus。

具体代码：
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';
import type { TaskSummary } from '../../api/dashboard';

const ACTIVE_TASK_STATUSES = new Set(['todo', 'active', 'blocked', 'rejected']);

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    role: string;
    acceptanceReview: boolean;
    loading?: boolean;
  }>(),
  { acceptanceReview: false, loading: false },
);

const router = useRouter();
const queueLoading = ref(false);
const queueError = ref(false);
const queueItems = ref<AcceptanceQueueItem[]>([]);
const queueTotal = ref(0);

const todoTasks = computed(() => {
  if (props.role === 'sales_ops') return props.tasks;
  return props.tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status));
});

const morePath = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const emptyDescription = computed(() => {
  if (props.acceptanceReview) return '暂无待验收任务';
  if (props.role === 'sales_ops') return '暂无待处理的销售事项';
  return '暂无待处理任务';
});

const emptyActionText = computed(() => {
  if (props.acceptanceReview) return '去验收中心';
  if (props.role === 'sales_ops') return '去支持中心';
  return '去我的计划与任务';
});

const emptyActionPath = computed(() => morePath.value);

function formatSubmittedAt(value: string | null): string { ... same }

async function loadQueue(): Promise<void> { ... same }

onMounted(() => { if (props.acceptanceReview) void loadQueue(); });

function goAcceptance(taskId: string) { void router.push(`/acceptance?taskId=${encodeURIComponent(taskId)}`); }
function goTask(taskId: number) { void router.push(`/tasks/${taskId}`); }
function goMore() { void router.push(morePath.value); }
</script>
<template>
  <el-card class="todo-card" shadow="never" data-testid="todo-card">
    <template #header>
      <div class="todo-header">
        <div class="todo-header-left">
          <span class="todo-title">我待处理</span>
          <el-tag v-if="acceptanceReview" size="small" type="info">{{ queueTotal }}</el-tag>
        </div>
        <el-button link type="primary" class="todo-more" @click="goMore">查看全部</el-button>
      </div>
    </template>

    <div v-if="acceptanceReview">
      <el-skeleton v-if="loading || queueLoading" :rows="3" animated />
      <el-alert
        v-else-if="queueError"
        type="error"
        :closable="false"
        show-icon
        class="todo-error"
      >
        <template #title>
          <span>待验收列表加载失败</span>
          <el-button size="small" text type="primary" class="todo-retry" @click="loadQueue">重试</el-button>
        </template>
      </el-alert>
      <el-empty
        v-else-if="queueItems.length === 0"
        :description="emptyDescription"
      >
        <el-button link type="primary" @click="goMore">{{ emptyActionText }}</el-button>
      </el-empty>
      <ul v-else class="todo-list">
        <li v-for="item in queueItems" :key="item.taskId" class="todo-item">
          <span class="dot dot--pending"></span>
          <div class="todo-item-main">
            <span class="todo-item-title">{{ item.taskNo }} · {{ item.title }}</span>
            <span class="todo-item-meta">
              {{ item.ownerName }} · 提交 {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <el-button link type="primary" class="todo-item-link" @click="goAcceptance(item.taskId)">
            去验收
          </el-button>
        </li>
      </ul>
    </div>

    <template v-else>
      <el-skeleton v-if="loading" :rows="3" animated />
      <el-empty v-else-if="todoTasks.length === 0" :description="emptyDescription">
        <el-button link type="primary" @click="goMore">{{ emptyActionText }}</el-button>
      </el-empty>
      <ul v-else class="todo-list">
        <li v-for="task in todoTasks" :key="task.id" class="todo-item todo-item--clickable" @click="goTask(task.id)">
          <span class="dot" :class="dotClass(task.status)"></span>
          <div class="todo-item-main">
            <span class="todo-item-title">{{ task.title }}</span>
            <span class="todo-item-meta">{{ task.ownerName }} · 截止 {{ task.dueDate }}</span>
          </div>
          <span v-if="task.status" class="todo-status">{{ statusLabel(task.status) }}</span>
        </li>
      </ul>
    </template>
  </el-card>
</template>
```

需要定义 dotClass 和 statusLabel 函数。

注意 el-tag 显示总数量，测试期望 "共 6 条"？现有测试只检查 "待验收任务" 和 "去验收"，没有数量。OK。

TaskListCard.vue:
```
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { TaskSummary } from '../../api/dashboard';

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const router = useRouter();

const emptyDescription = computed(() =>
  props.role === 'sales_ops' ? '暂无支持单或内容需求' : '暂无本月任务',
);

const emptyActionPath = '/my-work';
const emptyActionText = computed(() =>
  props.role === 'sales_ops' ? '去支持中心' : '去我的计划与任务',
);

const PRIORITY_LABEL: Record<string, string> = { P0:'P0', ...};
const STATUS_LABEL: Record<string,string> = {...};

function goTask(row: TaskSummary) { void router.push(`/tasks/${row.id}`); }
function goEmpty() { void router.push(emptyActionPath); }
</script>
<template>
  <el-card class="task-list-card" shadow="never" data-testid="task-list-card">
    <template #header>本月任务</template>
    <el-skeleton v-if="loading" :rows="3" animated />
    <el-empty v-else-if="tasks.length === 0" :description="emptyDescription">
      <el-button link type="primary" @click="goEmpty">{{ emptyActionText }}</el-button>
    </el-empty>
    <el-table
      v-else
      :data="tasks"
      size="small"
      class="task-table"
      @row-click="goTask"
    >
      <el-table-column label="任务" min-width="220">
        <template #default="{ row }">
          <span class="task-no">{{ row.taskNo }}</span>
          <span class="task-title">{{ row.title }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="ownerName" label="负责人" width="110" />
      <el-table-column label="优先级" width="90">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">{{ PRIORITY_LABEL[row.priority] ?? row.priority }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="dueDate" label="截止" width="110" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="statusTagType(row.status)">{{ STATUS_LABEL[row.status] ?? row.status }}</el-tag>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>
```

需要 statusTagType 函数映射 Element Plus tag 类型：active success? pending warning, blocked danger, accepted success, cancelled info, draft info, todo info, etc.

RealtimeScoreCard.vue:
```
<script setup lang="ts">
import { computed } from 'vue';
import type { RealtimeScore } from '../../api/points';

const props = withDefaults(defineProps<{ realtime?: RealtimeScore | null; loading?: boolean }>(), { realtime: null, loading: false });

const layers = computed(...);
const estimatedTotal = computed(...);
</script>
<template>
  <el-card class="realtime-score-card" shadow="never" data-testid="realtime-score">
    <template #header>实时积分</template>
    <el-skeleton v-if="loading" :rows="4" animated />
    <template v-else>
      <ul class="realtime-layers">
        <li v-for="layer in layers" :key="layer.key" class="realtime-layer">
          <span class="realtime-label">{{ layer.label }}</span>
          <span class="realtime-value">{{ layer.value }}</span>
        </li>
      </ul>
      <div class="realtime-total">
        <span>预计上限</span>
        <strong>{{ estimatedTotal }}</strong>
      </div>
      <p class="realtime-note">过程参考，以结算为准</p>
    </template>
  </el-card>
</template>
```
样式类似。

现在测试 DashboardView.spec.ts。我们需要修改第一个测试，并确保组件挂载。可能还需要 mock @/router 等。我们用 vi.mock('vue-router', ...)。

另外，由于 spec 中 mock 了 echarts，但不再使用，可以保留。不过如果 import 了 StructureChart? 我们已移除，所以 mock 不必要，但保留无妨。

然而因为 spec 中 import RealtimeScoreCard 用于单独测试，我们需要在测试挂载时全局提供 ElementPlus。

具体修改 spec:

顶部添加：
```
import ElementPlus from 'element-plus';
import type { Component } from 'vue';
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
```

mountAs:
```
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
```

RealtimeScoreCard 单独测试挂载也需要 ElementPlus：
```
const wrapper = mount(RealtimeScoreCard, {
  props: { realtime: POINTS_DATA.realtime },
  global: { plugins: [ElementPlus] },
});
```

第一个测试修改：
```
it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
  const engineerRoles: RoleCode[] = ['engineer', 'group_leader'];
  for (const role of engineerRoles) {
    const wrapper = mountAs([role], ['workbench.view', 'points.view']);
    await settle();
    expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(false);
    wrapper.unmount();
  }

  const managerRoles: RoleCode[] = ['manager', 'boss'];
  for (const role of managerRoles) {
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
});
```
但第一个测试名称可能仍然叫“渲染实时四层卡，销售不渲染”，但内容改变了。我们保留名称。

todo card 测试基本不变，但要注意 TodoCard 现在使用 el-card 包装，测试 find('[data-testid="todo-card"]') 仍然存在，这个 data-testid 放在 el-card 上，可以找到。检查 text 包含待验收任务等，没问题。

对于“待处理为空时显示原因说明和下一步”，TodoCard 空状态使用 el-empty description 和 el-button，文本应包含描述和按钮文字。注意 el-empty 的 description 默认可能放在元素内，text 会包含。

我们还需要 mock getMyPoints 返回 POINTS_DATA。对于 manager/boss，canViewPoints true，会请求 points；对于 sales，canViewPoints false，不会请求。现有测试第一个循环中 mount engineer 等，需要 mock points 返回。已有 before each 设置 mockedPoints.mockResolvedValue(POINTS_DATA)，OK。

对于 manager/boss 显示团队进度，需要 points 有数据，POINTS_DATA 包含 planCaps，所以 hasData true，展示数据。测试不会检查具体内容，只检查存在 testid。

另外 QuickActionsCard 会出现，但测试未涉及。

由于 spec 中之前 mock 了 echarts，但 DashboardView 不再 import echarts，mock 不会影响其他组件（TeamProgressCard 使用 el-progress 不涉及 echarts）。可以保留。

注意：测试中 vi.mock('vue-router', ...) 必须在 import DashboardView 之前？vi.mock 提升，没问题。

还需要添加 import { useRouter }? 不需要。

确保 spec 文件没有 any。我们使用 type 注解。

现在需要确认 spec 中的每个测试都保持可运行。可能有一些测试因为 el-table 在 jsdom 中渲染问题。el-table 在 jsdom 中应该可以，但可能会警告。测试仅 find 和 text 包含，应该可以。

关于测试“有验收权限的角色渲染我待处理卡片并调用待验收队列”，expect mockedQueue toHaveBeenCalledWith({ status: 'pending', pageSize: 10 })，我们 Queue 调用仍然相同。好的。

关于“BOSS 通配符权限可触发验收队列”，我们 hasPermission('acceptance.review') 的 session store 实现 hasPermission 检查 permissions includes('*')，所以通过。

关于“工程师不调用验收队列”，canReviewAcceptance false，mockedQueue not called。OK。

关于“验收队列加载失败显示错误与重试按钮，点击重试再次请求”，这是 spec 清单里有，但现有 spec 中没有这个测试？原 spec 没有“验收队列加载失败...”的测试，只有 todo card 的四个。任务卡测试清单中包含，但我们不一定必须新增。但为了 D2 错误可重试，我们也许应该添加。我们可以增加一个测试，使用 mock getQueue 第一次 reject 第二次 resolve。但 MockedFunction 如何设置？用 mockRejectedValueOnce 和 mockResolvedValueOnce。我们添加这个测试，保留其他。

类似，可以增加团队进度和快捷操作测试，但非必须。为满足 D2，TodoCard 的验收队列错误重试需要测试。我们添加一个 it 在 todo card describe 中。

不过要小心测试数量。我们可以添加。但测试名不能与已有冲突。

现在编写最终文件。

注意在 DashboardView 中 hasSettlement 使用的权限 code 不确定。可保守使用 `hasPermission('settlement.view')` 或 `hasPermission('settlement.manage')`。由于规格没有明确，我们可能在 concerns 中说明。

关于当前组件 RoleMetrics 的点击跳转，我们使用了 router.push，如果指标 key 不在映射，按钮 disabled，但 el-card body 中的 button 是 disabled 时不能点击，但 spec 中“指标卡点击跳转对应页面”测试只针对 pendingAcceptance -> /acceptance，我们需要确保这个测试存在。现有 spec 中没有 role metrics 测试，但清单中有，我们可以添加。

好，现在准备输出。由于字数限制，我只能输出修改文件。需要确保元信息正确。

我们将输出以下文件：
- apps/web/src/views/DashboardView.vue
- apps/web/src/views/DashboardView.spec.ts
- apps/web/src/components/dashboard/RoleMetrics.vue
- apps/web/src/components/dashboard/TodoCard.vue
- apps/web/src/components/dashboard/TaskListCard.vue
- apps/web/src/components/dashboard/RealtimeScoreCard.vue
- apps/web/src/components/dashboard/TeamProgressCard.vue
- apps/web/src/components/dashboard/QuickActionsCard.vue

可能需要输出 dashboard-api.spec.ts? 不修改，不输出。

开始写元信息。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/DashboardView.vue","apps/web/src/views/DashboardView.spec.ts","apps/web/src/components/dashboard/RoleMetrics.vue","apps/web/src/components/dashboard/TodoCard.vue","apps/web/src/components/dashboard/TaskListCard.vue","apps/web/src/components/dashboard/RealtimeScoreCard.vue","apps/web/src/components/dashboard/TeamProgressCard.vue","apps/web/src/components/dashboard/QuickActionsCard.vue"],"needs":[],"concerns":["关于实时积分与团队进度的角色显示，spec 与现有测试冲突：现有测试标题为『工程师/经理/BOSS 渲染实时四层卡，销售不渲染』，但 EP-01 权限矩阵规定经理/BOSS 显示团队进度，不显示实时积分。本实现以 EP-01 为准，并保留测试标题但调整断言（工程师/组长显示实时积分，经理/BOSS 显示团队进度，销售不显示）。","QuickActionsCard 中结算权限代码未在规格明确，暂用 `settlement.view`，若与实际权限 code 不符可能隐藏结算入口，后续可在结算任务中确认。"],"self_review":"已按 EP-01 非销售部分迁移到 Element Plus：DashboardView 不再 import 任何 Base 组件；新增团队进度与快捷操作；保留销售现有行为；加载/空/错误三态齐全，验收队列错误可重试；所有颜色使用 CSS 变量；未使用 v-html/any/@ts-ignore；未修改禁止范围文件。"}
```
<<<FILE path="apps/web/src/views/DashboardView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import QuickActionsCard from '../components/dashboard/QuickActionsCard.vue';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getMyPoints, type MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';
import { usePermission } from '../composables/usePermission';

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});

const canViewPoints = computed(() => hasPermission('points.view'));
const isManagerLevel = computed(
  () => role.value === 'manager' || role.value === 'boss',
);
const isIndividual = computed(
  () => role.value === 'engineer' || role.value === 'group_leader',
);
const showRealtime = computed(() => isIndividual.value);
const showTeamProgress = computed(() => isManagerLevel.value);
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
const hasSettlement = computed(
  () => role.value !== 'sales_ops' && hasPermission('settlement.view'),
);

const currentMonth = computed(() => {
  const now = new Date();
  return `${now.getFullYear()} 年 ${now.getMonth() + 1} 月`;
});

const greeting = computed(
  () => `早上好，${sessionStore.user?.displayName ?? '同事'}`,
);

const roleDescription = computed(() => {
  if (isManagerLevel.value) return '处理待验收事项，并查看团队本月进度。';
  if (role.value === 'sales_ops') return '跟进支持单与内容需求。';
  return '查看本月任务与积分进度。';
});

function errorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    return cause.message;
  }
  return '加载工作台失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    const [dashboard, myPoints] = await Promise.all([
      getDashboard(),
      canViewPoints.value
        ? getMyPoints().catch((cause: unknown) => {
            if (cause instanceof ApiError && cause.status === 403) {
              return null;
            }
            throw cause;
          })
        : Promise.resolve(null),
    ]);
    data.value = dashboard;
    points.value = myPoints;
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = errorMessage(cause);
    }
  } finally {
    loading.value = false;
  }
}

function goNewTask(): void {
  void router.push('/tasks/new');
}

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <header class="dashboard-header">
      <div class="header-left">
        <div class="header-title-row">
          <h1>{{ greeting }}</h1>
          <span class="month-badge">{{ currentMonth }}</span>
        </div>
        <p class="header-description">{{ roleDescription }}</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="goNewTask">
        新建任务
      </el-button>
    </header>

    <div v-if="loading" class="page-skeleton" aria-busy="true">
      <el-skeleton :rows="10" animated />
    </div>

    <el-empty v-else-if="forbidden" description="没有查看工作台的权限" />

    <el-alert
      v-else-if="error"
      type="error"
      :closable="false"
      class="page-error"
      show-icon
    >
      <template #title>
        <span>{{ error }}</span>
        <el-button
          size="small"
          text
          type="primary"
          class="retry-button"
          @click="load"
        >
          重试
        </el-button>
      </template>
    </el-alert>

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" :loading="false" />

      <div
        class="dashboard-grid"
        :class="{ 'dashboard-grid--single': role === 'sales_ops' }"
      >
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="false"
          />
          <TaskListCard :tasks="data.tasks" :role="role" :loading="false" />
        </div>

        <div class="dashboard-right">
          <template v-if="showRealtime">
            <RealtimeScoreCard
              :realtime="points?.realtime ?? null"
              :loading="false"
            />
          </template>

          <template v-if="showTeamProgress">
            <TeamProgressCard :points="points" :loading="false" />
          </template>

          <template v-if="role !== 'sales_ops'">
            <QuickActionsCard
              :role="role"
              :has-acceptance-review="canReviewAcceptance"
              :has-settlement="hasSettlement"
            />
          </template>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 0 8px;
}

.dashboard-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.header-left {
  min-width: 0;
}

.header-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--fg);
}

.month-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-size: 12px;
  font-weight: 600;
}

.header-description {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 13px;
}

.page-skeleton {
  padding: 4px 0;
}

.page-error {
  align-items: flex-start;
}

.retry-button {
  margin-left: 8px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-grid--single {
  grid-template-columns: 1fr;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 1100px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/DashboardView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';
import ElementPlus from 'element-plus';

vi.mock('../api/dashboard', () => ({
  getDashboard: vi.fn(),
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
}));
vi.mock('../components/acceptance/acceptanceApi', () => ({
  getQueue: vi.fn(),
}));
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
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
  mockedDashboard.mockResolvedValue(DASHBOARD_DATA);
  mockedPoints.mockResolvedValue(POINTS_DATA);
  mockedQueue.mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0 });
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
  });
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
<<<END>>>
<<<FILE path="apps/web/src/components/dashboard/RoleMetrics.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { Component } from 'vue';
import {
  Inbox,
  Calendar,
  CircleCheck,
  Star,
  Trophy,
  Service,
  QuestionFilled,
  Document,
  FolderOpened,
  Odometer,
} from '@element-plus/icons-vue';
import type { DashboardMetric } from '../../api/dashboard';

const METRIC_ICONS: Record<string, Component> = {
  pendingAcceptance: Inbox,
  monthTasks: Calendar,
  completed: CircleCheck,
  points: Star,
  teamPoints: Trophy,
  companyPoints: Trophy,
  supportTickets: Service,
  pendingConfirm: QuestionFilled,
  contentDemands: Document,
  pendingProcess: FolderOpened,
};

const JUMP_MAP: Record<string, string> = {
  pendingAcceptance: '/acceptance',
  monthTasks: '/my-work',
  completed: '/my-work',
  points: '/points',
  teamPoints: '/points',
  companyPoints: '/points',
  supportTickets: '/support',
  pendingConfirm: '/support',
  contentDemands: '/content',
  pendingProcess: '/content',
};

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const router = useRouter();

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});

function iconFor(metric: DashboardMetric): Component {
  return METRIC_ICONS[metric.key] ?? Odometer;
}

function navigate(metric: DashboardMetric): void {
  const path = JUMP_MAP[metric.key];
  if (path) {
    void router.push(path);
  }
}

function displayValue(metric: DashboardMetric): string {
  if (typeof metric.value === 'string' && metric.value.trim() === '') {
    return '—';
  }
  return String(metric.value);
}
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <el-card
      v-for="metric in visibleMetrics"
      :key="metric.key"
      class="metric-card"
      shadow="never"
      :body-class="[
        'metric-card-body',
        { 'metric-card-body--clickable': JUMP_MAP[metric.key] },
      ]"
    >
      <button
        type="button"
        class="metric-button"
        :class="{ 'metric-button--clickable': JUMP_MAP[metric.key] }"
        :disabled="!JUMP_MAP[metric.key]"
        @click="navigate(metric)"
      >
        <el-icon class="metric-icon">
          <component :is="iconFor(metric)" />
        </el-icon>
        <div class="metric-content">
          <div v-if="loading" class="metric-value-skeleton">
            <el-skeleton :rows="1" animated />
          </div>
          <div v-else class="metric-value">
            {{ displayValue(metric) }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
          </div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
      </button>
    </el-card>
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.metric-card-body {
  padding: 0;
}

.metric-card-body--clickable:hover {
  border-color: var(--accent-border);
}

.metric-button {
  position: relative;
  display: flex;
  text-align: left;
  width: 100%;
  min-width: 0;
  padding: 12px 36px 12px 14px;
  border: 0;
  border-radius: var(--r-lg);
  background: transparent;
  color: var(--fg);
  cursor: default;
}

.metric-button--clickable {
  cursor: pointer;
}

.metric-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.metric-icon {
  position: absolute;
  top: 12px;
  right: 12px;
  color: var(--muted);
  font-size: 16px;
}

.metric-content {
  min-width: 0;
}

.metric-value-skeleton {
  height: 32px;
  margin-top: 4px;
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.metric-unit {
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
  margin-left: 3px;
}

.metric-label {
  margin-top: 4px;
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/dashboard/TodoCard.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';
import type { TaskSummary } from '../../api/dashboard';

const ACTIVE_TASK_STATUSES = new Set(['todo', 'active', 'blocked', 'rejected']);

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    role: string;
    acceptanceReview: boolean;
    loading?: boolean;
  }>(),
  { acceptanceReview: false, loading: false },
);

const router = useRouter();

const queueLoading = ref(false);
const queueError = ref(false);
const queueItems = ref<AcceptanceQueueItem[]>([]);
const queueTotal = ref(0);

const todoTasks = computed(() => {
  if (props.role === 'sales_ops') {
    return props.tasks;
  }
  return props.tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status));
});

const morePath = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const emptyDescription = computed(() => {
  if (props.acceptanceReview) return '暂无待验收任务';
  if (props.role === 'sales_ops') return '暂无待处理的销售事项';
  return '暂无待处理任务';
});

const emptyActionText = computed(() => {
  if (props.acceptanceReview) return '去验收中心';
  if (props.role === 'sales_ops') return '去支持中心';
  return '去我的计划与任务';
});

function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16).replace('T', ' ');
  }
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: '草稿',
    todo: '待开始',
    active: '进行中',
    blocked: '阻塞',
    pending: '待验收',
    accepted: '已验收',
    rejected: '已驳回',
    cancelled: '已取消',
  };
  return labels[status] ?? status;
}

function dotClass(status: string): string {
  const map: Record<string, string> = {
    draft: 'dot--draft',
    todo: 'dot--idle',
    active: 'dot--active',
    blocked: 'dot--blocked',
    pending: 'dot--pending',
    accepted: 'dot--accepted',
    cancelled: 'dot--cancelled',
    rejected: 'dot--danger',
  };
  return map[status] ?? 'dot--idle';
}

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total)
      ? result.total
      : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

function goMore(): void {
  void router.push(morePath.value);
}

function goAcceptance(taskId: string): void {
  void router.push(`/acceptance?taskId=${encodeURIComponent(taskId)}`);
}

function goTask(taskId: number): void {
  void router.push(`/tasks/${taskId}`);
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <el-card class="todo-card" shadow="never" data-testid="todo-card">
    <template #header>
      <div class="todo-header">
        <div class="todo-header-left">
          <span class="todo-title">我待处理</span>
          <el-tag
            v-if="acceptanceReview"
            size="small"
            type="info"
            class="todo-tag"
          >
            {{ queueTotal }}
          </el-tag>
        </div>
        <el-button link type="primary" class="todo-more" @click="goMore">
          查看全部
        </el-button>
      </div>
    </template>

    <div v-if="acceptanceReview">
      <el-skeleton v-if="loading || queueLoading" :rows="3" animated />
      <el-alert
        v-else-if="queueError"
        type="error"
        :closable="false"
        show-icon
        class="todo-error"
      >
        <template #title>
          <span>待验收列表加载失败</span>
          <el-button
            size="small"
            text
            type="primary"
            class="todo-retry"
            @click="loadQueue"
          >
            重试
          </el-button>
        </template>
      </el-alert>
      <el-empty
        v-else-if="queueItems.length === 0"
        :description="emptyDescription"
      >
        <el-button link type="primary" @click="goMore">
          {{ emptyActionText }}
        </el-button>
      </el-empty>
      <ul v-else class="todo-list">
        <li
          v-for="item in queueItems"
          :key="item.taskId"
          class="todo-item"
        >
          <span class="dot dot--pending"></span>
          <div class="todo-item-main">
            <span class="todo-item-title">{{ item.taskNo }} · {{ item.title }}</span>
            <span class="todo-item-meta">
              {{ item.ownerName }} · 提交 {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <el-button
            link
            type="primary"
            class="todo-item-link"
            @click="goAcceptance(item.taskId)"
          >
            去验收
          </el-button>
        </li>
      </ul>
    </div>

    <template v-else>
      <el-skeleton v-if="loading" :rows="3" animated />
      <el-empty
        v-else-if="todoTasks.length === 0"
        :description="emptyDescription"
      >
        <el-button link type="primary" @click="goMore">
          {{ emptyActionText }}
        </el-button>
      </el-empty>
      <ul v-else class="todo-list">
        <li
          v-for="task in todoTasks"
          :key="task.id"
          class="todo-item todo-item--clickable"
          @click="goTask(task.id)"
        >
          <span class="dot" :class="dotClass(task.status)"></span>
          <div class="todo-item-main">
            <span class="todo-item-title">{{ task.title }}</span>
            <span class="todo-item-meta">
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </div>
          <span class="todo-status">{{ statusLabel(task.status) }}</span>
        </li>
      </ul>
    </template>
  </el-card>
</template>

<style scoped>
.todo-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 15px;
  font-weight: 600;
}

.todo-tag {
  margin-left: 4px;
}

.todo-more {
  font-size: 12px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item--clickable {
  cursor: pointer;
}

.todo-item--clickable:hover {
  border-color: var(--accent-border);
}

.todo-item-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.todo-item-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-link {
  flex-shrink: 0;
  font-size: 12px;
}

.todo-status {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--muted);
}

.todo-error {
  align-items: flex-start;
  margin-bottom: 8px;
}

.todo-retry {
  margin-left: 8px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--muted);
}

.dot--draft { background: var(--muted); }
.dot--idle { background: var(--muted); }
.dot--active { background: var(--meta); }
.dot--blocked { background: var(--danger); }
.dot--pending { background: var(--warn); }
.dot--accepted { background: var(--success); }
.dot--cancelled { background: var(--faint); }
.dot--danger { background: var(--danger); }
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/dashboard/TaskListCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { TaskSummary } from '../../api/dashboard';

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const router = useRouter();

const emptyDescription = computed(() =>
  props.role === 'sales_ops' ? '暂无支持单或内容需求' : '暂无本月任务',
);

const emptyActionPath = '/my-work';
const emptyActionText = computed(() =>
  props.role === 'sales_ops' ? '去支持中心' : '去我的计划与任务',
);

const PRIORITY_LABEL: Record<string, string> = {
  P0: 'P0',
  P1: 'P1',
  P2: 'P2',
  P3: 'P3',
};

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

function statusTagType(status: string): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'accepted') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  return 'info';
}

function goTask(row: TaskSummary): void {
  void router.push(`/tasks/${row.id}`);
}

function goEmpty(): void {
  void router.push(emptyActionPath);
}
</script>

<template>
  <el-card class="task-list-card" shadow="never" data-testid="task-list-card">
    <template #header>本月任务</template>

    <el-skeleton v-if="loading" :rows="3" animated />
    <el-empty v-else-if="tasks.length === 0" :description="emptyDescription">
      <el-button link type="primary" @click="goEmpty">
        {{ emptyActionText }}
      </el-button>
    </el-empty>
    <el-table
      v-else
      :data="tasks"
      size="small"
      class="task-table"
      @row-click="goTask"
    >
      <el-table-column label="任务" min-width="220">
        <template #default="{ row }">
          <span class="task-no">{{ row.taskNo }}</span>
          <span class="task-title">{{ row.title }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="ownerName" label="负责人" width="110" />
      <el-table-column label="优先级" width="90">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">
            {{ PRIORITY_LABEL[row.priority] ?? row.priority }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="dueDate" label="截止" width="110" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="statusTagType(row.status)">
            {{ STATUS_LABEL[row.status] ?? row.status }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<style scoped>
.task-list-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.task-table {
  width: 100%;
}

.task-no {
  margin-right: 8px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.task-title {
  color: var(--fg);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/dashboard/RealtimeScoreCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { RealtimeScore } from '../../api/points';

const props = withDefaults(
  defineProps<{
    realtime?: RealtimeScore | null;
    loading?: boolean;
  }>(),
  { realtime: null, loading: false },
);

const layers = computed(() => {
  const value = props.realtime;
  return [
    { key: 'settled', label: '已结算', value: value?.settled ?? 0 },
    { key: 'confirmed', label: '已确认', value: value?.confirmed ?? 0 },
    { key: 'pending', label: '待确认', value: value?.pending ?? 0 },
    { key: 'estimatedMax', label: '最多可再得', value: value?.estimatedMax ?? 0 },
  ];
});

const estimatedTotal = computed(
  () =>
    props.realtime?.estimatedTotal ??
    layers.value.reduce((total, layer) => total + layer.value, 0),
);
</script>

<template>
  <el-card class="realtime-score-card" shadow="never" data-testid="realtime-score">
    <template #header>实时积分</template>

    <el-skeleton v-if="loading" :rows="4" animated />
    <template v-else>
      <ul class="realtime-layers">
        <li v-for="layer in layers" :key="layer.key" class="realtime-layer">
          <span class="realtime-label">{{ layer.label }}</span>
          <span class="realtime-value">{{ layer.value }}</span>
        </li>
      </ul>
      <div class="realtime-total">
        <span>预计上限</span>
        <strong>{{ estimatedTotal }}</strong>
      </div>
      <p class="realtime-note">过程参考，以结算为准</p>
    </template>
  </el-card>
</template>

<style scoped>
.realtime-score-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.realtime-layers {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.realtime-layer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 9px;
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.realtime-label {
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-value {
  font-family: var(--font-display);
  font-size: 16px;
  font-variant-numeric: tabular-nums;
}

.realtime-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px solid var(--border);
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-total strong {
  color: var(--accent);
  font-family: var(--font-display);
  font-size: 18px;
}

.realtime-note {
  margin-top: 7px;
  font-size: 10.5px;
  color: var(--faint);
  text-align: right;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/dashboard/TeamProgressCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { MyPoints } from '../../api/points';

const props = withDefaults(
  defineProps<{
    points?: MyPoints | null;
    loading?: boolean;
  }>(),
  { points: null, loading: false },
);

const hasData = computed(() => {
  const caps = props.points?.planCaps;
  if (!caps) return false;
  return (
    (caps.a ?? 0) > 0 ||
    (caps.b ?? 0) > 0 ||
    (caps.c ?? 0) > 0 ||
    (caps.d ?? 0) > 0
  );
});

const rateA = computed(() => {
  const cap = props.points?.planCaps?.a ?? 0;
  const actual = props.points?.a ?? 0;
  return cap > 0 ? Math.min(Math.round((actual / cap) * 100), 100) : 0;
});

const barItems = computed(() => {
  const points = props.points;
  const bCap = points?.planCaps?.b ?? 0;
  const cCap = points?.planCaps?.c ?? 0;
  const dCap = points?.planCaps?.d ?? 0;
  return [
    {
      key: 'B',
      actual: points?.b ?? 0,
      cap: bCap,
      rate: bCap > 0 ? Math.min(Math.round(((points?.b ?? 0) / bCap) * 100), 100) : 0,
    },
    {
      key: 'C',
      actual: points?.c ?? 0,
      cap: cCap,
      rate: cCap > 0 ? Math.min(Math.round(((points?.c ?? 0) / cCap) * 100), 100) : 0,
    },
    {
      key: 'D',
      actual: points?.d ?? 0,
      cap: dCap,
      rate: dCap > 0 ? Math.min(Math.round(((points?.d ?? 0) / dCap) * 100), 100) : 0,
    },
  ];
});
</script>

<template>
  <el-card class="team-progress-card" shadow="never" data-testid="team-progress">
    <template #header>团队进度</template>

    <el-skeleton v-if="loading" :rows="4" animated />
    <el-empty v-else-if="!hasData" description="暂无积分数据" />
    <div v-else class="team-progress-body">
      <el-progress
        type="circle"
        :percentage="rateA"
        :width="84"
        :stroke-width="6"
      />
      <div class="bars">
        <div v-for="item in barItems" :key="item.key" class="bar-row">
          <span class="bar-key">{{ item.key }}</span>
          <el-progress
            :percentage="item.rate"
            :stroke-width="6"
            :show-text="false"
            class="bar-progress"
          />
          <span class="bar-value">{{ item.actual }}/{{ item.cap }}</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.team-progress-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.team-progress-body {
  display: flex;
  align-items: center;
  gap: 16px;
}

.bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.bar-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar-key {
  width: 16px;
  flex: none;
  font-size: 13px;
  color: var(--fg-2);
}

.bar-progress {
  flex: 1;
  min-width: 0;
}

.bar-value {
  width: 48px;
  flex: none;
  text-align: right;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/dashboard/QuickActionsCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { Component } from 'vue';
import {
  Plus,
  Opportunity,
  Checked,
  Money,
  Service,
  Document,
} from '@element-plus/icons-vue';

interface QuickAction {
  label: string;
  path: string;
  icon: Component;
  show: boolean;
}

const props = defineProps<{
  role: string;
  hasAcceptanceReview: boolean;
  hasSettlement: boolean;
}>();

const router = useRouter();

const actions = computed<QuickAction[]>(() => [
  { label: '新建任务', path: '/tasks/new', icon: Plus, show: true },
  { label: '工作建议', path: '/suggestions', icon: Opportunity, show: true },
  {
    label: '验收中心',
    path: '/acceptance',
    icon: Checked,
    show: props.hasAcceptanceReview,
  },
  {
    label: '结算中心',
    path: '/settlement',
    icon: Money,
    show: props.hasSettlement,
  },
  {
    label: '提交支持单',
    path: '/support/new',
    icon: Service,
    show: props.role === 'sales_ops',
  },
  {
    label: '新建内容需求',
    path: '/content/new',
    icon: Document,
    show: props.role === 'sales_ops',
  },
]);

const visibleActions = computed(() => actions.value.filter((item) => item.show));

function navigate(path: string): void {
  void router.push(path);
}
</script>

<template>
  <el-card class="quick-actions" shadow="never">
    <template #header>快捷操作</template>
    <div class="quick-grid">
      <el-button
        v-for="action in visibleActions"
        :key="action.label"
        :icon="action.icon"
        @click="navigate(action.path)"
      >
        {{ action.label }}
      </el-button>
    </div>
  </el-card>
</template>

<style scoped>
.quick-actions {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
</style>
<<<END>>>