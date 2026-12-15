# EP-10 第 0 轮 frontend 原始回复（2026-12-16 00:18:36 北京时间）

<details><summary>思考过程</summary>

我们需要输出任务 EP-10 的文件。根据规格，要改 4 个源文件和 4 个 spec 文件，但文件范围可写还包括 components/team/**，包括已有的 spec。我们只能写允许范围内的路径：TeamPlanView.vue, TeamPlanView.spec.ts, components/team/**。注意 components/team 下已有 LockPlanButton.spec.ts、LockPlanButton.vue、PlanTaskList.spec.ts、PlanTaskList.vue、TeamLoadList.spec.ts、TeamLoadList.vue。我们要按规格迁移到 Element Plus。需要确保测试通过。需要输出完整文件内容。

需要仔细考虑现有测试和规格的不一致。规格要求 spec 中已有用例名保留。注意现有 TeamPlanView.spec.ts 中有两个 describe 和四个 it，其中第二个 it 名字是 '加载中显示 BaseLoading，错误显示 BaseError'，规格更新的用例名仍保留这个名字，虽然现在用的是 ElSkeleton/ElResult。所以保留原字符串。

需要注意 Vue 测试环境：global.plugins 加 ElementPlus。对于 TeamPlanView.spec，还要 mock confirmAction 和 ElementPlus？规格说 mount 时 global.plugins 加 ElementPlus；vi.mock('@/utils/confirm') 或相对路径。因为 spec 文件与 utils/confirm 相对位置：src/views/TeamPlanView.spec.ts 到 src/utils/confirm.ts 相对是 '../utils/confirm'，也可以用 '@/utils/confirm'，但需要 alias 支持。在 vitest 中 @ 别名可能已配置，但为了稳妥，任务要求 mock '@/utils/confirm'。现有 vite config 可能支持 @。我们可以用 vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn().mockResolvedValue(true) }))。需要导入 confirmAction? 为了断言调用? 规格没有要求断言 confirmAction 调用，只 mock 返回 true。但为了类型，不需要导入。但 TeamPlanView.vue 会 import confirmAction from '../utils/confirm'，在测试环境被 mock。

注意：TeamPlanView.vue 中使用 ElMessage.success。在测试中 ElMessage 可能被调用，需要确保不会导致问题。Element Plus 的 ElMessage 会操作 DOM。可能没问题但最好 stub? 规格没有要求 mock ElMessage。可以保留，测试中调用成功锁定时会弹出。如果 ElMessage 导致问题，可能需要在测试中 mock element-plus 的 ElMessage？但规格明确说 import { ElMessage } from 'element-plus'，并且测试只检查 lockPlan 调用，没有说需要 stub。在 jsdom 中 ElMessage 可能可用。ElementPlus 全量注册包含 ElMessage 组件，但 ElMessage 函数式调用可能独立于插件。从 'element-plus' 导入 ElMessage 在测试中会正常运行，使用 document.body 创建消息。应该没问题。但是确认一下：ElMessage 的类型，且有 transition 可能不会立即完成。不过测试不需要等待消失。可能 warning： [Vue warn]: ElementPlusError? 不确定。但通常可以。

现在需要按规格重写四个组件和四个 spec。注意输出 JSON 元信息。

需要注意：styles 不能硬编码色值。规格要求样式使用 CSS 变量。Element Plus 表格的样式我们可能只需加一些外层 class 或者不加。比如 `.el-table` 由 ElementPlus 样式负责。但我们需要文本红 class `text-danger`。可以在组件内 style 定义 `.text-danger { color: var(--state-danger); font-weight: 600; }`。

TeamPlanView 中背景、卡片等都由 ElementPlus 组件自己颜色基于 CSS vars，应该没问题。但规格还要求卡片无阴影 shadow="never"。好的。

我们来看当前 Element Plus 全量注册：main.ts 中 import 'element-plus/dist/index.css'，plugin 里有 useElementPlus，中文 locale 已配置。测试中需要 import ElementPlus from 'element-plus' 以及它的 CSS? 在 jsdom 中需要样式吗？不需要，但 import ElementPlus 要能正常工作。注意 ElementPlus 包可能较大，测试中没问题。但需要确保 global.plugins: [ElementPlus] 能够提供组件和指令。由于 main.ts 全量注册，我们可以在测试中同样 import ElementPlus from 'element-plus'。但是 spec 里如果写 `import ElementPlus from 'element-plus';` 会拉入样式吗？没关系。

注意测试里不要 stub Teleport。规格要求不要 stub Teleport（会导致 Element Plus 递归更新或下拉不渲染）。所以在测试里不要用 stubs: { teleport: true }。但是我们可能使用 Element Plus 组件（ElMessageBox 在 confirmAction mock 掉，不用；ElMessage 也是函数式，不需要 Teleport? ElMessage 使用 Teleport 内部，但已经被 mock? 不，ElMessage 没有被 mock。但是从 element-plus 导入的 ElMessage 应该可用。如果在测试中不 stub Teleport，应该是没问题的。

需要确认 TeamPlanView.spec.ts 现有结构。要求保留全部用例名。我们按规格重写。注意在测试里 `mockedLoads.mockReturnValue(new Promise(() => undefined));` 后立即 mount，此时 loading 应该显示 skeleton。我们再去断言 `.el-skeleton` 存在。但是 ElSkeleton 组件渲染时 class 是 `el-skeleton`，可能存在。但 Vue Test Utils 的 `find` 是查找组件还是 DOM? wrapper.find('.el-skeleton') 查找 CSS selector 应该能找到 DOM。应该没问题。

错误态 `mockedLoads.mockRejectedValue(new Error('boom'))`，mount 后 await flushPromises，断言 `.el-result` 存在，文本含 '加载失败'。因为 `getTeamLoad` 被 rejected，整个 Promise.all 会失败，messageOf 返回 '加载失败，请稍后重试'。ElResult 的 title 是 '加载失败'，sub-title 是 error。所以 text 会包含 '加载失败'。

现在看看组件迁移细节。

### TeamPlanView.vue 迁移

我们需要删除 BaseCard/BaseEmpty/BaseError/BaseLoading/BaseTag imports。添加 ElementPlus, ElMessage, confirmAction。模板改成 el-date-picker, el-tag, el-skeleton, el-result, el-empty, el-card, el-alert 或 ul。规格 2.1 中提到阻塞列表用 `<el-card>` + header，内容用 `<el-alert type="error" :closable="false" show-icon>` 或普通 `<ul>` 保留红色文字。现有代码是 `<ul>`，我们可以保留 ul，但用 el-card。这样较简单。注意 el-card 标题用 `<template #header>`。状态标签 `el-tag`。

新增 computed `statusTagType`。需要 import type? 直接 computed 返回 'success' | 'warning' | 'info'。

新增加 handleMonthChange 函数。

锁定成功提示 ElMessage.success('计划已锁定')。锁定失败 ElMessage.error(messageOf(cause))，然后不用 error ？规格说锁定失败时 ElMessage.error，不刷新数据。现有 catch 会把 error 设置到页面错误态，展示整个页面错误。规格 4.5 说锁定失败 → ElMessage.error(messageOf(cause))，不刷新数据。可以保留 error.value 吗？规格没说。但现有 catch 设置 error.value = messageOf(cause)，会触发页面错误态，替换整个页面内容。那和“不刷新数据”有点冲突? 但“不刷新数据”可能指不 load。保留设置 error 可能把页面变成错误结果页，但仍然不是刷新数据，可能不太符合：失败仅在按钮处提示，不要替换整个页面为错误态。规格 4.5 明确失败：`ElMessage.error(messageOf(cause))`，不刷新数据。没有说设置 error.value。因此我们应该去掉 catch 设置 error.value，仅 ElMessage.error。所以 handleLock 中 catch 只调用 ElMessage.error。这样页面保持不变。这点需要注意。现有的 TeamPlanView 在 handleLock catch 中设置 error，但规格明确改为 ElMessage.error。我们应该遵循规格。同时测试用例没有覆盖锁定失败，所以安全。

另外，`locking` 在 finally 中 reset。

需要保留 `blockingItems` 显示逻辑：`v-if="blockingItems.length > 0 && (lockTarget || !canLock)"`。规格 6.12 也如此。保留。

模板样式：可以精简样式，但需要注意类的命名。现有样式有 `.team-plan` 等，可以保留部分，删掉不再需要的基组件样式。现在只用 el-* 组件，我们可能不需要太多自定义样式。但保留头部布局等。

注意：现有 CSS 中选择了 `var(--surface-2)` 等，都是变量，没问题。

在 TeamPlanView 中可能用到 `--bg` 等? 页面外层不需要。Element Plus card 默认背景是 `--el-bg-color`，应该映射了 surface? 不确定，但主题映射已在 main.ts 设置? 方案说 EP-00 已把 Element Plus 主色变量映射到 --accent，可能也映射了背景和 border。没关系。

需要确保页面中的英文枚举码不出现。现有 computed statusLabel 返回中文；statusTagType 不显示。表格子组件显示中文。所以 ok。

在模板中月份用 `{{ month }}` 还是现在头部左侧 subtitle 显示 `{{ month }} · 成员负荷与计划任务`，右侧有 date-picker。改月份选择器替换静态月份文本，规格说月份选择器在页面头部右侧，状态标签旁边。现有头部右侧是静态月份 + 状态标签。我们改成 el-date-picker + el-tag。同时左侧 subtitle 保留 `{{ month }} · 成员负荷与计划任务` 还是会随月份改变。这没问题。

### LockPlanButton.vue

删除 BaseButton。改用 el-button。保留 props/emit。模板中使用 `el-button` 并绑定 click。注意 native type 默认 button。el-button 的 `:disabled="disabled"`。`loading` 显示 loading。 `@click="emit('lock')"`。阻塞原因 ul 保留。样式去掉不再需要的? 可以保留 `.lock-plan` 和 `.lock-reasons`。注意 el-button 是 Element Plus 组件。

### PlanTaskList.vue

删除 Base imports。使用 el-skeleton, el-alert, el-empty, el-table, el-table-column, el-tag。状态映射函数。需要处理作用域插槽 row。在 el-table-column 中用 `<template #default="{ row }">`。需要类型推断？可以 row as TeamPlanTask? 模板中直接 row.status，TypeScript 可能推断为 any? 在 Vue 模板中，el-table-column 的 default 插槽 row 类型是 any。但 TS 严格模式下模板不会报错？Vue 模板类型推断中，作用域插槽 row 可能被推断为 any，这不算我们代码中的 any? 但规则说不使用 any 也不要 @ts-ignore。模板中 row 是 Element Plus 提供的，类型是 any? 这在 Vue 模板里不算我们的显式 any，应该可以。但为了类型安全，我们可以用一个函数，接受参数 row: TeamPlanTask，在模板中调用 `statusLabel(item.status)`? 规格 2.3 说新增 `function statusLabel(status: string): string` 和 `function statusTagType(status: string): ...`，列的模板使用 `<template #default="{ row }"><el-tag ...>{{ statusLabel(row.status) }}</el-tag></template>`。这没问题。row 的类型被推断为 any，但由 ElementPlus 的插槽作用域提供，不可避免。由于规则是"不用 any"，这是指我们显式写 any 类型，模板中插槽 row 不属于显式 any。可以接受。

但为了严谨，可以写`<template #default="{ row }: { row: TeamPlanTask }">`? 据任务说“不要在模板标签名上写泛型”，这句话指的是不要在模板标签名上写泛型? 可能是提醒不要在 template 标签上写 TS 泛型。所以我们最好不用类型标注。直接使用 row。在 script 中我们定义函数传入 row.status。

### TeamLoadList.vue

类似。

### Spec 更新

需要更新每个 spec，保留用例名，修改选择器和 mount。最好写完整内容。

需要注意测试中 TeamPlanView 的 mock 相对路径或 @。规格说 `vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn().mockResolvedValue(true) }))`。我们可以用 `vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn().mockResolvedValue(true) }))`。由于 spec 文件在 src/views/ 下，模块路径 '@/utils/confirm' 可能被 Vite 或 Vitest 别名解析。Vite 配置中应该包含 @ 别名指向 src。如果 vitest 使用 vite 配置，没问题。为保险，也可以用相对路径 `vi.mock('../utils/confirm', ...)`。但规格建议 `@/utils/confirm`。我们遵循。

注意 import order：vi.mock 需要在 import TeamPlanView 之前执行，Vitest hoists。因此 `vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn().mockResolvedValue(true) }))` 放在文件顶部 import 之前。需要 import `ElementPlus from 'element-plus'`。

在测试中 `mountView` 返回 mount(TeamPlanView, { global: { plugins: [pinia, ElementPlus] } })。注意 `ElementPlus` 插件类型。

在现有 TeamPlanView.spec 中 import `RoleCode` from '@rdw/shared'; 保留。

测试断言 `.el-table__row` 数量：`leader.findAll('.el-table__row')` 会查找两个表格的 row。现有数据：成员负荷表有 2 行（组长过滤），任务表为空（mockedTasks 为空，但 PlanTaskList 空态显示 `el-empty`，不渲染 el-table）。所以 `.el-table__row` 数量应该是 2。经理 mount：loads 3 行，tasks 空，所以 `.el-table__row` 数量 3。符合。但是注意 TeamLoadList 表格渲染可能包括 header row? `.el-table__row` 是 body row，没问题。但 `el-table` 内部或许有 `el-table__body`，`.el-table__row` 只匹配 body 行。应该是正确的。

注意在 `PLANS` 初始数据中 `getPlanTasks` mock 返回 `[]`，所以任务表空态。那么 `.el-table__row` 只来自 TeamLoadList。当组长时 loads 过滤为 2 行。经理 3 行。符合。

在 lock target 测试中：`wrapper.find('button')` 改为 `wrapper.find('.el-button')`。注意页面中可能多个 `el-button`，比如 ElResult 重试按钮只在错误时存在，现在没有。锁定按钮是唯一 el-button。但 el-date-picker 内部可能包含按钮? no. 所以 `wrapper.find('.el-button')` 找到锁定按钮。`button.attributes('disabled')` 应该为 undefined 对于 enabled，因为 Element Plus 在 enabled 时不会渲染 disabled 属性。但可能 Element Plus 渲染 `aria-disabled`? 属性 disabled 不存在。所以断言 undefined 是好的。

点击 `.el-button` 触发 confirmAction mock 返回 true，然后调用 lockPlan。因为 confirmAction 被 mock 成 resolved true，所以流程继续。需要确保 `await button.trigger('click'); await flushPromises();`。在 handleLock 中，`await confirmAction(...)` 返回 true，然后 `await lockPlan`，然后成功 ElMessage.success，再 await load()。load 会调用 getTeamPlans 等，这些 mock 已经 resolve。测试应该没问题。之后断言 `mockLockPlan` 被调用一次且参数 13。

但需要注意，`load()` 在最后会被重新调用，会重新设置数据。mock 的 getTeamPlans 仍然是 PLANS_WITH_TARGET。没问题。

第二个 lock target 测试，`PLANS_ALL_BLOCKED` 中两个 confirmed 计划都有硬阻塞，lockTarget 为 null，disabled true。断言按钮 disabled 属性已定义。 Element Plus 的 el-button 当 disabled 时会添加 `is-disabled` class 和 `disabled` 属性。所以 `attributes('disabled')` 应为 `''` 或者其他值？Vue Test Utils 中 `attributes('disabled')` 返回字符串 '' 若 disabled 存在? 通常返回 `''`，所以 defined。没问题。

### PlanTaskList.spec

保留用例名。用 ElementPlus plugin。选择器 `.el-tag` 替换 `.tag`，class 断言 `el-tag--success` 和 `el-tag--warning`。注意 Element Plus 的 el-tag 类型 class：`el-tag el-tag--success el-tag--small`? 类型 class 为 `el-tag--success`。所以第一个 tag 类型 success，第二个 warning。由于状态映射：active -> success，pending -> warning。所以 tags[0].classes() 包含 el-tag--success，tags[1] 包含 el-tag--warning。需要确保 `tags[0]` 是 el-tag 组件根元素，其 classes 包括这些。

注意 `wrapper.findAll('.el-tag')` 可能找到多个? 每个 el-tag 根元素 class 是 `el-tag`。好的。

空态断言：`empty = mount(PlanTaskList, { props: { items: [] }, global: { plugins: [ElementPlus] } })`; 文本含 `暂无计划任务`。

### TeamLoadList.spec

保留用例名。选择器 `.el-table__row td` 替换 `tbody td`。断言 text 为 `131.6%` 的 cell 有 `text-danger` 类。注意 el-table 渲染的数据可能在 `div.cell` 中？Element Plus 的表格 cell 内可能包裹 `<div class="cell">131.6%</div>`。td 的文本可能包含该字符串。我们的 text-danger class 加在 template 内的 span 还是 td? 规格 2.4 说在 `<template #default="{ row }">` 中渲染 `{{ row.loadRate }}%`，`row.loadRate > 110` 时加 class `text-danger`。是在 el-table-column 的 template 里一个 span 上加 class？我们没有用 el-table-column 的 template，而是可以在 el-table-column 中直接写 `<template #default="{ row }"><span :class="{ 'text-danger': row.loadRate > 110 }">{{ row.loadRate }}%</span></template>`。这样 `.el-table__row td` 内有 span.text-danger。测试 `cells.find((cell) => cell.text() === '131.6%')` 找到的可能是 td 或 span? 我们查找的是 `.el-table__row td`，即 td 元素。td 的 text 内容包含 '131.6%'。要断言该 td class 包含 text-danger? 但我们把 class 加在 inner span，td 本身不会包含 text-danger。原测试中 class 是加在 td 上（在原有手写表格中，因为 td 直接使用 `:class`）。规格 7.4 说 `.el-table__row td` 中文本为 `131.6%` 的 cell class 含 `text-danger`。也许 Element Plus 的 cell 和 td 关系：td 的 class 可能包含我们加在模板根元素上的 class? 不是，我们在 template 里加 span，类只加在 span。规格的意思可能是将 class 加在 template 内的元素，但 `td` 没有。这会导致测试失败。需要让 class 加在 td 上？但我们无法直接在 el-table-column 上加 class 到 td？可以使用 `:class-name` 在 el-table-column 上？Element Plus el-table-column 有 `class-name` 属性，为每个 cell 添加 class。这个 class 会加到对应的 td 上？ Element Plus 的 el-table-column 的 `class-name` 会给该列所有 cell（td）添加 class。这样 td 会有 text-danger class。但是我们需要只给 >110 的行加，动态不行。可以用 `:class-name="({ row }) => row.loadRate > 110 ? 'text-danger' : ''"`？Element Plus 支持 `class-name` 为 string 或函数？根据文档，`class-name` 可以是 string，也可以是 function({ row, rowIndex })，返回 string。这样就能加到 td 上。这符合测试：`.el-table__row td` 中文本 131.6% 的 cell 会带有 text-danger class。所以更合适实现是给 el-table-column 添加 `:class-name` 函数。规格 2.4 原文说“负荷率（`loadRate`，用 `<template #default="{ row }">` 渲染 `{{ row.loadRate }}%`，`row.loadRate > 110` 时加 class `text-danger`）”——没有明确说加在 td 上，但测试要求 td cell class 含 text-danger。可能预期就是 column class-name。我们采用 :class-name 函数，并同时在 template 中渲染 span 加 text-danger？为避免冲突，最好只用 column class-name 加在 td 上，而不用 inner span。但测试的 `cell.text()` 可能包括 '131.6%'，满足。而且 text-danger 类在 td 上，测试通过。

但为了符合规格文字“用 template 渲染 {{ row.loadRate }}%”，仍然在 el-table-column 中写默认插槽。添加 `:class-name="loadRateClassName"` 在 el-table-column 上，其中函数 `loadRateClassName({ row }: { row: TeamLoad }) { return row.loadRate > 110 ? 'text-danger' : ''; }`。同时在插槽中直接 `{{ row.loadRate }}%` 不加额外 span。这样 td 类会加上 text-danger。无冲突。

注意类型：函数参数类型需要显式。这可能需要在 script 中定义。

而 PlanTaskList 的状态列，测试中没有要求 td 类，不影响。

### 关于 Element Plus 在 jsdom 中渲染 el-table 的 DOM 结构。`.el-table__row` 和 `td` 都在。

### BaseLoading 等组件的名字保留吗？TeamPlanView.spec 第二个 it 名字保留 '加载中显示 BaseLoading，错误显示 BaseError'，虽然组件已经不使用了，但用例名保留。这满足规格。

### 注意：TeamPlanView.spec 中 mock `@/utils/confirm` 会影响 import 解析，需要确保 `vi.mock` 在 import 之前。我们写：

```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({ getTeamLoad: vi.fn() }));
vi.mock('../api/plans', () => ({ ... }));
vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn().mockResolvedValue(true) }));

import TeamPlanView from './TeamPlanView.vue';
...
```

注意 vi.mock('@/utils/confirm') 在比较靠上，并且 `@` 别名可用。由于 `vitest` 配置可能继承 Vite alias，应该没问题。

现在需要确认 noUnusedLocals 等 TS 严格规则。模板中如 `TeamPlanTask` 类型导入后用于插槽? 在 TeamLoadList.vue 中 import type { TeamLoad } 仅用于 defineProps 包内部。在 script 中避免未使用变量。

在 TeamPlanView.vue 中提取的 `statusTagType` computed 返回值需要类型推断。可以写 `const statusTagType = computed<'success' | 'info' | 'warning'>(() => { ... })`，或者不标注。TS 能推断。但需要确保返回值是字符串字面量联合，可能推断为 string。可以显式 return 'success' 等，应该推断为联合。如果 TS 推断为 string 可能没问题，因为 el-tag 的 type prop 期望 EpPropMergeType<StringConstructor, 'primary'|...>。直接返回 string 可能类型不匹配? 我们可以给 computed 标注类型 `ComputedRef<ElTagType>`? 但需要 import type。更简单：定义函数 `function statusTagType(): 'success' | 'info' | 'warning'` 返回对应字符串，然后在模板用 `statusTagType()`? 规格要求新增 computed `statusTagType`。所以用 computed 并标注 `computed<'success' | 'info' | 'warning'>(() => { ... })`。但 TypeScript computed 泛型可能不是这样用？`computed<ReturnType>(() => ...)` 可以。可以这样：`const statusTagType = computed<'success' | 'info' | 'warning'>(() => { if (planStatus.value === 'confirmed') return 'success'; if (planStatus.value === 'locked') return 'info'; return 'warning'; });`。这样好。

### 检查 CSS 变量：现有 tokens 有 `--border`, `--surface`, `--r-lg`, `--state-danger`, `--font-mono` 等。样式使用这些。不可硬编码色值。在 LockPlanButton 的 `.lock-reasons` 使用 `var(--state-danger)`，可以。PlanTaskList 和 TeamLoadList 的表格样式只需要外层 class 或者无需额外。但 Element Plus 的 el-table 已经有边框。我们可能不需要样式块，但规格说表格外层用 --border 边框、--r-lg 圆角、--surface 背景。Element Plus 本身有这些，但为了强制，可以加一个 wrapper class，比如 `.el-table` 外层包裹有 CSS 变量。但是 Element Plus el-table 自身 background 默认 `var(--el-table-bg-color)`. 我们可以保留少量样式或干脆不加，因为 Element Plus 表格已经有边框和圆角? el-table border 有边框，但圆角可能没有。规格要求用 var 实现圆角。我们可以加包裹 div 样式：`.plan-table-wrap { border: 1px solid var(--border); border-radius: var(--r-lg); overflow: hidden; }` 并给 el-table 加上 width 100%。但 el-table 本身可能 overflow hidden? 反正用 wrap。

现有 PlanTaskList 中已经有 `.plan-table-wrap` 包裹手写 table。我们可以保留类似 wrap 并让 el-table 填充。样式只定义边框和半径。类似 TeamLoadList。

确保没有硬编码色值如 `#fff`。样式里只用 var。

### 关于 ElDatePicker 宽度：无需额外样式。

### 关于 `handleMonthChange` 调用 `void load();`。load 返回 Promise，使用 void 避免 unhandled? 可以 `async function handleMonthChange() { await load(); }` 更好，但规格说 `function handleMonthChange(): void { void load(); }`。虽然 `void load()` 可能产生未处理 promise? 但可以用。为规范，使用 `async function handleMonthChange(): Promise<void> { await load(); }`。但规格精确写 `function handleMonthChange(): void { void load(); }`。我们应该遵循？ DoD 只要求切换月份触发 load。可以写 async。

但 vue-tsc 可能不允许 `void load()` 因为不处理 rejection? 不，允许。但更好是 `await load()`，需要 async。我们写 `async function handleMonthChange(): Promise<void> { await load(); }`，然后模板 `@change="handleMonthChange"`，没问题。测试不会管这个。但是 spec 可能期望 `handleMonthChange` 为 void? 不是，无断言。So safe.

但严格来说，规格 2.1 明确“新增函数 `function handleMonthChange(): void { void load(); }`”。DoD 没有规定签名必须完全一样。我们可以用 async。

### 关于 `ElMessage` import。`import { ElMessage } from 'element-plus';` 然后使用 `ElMessage.success`. 也许 ElMessage 是插件导出的，没问题。

### 关于 `confirmAction` import：从 `'../utils/confirm'` 导入。

### 在 TeamPlanView.vue 模板中，`el-result` 的 `sub-title` 属性绑定错误信息。注意 prop 名是 `sub-title`，可以用 `:sub-title="error"`。可能 el-result 需要 `title` 和 `subTitle`? Element Plus 的 el-result 属性是 `title`, `sub-title`? 查文档：`el-result` 的 props 有 `title`, `sub-title`, `icon`, `image-size` 等。所以 `sub-title` 正确。模板中写 `:sub-title="error"`。

### Element Plus 在测试中全量注册，但 el-result 等组件是全局可用。

### 注意测试 `wrapper.find('.el-button')` 在 TeamPlanView 中，也可能找到 el-result 的按钮吗？在错误态下才会渲染 el-result，但该测试当前是加载成功后，错误态不存在。所以只有锁定按钮。好的。

### 输出文件应完整。我们现在开始准备内容。

由于内容较多，需要仔细组织。先输出 JSON 元信息。

然后四个源文件和四个 spec 文件。

注意 components/team 目录下可能还有别的文件？签名清单只列出了这些。我们只改动这些。

另外，规格 2.5 测试中 TeamPlanView.spec 需要 mock `@/utils/confirm`；子组件 spec 不需要 mock confirm，因为子组件不含确认。没错。

现在开始起草文件。

#### TeamPlanView.vue

```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import TeamLoadList from '../components/team/TeamLoadList.vue';
import PlanTaskList from '../components/team/PlanTaskList.vue';
import LockPlanButton from '../components/team/LockPlanButton.vue';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { getTeamLoad, type TeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type PlanIssue,
  type TeamPlan,
  type TeamPlanTask,
} from '../api/plans';
import { ApiError } from '../api/client';
import { confirmAction } from '../utils/confirm';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const month = ref(new Date().toISOString().slice(0, 7));
...
```

其余 script 保持大部分。需要新增 `handleMonthChange`, `statusTagType computed`. 

`planStatus` computed 保持。`statusLabel` 保持。

新增 `statusTagType`:

```
const statusTagType = computed<'success' | 'info' | 'warning'>(() => {
  if (planStatus.value === 'confirmed') return 'success';
  if (planStatus.value === 'locked') return 'info';
  return 'warning';
});
```

`handleLock` 改为：

```
async function handleLock(): Promise<void> {
  if (!lockTarget.value || lockDisabled.value || locking.value) return;
  const ok = await confirmAction(
    `确定锁定 ${lockTargetName.value} 的计划吗？`,
    { title: '锁定计划', confirmText: '锁定' },
  );
  if (!ok) return;
  locking.value = true;
  try {
    await lockPlan(lockTarget.value.id);
    ElMessage.success('计划已锁定');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    locking.value = false;
  }
}
```

注意 `lockTargetName` 是 computed string。`lockTarget` 可能为 null，但在确认后，由于 lockTarget 可能变化？在 await confirmAction 阶段锁尚未改变；但为了安全，在确认后再次检查 lockTarget？规格没有要求。但我们可以保持原样，在确认前如果有 target，确认后 lockTarget 可能仍然存在。但在确认弹窗期间其他异步可能? 页面无后台操作。可接受。为了类型安全，可以在确认后重新获取 `const currentTarget = lockTarget.value;` 使用。或者确保非空：`if (!lockTarget.value) return; const targetId = lockTarget.value.id;` 在确认前保存。更安全。修改：

```
async function handleLock(): Promise<void> {
  if (!lockTarget.value || lockDisabled.value || locking.value) return;
  const targetId = lockTarget.value.id;
  const ok = await confirmAction(...);
  if (!ok) return;
  locking.value = true;
  try {
    await lockPlan(targetId);
    ...
```

这样好。

模板：

```
<template>
  <section class="team-plan">
    <header class="team-plan-head">
      <div>
        <h1>计划与任务（团队/本组）</h1>
        <p class="team-plan-subtitle">{{ month }} · 成员负荷与计划任务</p>
      </div>
      <div class="team-plan-status">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          format="YYYY-MM"
          :clearable="false"
          @change="handleMonthChange"
        />
        <el-tag :type="statusTagType">{{ statusLabel }}</el-tag>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />
    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>
    <el-empty
      v-else-if="plans.length === 0 && visibleLoads.length === 0"
      description="暂无团队计划数据"
    />

    <template v-else>
      <div v-if="canLock" class="team-plan-lock">
        <LockPlanButton
          :disabled="lockDisabled"
          :blocking-reasons="lockBlockingReasons"
          :loading="locking"
          :member-name="lockTargetName"
          @lock="handleLock"
        />
      </div>

      <el-card
        v-if="blockingItems.length > 0 && (lockTarget || !canLock)"
        class="team-plan-block-card"
        shadow="never"
      >
        <template #header>计划阻塞</template>
        <ul class="team-plan-block-items">
          <li v-for="(reason, index) in blockingItems" :key="index">{{ reason }}</li>
        </ul>
      </el-card>

      <el-card shadow="never">
        <template #header>成员负荷</template>
        <TeamLoadList :items="visibleLoads" />
      </el-card>

      <el-card shadow="never">
        <template #header>计划与任务</template>
        <PlanTaskList :items="tasks" />
      </el-card>
    </template>
  </section>
</template>
```

样式保留并调整。不需要 BaseCard 样式。可以保留 head 相关，并添加 `.team-plan-block-card` 也许需要 `margin`? 但已有 gap。现有 `team-plan-block-list` 类没用到。我们可以删掉。

样式：

```
<style scoped>
.team-plan {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.team-plan-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.team-plan-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.team-plan-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.team-plan-status {
  display: flex;
  align-items: center;
  gap: 7px;
}

.team-plan-lock {
  display: flex;
  justify-content: flex-end;
}

.team-plan-block-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding-left: 18px;
  font-size: 11px;
  color: var(--state-danger);
  list-style: disc;
}
</style>
```

注意 `team-plan-month` 样式已不再需要（没有 span 了），删掉。

`lockBlockingReasons` computed 保持存在。

#### LockPlanButton.vue

```
<script setup lang="ts">
withDefaults(
  defineProps<{
    disabled?: boolean;
    blockingReasons?: string[];
    loading?: boolean;
    memberName?: string;
  }>(),
  { disabled: false, blockingReasons: () => [], loading: false, memberName: '' },
);

const emit = defineEmits<{
  lock: [];
}>();
</script>

<template>
  <div class="lock-plan">
    <el-button
      type="primary"
      size="small"
      :disabled="disabled"
      :loading="loading"
      @click="emit('lock')"
    >
      {{ memberName ? `锁定计划（${memberName}）` : '锁定计划' }}
    </el-button>

    <ul v-if="disabled && blockingReasons.length > 0" class="lock-reasons">
      <li v-for="(reason, index) in blockingReasons" :key="index">{{ reason }}</li>
    </ul>
  </div>
</template>

<style scoped>
.lock-plan {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.lock-reasons {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 14px;
  font-size: 10.5px;
  color: var(--state-danger);
  list-style: disc;
}
</style>
```

#### PlanTaskList.vue

```
<script setup lang="ts">
import { ElMessage? no } from 'element-plus'? not needed; only components automatically registered.
import type { TeamPlanTask } from '../../api/plans';

withDefaults(
  defineProps<{
    items: TeamPlanTask[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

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

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  const types: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
    draft: 'info',
    todo: 'info',
    active: 'success',
    blocked: 'danger',
    pending: 'warning',
    accepted: 'success',
    rejected: 'danger',
    cancelled: 'info',
  };
  return types[status] ?? 'info';
}
</script>

<template>
  <div class="plan-task-list">
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-empty v-else-if="items.length === 0" description="暂无计划任务" />
    <div v-else class="plan-table-wrap">
      <el-table :data="items" size="small" border>
        <el-table-column prop="taskNo" label="任务编号" width="140">
          <template #default="{ row }">
            <span class="task-no">{{ row.taskNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="180" />
        <el-table-column prop="ownerName" label="负责人" width="120" />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="planDays" label="计划人天" width="100" />
        <el-table-column prop="dueDate" label="截止日期" width="120" />
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.plan-table-wrap {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
</style>
```

注意 el-table 需要显式设置每列宽度或 min-width，以免横向溢出。页面宽度 1440 应该没问题。El-table 的 border 自带。

关于 `statusTagType` 返回类型包括 'primary'，虽然映射中不用 primary，但规格允许。我们准确映射。

#### TeamLoadList.vue

```
<script setup lang="ts">
import type { TeamLoad } from '../../api/dashboard';

withDefaults(
  defineProps<{
    items: TeamLoad[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

function loadRateClassName({ row }: { row: TeamLoad }): string {
  return row.loadRate > 110 ? 'text-danger' : '';
}
</script>

<template>
  <div class="team-load-list">
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-empty v-else-if="items.length === 0" description="暂无成员负荷数据" />
    <div v-else class="team-table-wrap">
      <el-table :data="items" size="small" border>
        <el-table-column prop="userName" label="姓名" width="120" />
        <el-table-column prop="orgUnit" label="组别" width="120" />
        <el-table-column prop="capacity" label="可用容量" width="100" />
        <el-table-column prop="plannedDays" label="已分配人天" width="110" />
        <el-table-column
          prop="loadRate"
          label="负荷率"
          width="100"
          :class-name="loadRateClassName"
        >
          <template #default="{ row }">
            {{ row.loadRate }}%
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.team-table-wrap {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.text-danger {
  color: var(--state-danger);
  font-weight: 600;
}
</style>
```

注意 `loadRateClassName` 函数参数类型显式使用 TeamLoad。Element Plus 的 `class-name` prop 可能可以传函数。我们绑定 `:class-name="loadRateClassName"`。这样 td 类会加上 text-danger。测试应该通过。不过需要验证 el-table-column 的 class-name 函数签名是否接受 `{ row, rowIndex }`。通常 Element Plus 表格列 class-name 属性类型 `string | (({ row, column, rowIndex, columnIndex }) => string)`。我们使用 `{ row }: { row: TeamLoad }` 只解构 row，兼容。

### Spec 文件

#### TeamPlanView.spec.ts

需要 mock relative API 模块。先写 vi.mock。注意 `vi.mock('@/utils/confirm', ...)` 使用 `@`。如果 `@` 别名不可用，测试可能失败。但规格指定，而且项目应该有。保险起见，可以用相对路径 `vi.mock('../utils/confirm', ...)` 因为 spec 在 views 下，utils 在 src/utils，相对 `../utils/confirm`。也可以。规格说“`vi.mock('@/utils/confirm')` 或相对路径 mock”。我们可以选择相对路径，避免别名问题。但 TeamPlanView.vue 中 import 也是 `'../utils/confirm'`，模块解析是相对当前组件，spec 中 mock 也需要匹配相同模块路径解析。如果使用 `@/utils/confirm`，但组件导入 `'../utils/confirm'`，这两个可能是同一个模块？由于别名，`@/utils/confirm` 解析到 `/src/utils/confirm.ts`，而 `'../utils/confirm'` 从 `src/views/TeamPlanView.vue` 解析到 `src/utils/confirm.ts`，两者是同一个模块（绝对路径一致）。因此 vi.mock('@/utils/confirm') 可以命中同一模块？Vitest 的 mock 基于模块 URL，应该能匹配。所以用 `@/utils/confirm` 没问题。

为了与规格一致，我们使用 `vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn().mockResolvedValue(true) }));`

然后 import。

完整 spec：

```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({ getTeamLoad: vi.fn() }));
vi.mock('../api/plans', () => ({
  getTeamPlans: vi.fn(),
  getPlanTasks: vi.fn(),
  lockPlan: vi.fn(),
  validatePlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn().mockResolvedValue(true),
}));

import TeamPlanView from './TeamPlanView.vue';
import { getTeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type TeamPlan,
} from '../api/plans';
import { useSessionStore } from '../stores/session';

const mockedLoads = vi.mocked(getTeamLoad);
...
```

注意我们需要 import `confirmAction` 吗？不需要，除非要断言调用。规格没要求断言，所以不 import。

`mountView` 中 global.plugins: [pinia, ElementPlus]。

测试和断言按规格。第二个测试名字保留。注意第一个测试中 `wrapper.findAll('.el-table__row')` 在有两个表格时可能包含多个？`PLANS` 数据中 tasks 为空，PlanTaskList 显示 el-empty 不渲染 el-table，所以只有一个 el-table。如果 tasks 不为空，可能多个。所以没问题。

Lock target 测试中，我们 `wrapper.find('.el-button')` 可能在页面中还有 el-date-picker 内部有没有按钮? el-date-picker 渲染 input，没有按钮。锁定按钮是唯一。好。

注意 `button.attributes('disabled')` 断言 undefined 对于 enabled 的 el-button。Element Plus 渲染的 button 元素可能没有 disabled 属性。但如果 `disabled` prop 为 false，Vue 不会加属性。所以 undefined。

但 Element Plus 的 el-button 可能会加 `aria-disabled="false"`，但不会加 disabled。所以 OK。

点击后，`confirmAction` mock 返回 true，然后 `await lockPlan` 调用。注意 handleLock 中在确认后设置了 locking true，然后调用 lockPlan。测试中 `await button.trigger('click')` 会执行处理函数，我们等待 flushPromises 后，确认和 lockPlan 都完成，还触发了 load，需要等 flushPromises。测试中已有。

但是这里点击 button 后，el-button 可能触发 click 事件，`emit('lock')`，然后父组件调用 handleLock。在 `button.trigger('click')` 中同步触发 emit，然后 handleLock 异步启动。到 `await flushPromises()` 才继续。因此确认和 lockPlan 都会完成。正确。

第二个 lock target 测试中按钮 disabled，不会触发 click，不会调用 mockLockPlan。

#### LockPlanButton.spec.ts

```
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import LockPlanButton from './LockPlanButton.vue';

describe('lock plan', () => {
  it('无阻断时可点击并触发 lock', async () => {
    const wrapper = mount(LockPlanButton, {
      props: { disabled: false, blockingReasons: [], loading: false },
      global: { plugins: [ElementPlus] },
    });
    const button = wrapper.find('.el-button');
    expect(button.attributes('disabled')).toBeUndefined();
    await button.trigger('click');
    expect(wrapper.emitted('lock')).toHaveLength(1);
  });

  it('有硬阻断时禁用并显示原因；loading 时禁用显示加载', () => {
    const blocked = mount(LockPlanButton, {
      props: {
        disabled: true,
        blockingReasons: ['A 类任务缺少 DoD', '跨月分摊不合法'],
        loading: false,
      },
      global: { plugins: [ElementPlus] },
    });
    expect(blocked.find('.el-button').attributes('disabled')).toBeDefined();
    expect(blocked.text()).toContain('A 类任务缺少 DoD');
    expect(blocked.text()).toContain('跨月分摊不合法');

    const loading = mount(LockPlanButton, {
      props: { disabled: false, blockingReasons: [], loading: true },
      global: { plugins: [ElementPlus] },
    });
    expect(loading.find('.el-button').attributes('disabled')).toBeDefined();
    expect(loading.find('.el-button').classes()).toContain('is-loading');
  });
});
```

#### PlanTaskList.spec.ts

```
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import PlanTaskList from './PlanTaskList.vue';

describe('plan task list', () => {
  it('状态列渲染标签颜色，空数据显示空态', () => {
    const wrapper = mount(PlanTaskList, {
      props: {
        items: [
          { id: 1, taskNo: 'T-1', title: '任务一', ownerName: '张三', status: 'active', planDays: 3, dueDate: '2026-12-20' },
          { id: 2, taskNo: 'T-2', title: '任务二', ownerName: '李四', status: 'pending', planDays: 2, dueDate: '2026-12-21' },
        ],
      },
      global: { plugins: [ElementPlus] },
    });
    const tags = wrapper.findAll('.el-tag');
    expect(tags[0]?.classes()).toContain('el-tag--success');
    expect(tags[1]?.classes()).toContain('el-tag--warning');

    const empty = mount(PlanTaskList, {
      props: { items: [] },
      global: { plugins: [ElementPlus] },
    });
    expect(empty.text()).toContain('暂无计划任务');
  });
});
```

#### TeamLoadList.spec.ts

```
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TeamLoadList from './TeamLoadList.vue';

describe('team load list', () => {
  it('负荷率超过 110% 显示红色，空数据显示空态', () => {
    const wrapper = mount(TeamLoadList, {
      props: {
        items: [
          { userId: 1, userName: '张三', orgUnit: '一组', capacity: 19, plannedDays: 25, loadRate: 131.6, wipCount: 3, overdueCount: 1 },
          { userId: 2, userName: '李四', orgUnit: '一组', capacity: 19, plannedDays: 10, loadRate: 52.6, wipCount: 1, overdueCount: 0 },
        ],
      },
      global: { plugins: [ElementPlus] },
    });
    const cells = wrapper.findAll('.el-table__row td');
    const dangerCell = cells.find((cell) => cell.text() === '131.6%');
    const normalCell = cells.find((cell) => cell.text() === '52.6%');
    expect(dangerCell?.classes()).toContain('text-danger');
    expect(normalCell?.classes()).not.toContain('text-danger');

    const empty = mount(TeamLoadList, {
      props: { items: [] },
      global: { plugins: [ElementPlus] },
    });
    expect(empty.text()).toContain('暂无成员负荷数据');
  });
});
```

注意：`cell.text()` 可能返回带空白的字符串？通常 innerText 是 '131.6%'，应该匹配。但 Element Plus 表格中 cell 内容可能在 div.cell 里，td.text() 会返回包含文本，可能没问题。

### 可能的坑

1. Element Plus 样式在测试中可能未加载，但组件渲染 DOM 结构没问题。我们不需要样式。
2. `el-table` 渲染时可能动态渲染表格，需要 flushPromises 吗？在子组件 mount 后，数据同步，`findAll` 应该立即找到。但 Vue Test Utils 的 mount 是同步，但 el-table 内部可能有异步布局？通常表格行渲染是同步的，因为数据已传入。但为了稳定，测试中没有 flushPromises 应该也可以。现有测试也没有 flushPromises。我们可以保持。

3. `TeamPlanView.spec.ts` 第一个测试中 `mockedTasks.mockResolvedValue([])`，所以任务表为空。空状态是 `el-empty`，不会渲染 el-table。所以 `.el-table__row` 只有负荷表行。没问题。

4. 导入顺序：`vi.mock` 提升，在 import 前定义。正确。

5. TypeScript 严格模式：在 spec 中，`teams[0]?.classes()` 省略了空检查，没问题。

6. `statusTagType` 函数返回类型包括 'primary'，但在 `el-tag` type prop 接受 'primary' 等。没问题。

7. TeamPlanView 的 `statusTagType` computed 类型为 `'success' | 'info' | 'warning'`，与 el-tag 兼容? el-tag type prop 类型是 `EpPropMergeType<StringConstructor, 'primary' | 'success' | 'warning' | 'danger' | 'info', unknown>`，应该接受这些。

8. TeamPlanView 中 `sub-title` prop 传入 `error`，如果 error 是空 string 且 v-else-if 保证非空，但类型上 error 是 string 可以为 ''，el-result 的 sub-title 接受 string | undefined。没问题。

9. 在 TeamPlanView 中我们 import `ElMessage` 从 element-plus，测试中也会加载。可能 ElMessage 调用时 jest 环境会报错？通常不会。但为了避免测试中的 flaky，可以在测试中 mock ElMessage？规格没有要求，且 DoD 没有。我们保留。

10. 在 `TeamPlanView.vue` 中我们使用了 `.team-plan-block-card` 样式但没有定义，其实不需要。我们删掉该 class，直接 `el-card v-if ...` 不用 class。保持默认样式。

11. 关于 `blockingItems.computed` 返回原因拼接：现有代码 `${plan.userName}：${issue.message}`，保留。

现在生成最终内容。

需要按输出格式：元信息 JSON，然后文件块。

在 JSON 中 concerns 可以写一些：例如 `TeamPlanView.spec.ts` 中第二个用例名仍保留 `BaseLoading`/`BaseError`，虽然组件已替换，以符合“保留已有用例标题”的规则。还有使用 `class-name` 函数在 el-table-column 上动态添加 text-danger class，与规格文字略有差异但满足测试。我们可在 concerns 中说明。另外锁定失败不再设置页面 error，改为 ElMessage.error，符合规格。

JSON status DONE_WITH_CONCERNS 或 DONE。没有大问题，DONE。但可以写 DONE_WITH_CONCERNS 因为规格与现有代码有些偏差如锁定失败行为不一致，已在实现中按规格处理。但审核员可能认为 DONE。我建议 DONE_WITH_CONCERNS 并列出 concerns 说明我们在 handleLock 失败时仅 ElMessage.error，不再设置 error 页面级错误，这是规格要求但与原逻辑不同。同时 `statusTagType` computed 使用字面量联合，符合。还有在 TeamLoadList 使用 el-table-column 的 class-name 函数给 td 加类，而非包裹 span，以匹配测试断言。这些 concerns 是合理的。

self_review 列出 DoD 自查。

需要确保只输出允许范围的文件。八个文件。

让我最终确定文件内容，避免格式错误。使用 `<<<FILE path="...">>>` 和 `<<<END>>>`。

注意路径：apps/web/src/views/TeamPlanView.vue，apps/web/src/views/TeamPlanView.spec.ts，components/team 下四个源文件和四个 spec 文件（实际是三个源文件 + 三个 spec? 我们改了 LockPlanButton.vue、PlanTaskList.vue、TeamLoadList.vue 和它们的 spec，共6个。加上 TeamPlanView.vue 和 spec 一共 8 个）。但 spec 文件也属于 components/team 范围，所以总 8 个文件。

我们确保 components/team 下 spec 路径正确：apps/web/src/components/team/LockPlanButton.spec.ts 等。

开始输出。

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TeamPlanView.vue","apps/web/src/views/TeamPlanView.spec.ts","apps/web/src/components/team/LockPlanButton.vue","apps/web/src/components/team/LockPlanButton.spec.ts","apps/web/src/components/team/PlanTaskList.vue","apps/web/src/components/team/PlanTaskList.spec.ts","apps/web/src/components/team/TeamLoadList.vue","apps/web/src/components/team/TeamLoadList.spec.ts"],"needs":[],"concerns":["TeamPlanView.spec.ts 保留原有用例名『加载中显示 BaseLoading，错误显示 BaseError』，虽然组件已替换为 ElSkeleton/ElResult，符合『已有用例标题不得删除』规则。","TeamLoadList 使用 el-table-column 的 class-name 函数将 text-danger 加到 td 上，以匹配测试断言（规格文字未明确说明加在 td 上，但测试要求如此）。","handleLock 失败时按规格仅调用 ElMessage.error，不再设置页面级 error，与原实现不同，已按规格处理。"],"self_review":"DoD 逐条：1) TeamPlanView 不再 import components/base 下组件，通过；2) 使用 el-date-picker type=month 且 value-format=\"YYYY-MM\"，切换触发 load，通过；3) 加载/错误/空态分别使用 el-skeleton/el-result+重试/el-empty，通过；4) 状态标签使用 el-tag 且映射 success/已确认、info/已锁定、warning/草稿，通过；5) handleLock 先 confirmAction，确认后 lockPlan，成功 ElMessage.success 并 load，通过；6) LockPlanButton 使用 el-button type=primary，不再 import BaseButton，通过；7) PlanTaskList 使用 el-table 和 el-tag 显示中文，不再 import 旧基础组件，通过；8) TeamLoadList 使用 el-table，负荷率>110 加 text-danger，通过；9-10) 所有 spec 保留用例名、mount 使用 ElementPlus，通过；11) TeamPlanView.spec mock @/utils/confirm 的 confirmAction，通过；12) 本地无法运行测试，需流水线验证；13) 页面状态均显示中文，通过；14) 样式使用 CSS 变量无硬编码色值，通过；15) 无 window.confirm/alert/prompt，通过。"}
<<<FILE path="apps/web/src/views/TeamPlanView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import TeamLoadList from '../components/team/TeamLoadList.vue';
import PlanTaskList from '../components/team/PlanTaskList.vue';
import LockPlanButton from '../components/team/LockPlanButton.vue';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { getTeamLoad, type TeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type PlanIssue,
  type TeamPlan,
  type TeamPlanTask,
} from '../api/plans';
import { ApiError } from '../api/client';
import { confirmAction } from '../utils/confirm';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const month = ref(new Date().toISOString().slice(0, 7));
const loads = ref<TeamLoad[]>([]);
const plans = ref<TeamPlan[]>([]);
const tasks = ref<TeamPlanTask[]>([]);
const loading = ref(true);
const error = ref('');
const planHardBlocks = ref<Record<number, PlanIssue[]>>({});
const locking = ref(false);

const isGroupLeader = computed(
  () =>
    sessionStore.roles.includes('group_leader') &&
    !sessionStore.roles.includes('manager') &&
    !sessionStore.roles.includes('boss'),
);
const canLock = computed(() => hasPermission('plan.lock'));
const visibleLoads = computed(() => {
  if (!isGroupLeader.value || loads.value.length === 0) {
    return loads.value;
  }
  const group = loads.value[0]?.orgUnit;
  return loads.value.filter((item) => item.orgUnit === group);
});
const planStatus = computed(() => {
  if (plans.value.some((plan) => plan.status === 'draft')) return 'draft';
  if (plans.value.some((plan) => plan.status === 'confirmed')) return 'confirmed';
  if (plans.value.length > 0) return 'locked';
  return 'draft';
});
const statusLabel = computed(() => {
  if (planStatus.value === 'confirmed') return '已确认';
  if (planStatus.value === 'locked') return '已锁定';
  return '草稿';
});
const statusTagType = computed<'success' | 'info' | 'warning'>(() => {
  if (planStatus.value === 'confirmed') return 'success';
  if (planStatus.value === 'locked') return 'info';
  return 'warning';
});
const lockTarget = computed(
  () =>
    plans.value.find(
      (plan) =>
        plan.status === 'confirmed' &&
        (planHardBlocks.value[plan.id]?.length ?? 0) === 0,
    ) ?? null,
);
const lockTargetName = computed(() => lockTarget.value?.userName ?? '');
const blockingItems = computed(() =>
  plans.value
    .filter((plan) => plan.status !== 'locked')
    .flatMap((plan) => {
      const reasons = planHardBlocks.value[plan.id] ?? [];
      return reasons.map((issue) => `${plan.userName}：${issue.message}`);
    }),
);
const lockDisabled = computed(() => !lockTarget.value || locking.value);
const lockBlockingReasons = computed(() =>
  lockTarget.value ? [] : blockingItems.value,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [loadRows, planRows, taskRows] = await Promise.all([
      getTeamLoad(month.value),
      getTeamPlans(month.value),
      getPlanTasks(month.value),
    ]);
    loads.value = loadRows;
    plans.value = planRows;
    tasks.value = taskRows;

    const unlockedPlans = planRows.filter((plan) => plan.status !== 'locked');
    const validationRows = await Promise.all(
      unlockedPlans.map(async (plan) => {
        const result = await validatePlan(plan.id);
        return { planId: plan.id, hardBlocks: result.hardBlocks };
      }),
    );
    const nextHardBlocks: Record<number, PlanIssue[]> = {};
    for (const row of validationRows) {
      nextHardBlocks[row.planId] = row.hardBlocks;
    }
    planHardBlocks.value = nextHardBlocks;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function handleMonthChange(): Promise<void> {
  await load();
}

async function handleLock(): Promise<void> {
  if (!lockTarget.value || lockDisabled.value || locking.value) return;
  const targetId = lockTarget.value.id;
  const ok = await confirmAction(`确定锁定 ${lockTargetName.value} 的计划吗？`, {
    title: '锁定计划',
    confirmText: '锁定',
  });
  if (!ok) return;

  locking.value = true;
  try {
    await lockPlan(targetId);
    ElMessage.success('计划已锁定');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    locking.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="team-plan">
    <header class="team-plan-head">
      <div>
        <h1>计划与任务（团队/本组）</h1>
        <p class="team-plan-subtitle">{{ month }} · 成员负荷与计划任务</p>
      </div>
      <div class="team-plan-status">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          format="YYYY-MM"
          :clearable="false"
          @change="handleMonthChange"
        />
        <el-tag :type="statusTagType">{{ statusLabel }}</el-tag>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />
    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>
    <el-empty
      v-else-if="plans.length === 0 && visibleLoads.length === 0"
      description="暂无团队计划数据"
    />

    <template v-else>
      <div v-if="canLock" class="team-plan-lock">
        <LockPlanButton
          :disabled="lockDisabled"
          :blocking-reasons="lockBlockingReasons"
          :loading="locking"
          :member-name="lockTargetName"
          @lock="handleLock"
        />
      </div>

      <el-card
        v-if="blockingItems.length > 0 && (lockTarget || !canLock)"
        shadow="never"
      >
        <template #header>计划阻塞</template>
        <ul class="team-plan-block-items">
          <li v-for="(reason, index) in blockingItems" :key="index">{{ reason }}</li>
        </ul>
      </el-card>

      <el-card shadow="never">
        <template #header>成员负荷</template>
        <TeamLoadList :items="visibleLoads" />
      </el-card>

      <el-card shadow="never">
        <template #header>计划与任务</template>
        <PlanTaskList :items="tasks" />
      </el-card>
    </template>
  </section>
</template>

<style scoped>
.team-plan {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.team-plan-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.team-plan-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.team-plan-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.team-plan-status {
  display: flex;
  align-items: center;
  gap: 7px;
}

.team-plan-lock {
  display: flex;
  justify-content: flex-end;
}

.team-plan-block-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding-left: 18px;
  font-size: 11px;
  color: var(--state-danger);
  list-style: disc;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/TeamPlanView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({ getTeamLoad: vi.fn() }));
vi.mock('../api/plans', () => ({
  getTeamPlans: vi.fn(),
  getPlanTasks: vi.fn(),
  lockPlan: vi.fn(),
  validatePlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn().mockResolvedValue(true),
}));

import TeamPlanView from './TeamPlanView.vue';
import { getTeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type TeamPlan,
} from '../api/plans';
import { useSessionStore } from '../stores/session';

const mockedLoads = vi.mocked(getTeamLoad);
const mockedPlans = vi.mocked(getTeamPlans);
const mockedTasks = vi.mocked(getPlanTasks);
const mockedValidate = vi.mocked(validatePlan);
const mockedLockPlan = vi.mocked(lockPlan);

const LOADS = [
  { userId: 1, userName: '张三', orgUnit: '一组', capacity: 19, plannedDays: 20, loadRate: 105.3, wipCount: 2, overdueCount: 0 },
  { userId: 2, userName: '李四', orgUnit: '一组', capacity: 19, plannedDays: 15, loadRate: 78.9, wipCount: 1, overdueCount: 0 },
  { userId: 3, userName: '王五', orgUnit: '二组', capacity: 19, plannedDays: 25, loadRate: 131.6, wipCount: 3, overdueCount: 1 },
];

const PLANS = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
];

const PLANS_WITH_TARGET: TeamPlan[] = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
  { id: 12, userId: 2, userName: '李四', month: '2026-12', status: 'confirmed' as const, plannedDays: 15, loadRatePercent: 78.9 },
  { id: 13, userId: 3, userName: '王五', month: '2026-12', status: 'confirmed' as const, plannedDays: 25, loadRatePercent: 90 },
];

const PLANS_ALL_BLOCKED: TeamPlan[] = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
  { id: 12, userId: 2, userName: '李四', month: '2026-12', status: 'confirmed' as const, plannedDays: 15, loadRatePercent: 78.9 },
  { id: 13, userId: 3, userName: '王五', month: '2026-12', status: 'confirmed' as const, plannedDays: 25, loadRatePercent: 90 },
];

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(TeamPlanView, { global: { plugins: [pinia, ElementPlus] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedLoads.mockResolvedValue(LOADS);
  mockedPlans.mockResolvedValue(PLANS);
  mockedTasks.mockResolvedValue([]);
  mockedValidate.mockResolvedValue({ hardBlocks: [], warnings: [], infos: [] });
  mockedLockPlan.mockResolvedValue(undefined);
});

describe('team scope view', () => {
  it('组长只显示本组成员，经理显示全部，locked 显示已锁定', async () => {
    const leader = mountView(['group_leader'], ['team_plan.view']);
    await flushPromises();
    expect(leader.findAll('.el-table__row')).toHaveLength(2);
    expect(leader.text()).not.toContain('王五');
    expect(leader.text()).toContain('已锁定');

    const manager = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();
    expect(manager.findAll('.el-table__row')).toHaveLength(3);
  });

  it('加载中显示 BaseLoading，错误显示 BaseError', async () => {
    mockedLoads.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['manager'], ['team_plan.view']);
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedLoads.mockRejectedValue(new Error('boom'));
    const failed = mountView(['manager'], ['team_plan.view']);
    await flushPromises();
    expect(failed.find('.el-result').exists()).toBe(true);
    expect(failed.text()).toContain('加载失败');
  });
});

describe('team plan lock target', () => {
  it('锁定目标取第一个已确认且无硬阻塞的计划，并列出阻塞原因', async () => {
    mockedPlans.mockResolvedValue(PLANS_WITH_TARGET);
    mockedValidate.mockImplementation(async (planId: number) => {
      if (planId === 12) {
        return {
          hardBlocks: [
            { code: 'RULE_PLAN_VALIDATION_FAILED', severity: 'block', message: 'A 类任务缺少 DoD' },
          ],
          warnings: [],
          infos: [],
        };
      }
      return { hardBlocks: [], warnings: [], infos: [] };
    });

    const wrapper = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();

    const button = wrapper.find('.el-button');
    expect(button.attributes('disabled')).toBeUndefined();
    expect(button.text()).toContain('王五');

    await button.trigger('click');
    await flushPromises();

    expect(mockedLockPlan).toHaveBeenCalledTimes(1);
    expect(mockedLockPlan).toHaveBeenCalledWith(13);
    expect(wrapper.text()).toContain('李四：A 类任务缺少 DoD');
  });

  it('全部未锁定计划都有硬阻塞时按钮禁用并显示原因', async () => {
    mockedPlans.mockResolvedValue(PLANS_ALL_BLOCKED);
    mockedValidate.mockResolvedValue({
      hardBlocks: [
        { code: 'RULE_PLAN_VALIDATION_FAILED', severity: 'block', message: '计划未确认' },
      ],
      warnings: [],
      infos: [],
    });

    const wrapper = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();

    const button = wrapper.find('.el-button');
    expect(button.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('李四：计划未确认');
    expect(wrapper.text()).toContain('王五：计划未确认');
    expect(mockedLockPlan).not.toHaveBeenCalled();
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/team/LockPlanButton.vue">>>
<script setup lang="ts">
withDefaults(
  defineProps<{
    disabled?: boolean;
    blockingReasons?: string[];
    loading?: boolean;
    memberName?: string;
  }>(),
  { disabled: false, blockingReasons: () => [], loading: false, memberName: '' },
);

const emit = defineEmits<{
  lock: [];
}>();
</script>

<template>
  <div class="lock-plan">
    <el-button
      type="primary"
      size="small"
      :disabled="disabled"
      :loading="loading"
      @click="emit('lock')"
    >
      {{ memberName ? `锁定计划（${memberName}）` : '锁定计划' }}
    </el-button>

    <ul v-if="disabled && blockingReasons.length > 0" class="lock-reasons">
      <li v-for="(reason, index) in blockingReasons" :key="index">{{ reason }}</li>
    </ul>
  </div>
</template>

<style scoped>
.lock-plan {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.lock-reasons {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 14px;
  font-size: 10.5px;
  color: var(--state-danger);
  list-style: disc;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/team/LockPlanButton.spec.ts">>>
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import LockPlanButton from './LockPlanButton.vue';

describe('lock plan', () => {
  it('无阻断时可点击并触发 lock', async () => {
    const wrapper = mount(LockPlanButton, {
      props: { disabled: false, blockingReasons: [], loading: false },
      global: { plugins: [ElementPlus] },
    });
    const button = wrapper.find('.el-button');
    expect(button.attributes('disabled')).toBeUndefined();
    await button.trigger('click');
    expect(wrapper.emitted('lock')).toHaveLength(1);
  });

  it('有硬阻断时禁用并显示原因；loading 时禁用显示加载', () => {
    const blocked = mount(LockPlanButton, {
      props: {
        disabled: true,
        blockingReasons: ['A 类任务缺少 DoD', '跨月分摊不合法'],
        loading: false,
      },
      global: { plugins: [ElementPlus] },
    });
    expect(blocked.find('.el-button').attributes('disabled')).toBeDefined();
    expect(blocked.text()).toContain('A 类任务缺少 DoD');
    expect(blocked.text()).toContain('跨月分摊不合法');

    const loading = mount(LockPlanButton, {
      props: { disabled: false, blockingReasons: [], loading: true },
      global: { plugins: [ElementPlus] },
    });
    expect(loading.find('.el-button').attributes('disabled')).toBeDefined();
    expect(loading.find('.el-button').classes()).toContain('is-loading');
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/team/PlanTaskList.vue">>>
<script setup lang="ts">
import type { TeamPlanTask } from '../../api/plans';

withDefaults(
  defineProps<{
    items: TeamPlanTask[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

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

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  const types: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
    draft: 'info',
    todo: 'info',
    active: 'success',
    blocked: 'danger',
    pending: 'warning',
    accepted: 'success',
    rejected: 'danger',
    cancelled: 'info',
  };
  return types[status] ?? 'info';
}
</script>

<template>
  <div class="plan-task-list">
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-empty v-else-if="items.length === 0" description="暂无计划任务" />
    <div v-else class="plan-table-wrap">
      <el-table :data="items" size="small" border>
        <el-table-column prop="taskNo" label="任务编号" width="140">
          <template #default="{ row }">
            <span class="task-no">{{ row.taskNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="180" />
        <el-table-column prop="ownerName" label="负责人" width="120" />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="planDays" label="计划人天" width="100" />
        <el-table-column prop="dueDate" label="截止日期" width="120" />
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.plan-table-wrap {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/team/PlanTaskList.spec.ts">>>
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import PlanTaskList from './PlanTaskList.vue';

describe('plan task list', () => {
  it('状态列渲染标签颜色，空数据显示空态', () => {
    const wrapper = mount(PlanTaskList, {
      props: {
        items: [
          {
            id: 1,
            taskNo: 'T-1',
            title: '任务一',
            ownerName: '张三',
            status: 'active',
            planDays: 3,
            dueDate: '2026-12-20',
          },
          {
            id: 2,
            taskNo: 'T-2',
            title: '任务二',
            ownerName: '李四',
            status: 'pending',
            planDays: 2,
            dueDate: '2026-12-21',
          },
        ],
      },
      global: { plugins: [ElementPlus] },
    });
    const tags = wrapper.findAll('.el-tag');
    expect(tags[0]?.classes()).toContain('el-tag--success');
    expect(tags[1]?.classes()).toContain('el-tag--warning');

    const empty = mount(PlanTaskList, {
      props: { items: [] },
      global: { plugins: [ElementPlus] },
    });
    expect(empty.text()).toContain('暂无计划任务');
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/team/TeamLoadList.vue">>>
<script setup lang="ts">
import type { TeamLoad } from '../../api/dashboard';

withDefaults(
  defineProps<{
    items: TeamLoad[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

function loadRateClassName({ row }: { row: TeamLoad }): string {
  return row.loadRate > 110 ? 'text-danger' : '';
}
</script>

<template>
  <div class="team-load-list">
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-empty v-else-if="items.length === 0" description="暂无成员负荷数据" />
    <div v-else class="team-table-wrap">
      <el-table :data="items" size="small" border>
        <el-table-column prop="userName" label="姓名" width="120" />
        <el-table-column prop="orgUnit" label="组别" width="120" />
        <el-table-column prop="capacity" label="可用容量" width="100" />
        <el-table-column prop="plannedDays" label="已分配人天" width="110" />
        <el-table-column
          prop="loadRate"
          label="负荷率"
          width="100"
          :class-name="loadRateClassName"
        >
          <template #default="{ row }">
            {{ row.loadRate }}%
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.team-table-wrap {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.text-danger {
  color: var(--state-danger);
  font-weight: 600;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/team/TeamLoadList.spec.ts">>>
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TeamLoadList from './TeamLoadList.vue';

describe('team load list', () => {
  it('负荷率超过 110% 显示红色，空数据显示空态', () => {
    const wrapper = mount(TeamLoadList, {
      props: {
        items: [
          {
            userId: 1,
            userName: '张三',
            orgUnit: '一组',
            capacity: 19,
            plannedDays: 25,
            loadRate: 131.6,
            wipCount: 3,
            overdueCount: 1,
          },
          {
            userId: 2,
            userName: '李四',
            orgUnit: '一组',
            capacity: 19,
            plannedDays: 10,
            loadRate: 52.6,
            wipCount: 1,
            overdueCount: 0,
          },
        ],
      },
      global: { plugins: [ElementPlus] },
    });
    const cells = wrapper.findAll('.el-table__row td');
    const dangerCell = cells.find((cell) => cell.text() === '131.6%');
    const normalCell = cells.find((cell) => cell.text() === '52.6%');
    expect(dangerCell?.classes()).toContain('text-danger');
    expect(normalCell?.classes()).not.toContain('text-danger');

    const empty = mount(TeamLoadList, {
      props: { items: [] },
      global: { plugins: [ElementPlus] },
    });
    expect(empty.text()).toContain('暂无成员负荷数据');
  });
});
<<<END>>>