# EP-03 第 0 轮 frontend 原始回复（2026-12-15 20:42:34 北京时间）

<details><summary>思考过程</summary>

我们需要完成 EP-03 迁移。我们需要输出 4 个文件：TaskDetailView.vue, TaskDetailView.spec.ts, TaskDetailProps.vue, TaskDetailProps.spec.ts。注意任务卡允许可写包括 TaskDetailProps.spec.ts，但 DoD 说文件数量不超过3? 实际可写范围包含 spec。要求写 TaskDetailProps.spec.ts，但规格没有给出具体测试？我们可以合理添加基础测试？不过任务卡说组件可在范围内。需要确保测试有效。注意不能修改其他文件。我们需要从现有文件读取。现有 TaskDetailView.vue 很长，有手写 Base 组件。我们要重写为 Element Plus，保留逻辑和测试用例名。

让我们仔细理解需求和现有代码。现有页面使用的 BaseButton/BaseModal 等被替换为 element plus。但现有测试中的 stubs 针对 BaseLoading/BaseEmpty 等。我们需要更新测试。需要保留已有测试用例名。新增 4 个用例。TaskDetailProps 子组件需要新建，把右侧属性栏逻辑抽出。

注意规格中有些冲突：D1 草稿/未开始属性可行内编辑，但规格 4.4 表格中负责人只读？但总管裁决③说负责人：有 task.create 权限且任务为草稿/未开始时可点选编辑，保存走 patch owner_id；工作类型只读。但是 specs 7.2 新增用例并未要求负责人编辑。原任务卡 acceptance D1 说「草稿/未开始属性可行内编辑，其余只读」，可能包括负责人？再看裁决③：属性栏「负责人」：有 task.create 权限且任务为草稿/未开始时可点选编辑，下拉选项用 api/tasks.ts 已有的 listOwnerOptions，保存走现有 patch(`/tasks/{id}`, { body: { owner_id } })；「工作类型」目前后端更新接口不支持修改，保持只读。所以我们需要把负责人做成可编辑（当 canEditTask）。但规格 4.4 的 Props 中 ownerLabel 是 string，并且编辑规则表格负责人只读。因为规格与总管裁决冲突，以实际代码和总管裁决为准。需要在 TaskDetailProps.vue 中添加负责人编辑功能。但新增测试规格没提到负责人编辑，我们可以不强制添加测试，但可能被审核员要求？DoD D1 是属性栏可编辑。需要实现负责人编辑。

另外需要保持 style 使用 CSS 变量，主色 indigo。页面内容区只写自己的标题行与内容，模板已提供面包屑？但现有页面有 breadcrumb。外框提供面包屑和标签页，但页面内可以有自己标题行？规格 4.1 显示面包屑在页面内容区，但总管说顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容。但 EP-03 spec 中包含面包屑，现有代码包含面包屑。我们是否保留面包屑？按任务卡「外框已换成 pure-admin-thin 模板……页面路由为 /dashboard、/my-work 等，顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容」。这意味着不需要页面内 breadcrumb，只写标题行。但规格 4.1 中顶部有面包屑，是任务详情页自己的区域。但根据总管裁决，要去掉面包屑，页面只写标题行。需要理清。任务卡说：规格里说的 AppShell/外框指 apps/web/src/layout/** 与 src/router/**、src/store/**，一律不准动；页面路由为 /dashboard、/my-work 等，顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容。所以页面内容区不需要面包屑。但现有代码有 breadcrumb，迁移后应该删除面包屑？但 spec 4.1 又画了面包屑。可能存在冲突；以实际代码+总管裁决为准。但我们需要判断。参考pure-admin-thin 模板，页面一般内容区顶部可写标题行，模板布局面包屑和标签页在 layout。我们应遵循“页面内容区只写自己的标题行与内容”，所以去掉面包屑，添加一个标题行（任务标题/任务号？）。但 TaskDetailView 已有标题 h1。我们可以在内容区如现有一样，不单独面包屑，直接标题兼作页面标题。但为了规格，可以保留？我倾向于去掉面包屑，因为管理要求明确。但测试需要更新，可能不会检查面包屑。

我们需要理解 Element Plus 组件使用。main.ts 全量注册，所以模板可以直接使用 el-*。需要导入 ElMessage、ElMessageBox? 我们从 element-plus 导入 ElMessage。图标从 @element-plus/icons-vue 按需导入。需要确认可用图标：EditPen 等。使用 el-icon 包图标。

组件结构：TaskDetailView.vue 负责加载、布局、左侧内容、弹窗、状态操作、行内编辑状态管理；TaskDetailProps.vue 负责右侧属性栏。TaskDetailProps 接收 props，emit start-edit, save-edit, cancel-edit, update:editValue。但页面中编辑组件可能需要使用 el-select/el-date-picker/el-input-number，在子组件中渲染。保存按钮由子组件内的组件触发或者由父组件负责？按 spec，属性行点击后变为编辑组件，失焦或回车保存，Esc 取消。我们可以子组件内部维护编辑并 emit save，也可以父组件管理。更简洁：TaskDetailProps 接收 task 等，内部维护 editingField/editValue/editError/editSaving，直接调用 patch？但规格说 TaskDetailProps emit save 事件，父组件负责 patch。但 DoD 9.3 说 TaskDetailProps 中存在 editingField 状态；所以编辑状态在子组件。可让子组件 emit 更新值和保存。我们需要设计。

不过现有 TaskDetailView 已经包含编辑逻辑，任务要求把右侧属性栏抽到 TaskDetailProps.vue，并且父组件保留现有逻辑。可以：父组件仍管理 editingField/editValue/editError/editSaving，子组件只渲染和触发事件。这样 TaskDetailProps 中没有 editingField 状态，不符合 DoD 9.3。DoD 9.3：TaskDetailProps.vue 中存在 editingField 状态。所以应该是子组件内部管理编辑状态。父组件只传递 task、extra、ownerLabel、canEditTask、canEditCycle、crossMonth 等，子组件处理显示和编辑，emit save 事件（把 body 传出去？）。规格 props 中包含了 editingField/editValue/editError/editSaving，也就是说状态在父组件，子组件显示。但这与 DoD 9.3 冲突：它说 TaskDetailProps.vue 中存在 editingField 状态。那么我们可以重新设计：把编辑状态放在子组件内部，props 去掉这些，只保留必要数据。但是规格 4.4 给出的 Props 定义包含 editingField 等。这可能是旧规定，我们要以满足 DoD 为准？要仔细读：DoD 3: `TaskDetailProps.vue` 中存在 `editingField` 状态，优先级使用 `el-select`，日期使用 `el-date-picker`，人天使用 `el-input-number`；保存调用 `patch('/tasks/{id}', { body })`。这意味着子组件应负责编辑状态和保存调用。但父组件也需要刷新数据，可能子组件 emit saved。保存调用在哪里？在子组件内部直接 patch？但任务卡允许修改子组件，它可以使用 client patch。但规范说页面不直接发 HTTP 已经经 api/client。但子组件可以 import patch。不过父组件已经有 patch 逻辑，复用父组件更合理。如果子组件直接调用 patch，需要处理 ApiError 等。可以允许。但保存后需要通知父组件刷新数据。所以可以子组件在保存成功后 emit saved。我们需要在子组件中 import patch 和 ApiError，以及 ElMessage。这与“所有 HTTP 只经 api/client.ts”不冲突。

但规格 4.4 的 emit 只有 'start-edit' 'save-edit' 'cancel-edit' 'update:editValue'。如果子组件内部管理状态，就不需要这些？但为了满足规格，我们也可以保留父组件状态。但 DoD 9.3 明确要求子组件中存在 editingField 状态。因此子组件管理状态，并且不需要父组件传递 editingField。父组件只监听 saved 事件。这样可以。不过要给子组件传递 `ownerOptions` 以便负责人编辑。我们在子组件内负责 ownerOptions 加载？或者父组件加载好传进来？现有父组件有 loadOwnerNames，可以传递 ownerOptions。但是父组件 loadOwnerNames 只生成 map。老板裁决：负责人下拉选项用 listOwnerOptions，保存走 owner_id。所以子组件需要 ownerOptions 数组。我们可以在子组件内部调用 listOwnerOptions，或者父组件获取并传入。因为现有父组件已有 loadOwnerNames，简单改成加载 ownerOptions 数组并传给子组件。但我们需要维护 ownerOptions 类型。

注意现有可写范围包括 TaskDetailProps.spec.ts，需要创建测试。我们得为子组件写测试，但要求保留已有 TaskDetailView.spec 的用例名。子组件测试可简单。需要合理。

首先，我们计划重构：

**TaskDetailView.vue**:
- 删除面包屑（maybe keep? 根据模板，我们只写标题行。左侧正文第一行是标题。
- 使用 el-skeleton/el-result/el-empty 等。
- 顶部操作区：任务号 + 状态徽标 + 主按钮 + 更多 dropdown。使用 el-breadcrumb? 不用。
- 需要显示任务号、状态和标题。可以在内容区顶部放一行：任务号 + 状态标签，右侧操作。然后下方网格。
- 左正文：标题（可编辑，点击进入编辑？实际规格中标题编辑在 TaskDetailView 左侧，需要管理标题编辑状态。规格 4.4 将标题编辑也纳入属性栏？但实际左侧标题可在点击编辑。现有代码标题在左侧编辑，与属性行独立。我们保留左侧标题编辑。标题编辑状态可能由父组件管理？规格 4.4 的编辑规则包含标题可编辑，草稿/未开始。所以标题在左侧，不是属性栏。父组件需管理标题编辑状态。可以复用一个 editingField 状态，但 TaskDetailProps 不需要。父组件实现标题编辑。

- 右侧使用 TaskDetailProps 子组件，传入 task、extra、ownerLabel、canEditTask、canEditCycle、crossMonth、ownerOptions。子组件内部管理编辑。

- 保留 EvidencePanel 引用。需要存在 src/components/tasks/EvidencePanel.vue 目前没有在签名清单中列出，但现有代码用，属性: task-id, evidence, can-submit，emit submitted。我们保持引用。需要确保组件存在；不能改它。测试需要 stub。

- 保留 StatusActions? 规格说保留已有子组件引用（EvidencePanel、StatusActions 等），但迁移要求用 Element Plus，顶部操作区要改为 el-button/el-dropdown，所以不再使用 StatusActions。规格中明确「保留已有子组件引用（EvidencePanel、StatusActions 等），不改它们」，但又说顶部操作区使用 el-button/el-dropdown。这矛盾：如果使用 StatusActions，就不能迁移按钮？我们按迁移要求，不再 import StatusActions。规格要求不 import Base 组件，但没说保留 StatusActions 引用；实际上要替换。所以顶部操作区不用 StatusActions。但原测试中有「无 task.progress 权限时不显示开始」，需要实现。我们可以直接实现。

- 主按钮：状态 draft/todo -> 开始；active -> 提交验收；pending -> 通过（如果有 task.accept）。注意规格主按钮 pending 需要通过；现有 StatusActions 没有 submitForAcceptance，需要 import submitForAcceptance。现有代码中 submitForAcceptance 在 api/tasks 可用。需补充导入。
- 更多菜单：更新进度（active/blocked）、标记阻塞（active）、取消任务（draft/todo/active/blocked），取消标记为 danger。
- 取消 draft/todo 用 confirmDanger 而非 dialog。active/blocked 用 dialog。这符合取消规则。
- 取消确认：需要 import confirmDanger from '@/utils/confirm'。
- 对话框：取消（active/blocked）el-dialog 带 reason；更新进度 el-dialog；标记阻塞 el-dialog。
- 无 window.prompt/confirm/alert。不使用。
- 使用 ElMessage 提示成功/失败，不用 actionError 横幅？可以保留错误横幅？规格说成功/失败提示用 ElMessage。我们可以移除 actionError 横幅，或保留？建议：使用 ElMessage 并在 catch 时显示。但现有测试依赖于 actionError？未看到。可以用 ElMessage。注意测试需要 mock ElMessage。
- 组件中不导入 Base*，符合 DoD。

**TaskDetailProps.vue**:
- 接收 props: task: TaskDetail; extra; ownerLabel; canEditTask; canEditCycle; crossMonth; ownerOptions: TaskOwnerOption[].
- 内部 ref: editingField: EditField | null; editValue: string | number; editError: string; editSaving: boolean.
- 可编辑行：优先级 (canEditTask)，日期/人天 (canEditCycle)，负责人（canEditTask 且 ownerOptions 可用）。
- 标题不在 props 里。
- 渲染 el-card，shadow="never"，class。
- 每行：标签 + 值，可编辑时悬停显示编辑图标。点击可编辑行开始编辑；非可编辑只读。
- 编辑组件：优先级 el-select；日期 el-date-picker type=date value-format YYYY-MM-DD；人天 el-input-number min=0.5 step=0.5 precision=1? 需要 step 0.5，不能低于0.5。规格要求 0.5步进。el-input-number 可以有 :min="0.5" :step="0.5" :precision="1" 确保两位？但后端 plan_days 是 numeric(8,2)，前端应该显示 1 位小数。实际上原代码 value 为字符串，计划人天 input type=number step=0.5。使用 el-input-number，model 是 number，good。保存时转换为 number。
- 负责人：el-select 选项 ownerOptions，保存 body.owner_id。
- 日期保存 body.start_date/due_date；优先级 body.priority；计划人天 body.plan_days。
- 保存调用 patch，路径 `/tasks/${task.id}`。导入 patch, ApiError from api/client。什么错误提示：ElMessage.error(messageOf(cause))。messageOf 逻辑需要：如果是 ApiError，返回 cause.message。子组件可以自己定义。
- 失焦或回车保存，Esc 取消。el-select 失焦？触发 blur 保存；el-date-picker 选择后自动保存？可以监听 change 直接保存，或者 blur。规格：失焦或回车保存，Esc 取消。实现：对 el-select/el-date-picker/el-input-number 使用 @change="saveEdit" 或 @blur="saveEdit"、@keydown.esc="cancelEdit"。但日期选择器变化后立即保存较好。确保只保存一次。另提供保存按钮？规格没有要求按钮，但失焦/回车。我们可以在编辑行旁放一个确认按钮？不必，可自动保存。为避免复杂度，我们可以在编辑组件旁边显示一个确认图标？但非必须。
- 编辑时同一时间只编辑一个字段：开始新字段前取消当前编辑。子组件内 startEdit 调用 cancelEdit first。
- emit: saved (父组件刷新)。
- 任务允许可写，需要在 script 中导出接口？界面类型可 export type EditField? 但只在子组件内用。

**TaskDetailView.spec.ts**:
- 更新现有 6 个用例选择器。需要 stub EvidencePanel, RouterLink, TaskDetailProps 等。由于子组件 TaskDetailProps 可能被 stub 或 shallow mount 以忽略内部。但我们要测试整个页面行为。如果 stub TaskDetailProps，则行内编辑测试不好做。我们可以 shallowMount 并 stub 其他，不 stub TaskDetailProps 真实渲染，但 Element Plus 组件需要插件。测试中插件 ElementPlus（从 element-plus 导入）。
- 需要 mock '@/utils/confirm'。
- 需要 mock element-plus 的 ElMessage？我们可以 vi.mock('element-plus', async (importOriginal) => { ... }) 但这样影响 ElMessage 和 ElMessageBox? 通常用 mock。也可以 spy ElMessage。但全局插件需要 element-plus 默认导出，同时要 mock ElMessage。我们用 vi.mock 部分替换：
```
vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
  };
});
```
但这样会复制 actual 的 default，可能不行，因为 actual 默认导出是整个 ElementPlus 插件，包含 ElMessage 引用？需要小心。或者只 mock ElMessage 通过 vi.spyOn 在导入后。可以在测试文件中先 import { ElMessage } from 'element-plus'，然后 vi.spyOn(ElMessage, 'success') 等。但 ElMessage 是对象，可以 spy 方法。这个方法较好。

- 需要处理 el-dialog teleport。Element Plus 对话框默认 appendToBody? 在测试中通常需要 attachTo: document.body 并查询 document.body。我们可以对 el-dialog 使用 stub? 但我们想测试对话框内容。可以使用 attachTo body。在 mount 时设置 attachTo: document.body，然后从 document.body 查询。规格也建议。
- 需要 mock api client? 现有测试只 mock api/tasks 和 api/evidence。TaskDetailView 会 import patch 从 api/client。我们需要 mock '../api/client' 的 patch。在现有测试中未 mock client，但页面会调用 patch用于行内编辑。不 mock 会实际调用 request? 不会因为导入模块可能副作用，但 patch 在测试中被调用时应该 mock。我们新增测试草稿行内编辑会 patch，需要 mock。可以 vi.mock('../api/client', () => ({ ApiError: class extends Error { ... }? 太复杂。我们可以只 mock patch，而 get/get? 页面也会调用 get 加载 extra。现有 loadExtra 使用 get。测试中如果没有 mock get，页面 onMounted 会调 get 并失败（catch 忽略）。可以接受。但 patch 需要 mock。更简单：vi.mock('../api/client', () => ({
  ApiError: class ApiError extends Error { ... },
  get: vi.fn(),
  patch: vi.fn(),
}));
但页面代码 import { ApiError, get, patch }，然后使用 ApiError 做 instanceof。测试中 mock 的 ApiError 必须是 class，否则 messageOf 判断会出错。我们可以在 mock 中提供。
- 现有测试中 vi.mock('../api/tasks') 已有 listOwnerOptions mock 返回默认? 需要设置返回 [] 或适当。现有 beforeEach 中 vi.clearAllMocks，getTaskDetail 等。需要设置 listOwnerOptions mockResolvedValue([...])。现有测试中 loadOwnerNames 会调用 listOwnerOptions；如果未设置会返回 undefined，然后 for...of 会报错？现有代码 for (const option of options) 如果 options undefined 会运行时错误，但 catch 会捕获？loadOwnerNames 中 try...catch，但 listOwnerOptions 返回 undefined，then 中 options 是 undefined，进入 for...of undefined 会 throw，被 catch 捕获，所以没问题。但不要期望。我们可以在 beforeEach 设置 listOwnerOptions 返回 [] 或真实数组。需要 mock。
- 需要更新现有测试中的选择器。比如 `wrapper.findAll('button').find(item => item.text() === '开始')`，对于 el-button 渲染为 `<button class="el-button ..."><span>开始</span></button>`。找到 button 后 text 可能包含「开始」。可以继续用 findAll('button')。但「提交验收」主按钮可能也在。
- 现有测试「无 task.progress 权限时不显示开始」检查 wrapper.text() not.toContain('开始')。el-button 隐藏则没有 text。
- active 负责人测试中，textarea 选择器 `wrapper.find('textarea')` 需改为 `.el-textarea__inner`。但 EvidencePanel 是自定义组件，可能被 stub。现有测试在 mountView 中 stubs 没有 stub EvidencePanel；如果 EvidencePanel 不存在于文件系统? 但我们假定存在。如果不 stub，它内部使用 Base 组件，可能渲染 textarea。但迁移后 EvidencePanel 内部不变。测试需要处理：在 mountView 的 global.stubs 中添加 EvidencePanel stub？现有测试没有 stub，但 EvidencePanel 可能实际渲染，旧测试通过。新测试中由于我们可能 stub TaskDetailProps 等，需要确保 EvidencePanel 不渲染真实复杂，否则依赖它的权限。最好显式 stub EvidencePanel，让测试简单。但现有测试想测证据提交，需要 EvidencePanel 触发 submit 事件。如果 stub，就不能真实交互。另一个办法不 stub EvidencePanel，但它内部可能包含 form 提交，需要模拟 submitEvidence。现有测试通过 wrapper.find('textarea') 找到 EvidencePanel 内的 textarea，说明它真实渲染。但迁移后 EvidencePanel 内部仍旧，不影响。我们保留不 stub，仅依赖全局 ElementPlus 插件可能影响？EvidencePanel 可能使用 Base 组件，还是可用。我们可以继续。

但我们应该在测试中 stub RouterLink 和 el-*? 使用全局插件真实渲染 Element Plus 组件，但有些组件可能依赖 teleport 等。可以用 stub teleport。要求 Element Plus 在 jsdom 需要 global.plugins 添加 ElementPlus。我们挂载时 global.plugins [pinia, ElementPlus]。然后 global.stubs 中添加 RouterLink 和 Teleport? Element Plus 的 el-dialog 内部使用 Teleport。通常测试中需要 stub Teleport 或 attach body。我们可以在 global.stubs 设置 Teleport: true? 如果 stub Teleport，内容不会渲染到 body，而是原地？Vue Test Utils 的 stub 可以原地渲染 slot？ `Teleport: true` 并不渲染 slot？Better use `global.stubs: { teleport: true }` 会把 teleport stub，导致内容不出现在 body 但出现在 wrapper 内？可以。但对话框默认 teleport，测试查找对话框内容可能找不到。可以使用 attachTo body，然后从 document.body 查询。规格推荐 attachTo body。我们采用 attachTo document.body。

需要设置 document.body 每次清空。用 attachTo: document.body 每个 mount 附加 body，之后 wrapper.unmount 清理。

新增 4 个用例：
1. 草稿任务点击优先级可行内编辑并调用 PATCH。此测试针对 TaskDetailProps 内部行为，但需要从页面触发。可以在页面挂载后，点击右侧属性栏优先级值。因 TaskDetailProps 真实渲染。我们需要选择优先级编辑按钮/区域。属性栏中可编辑行值区域是可点击的。我们可以为编辑行添加 data-test 以方便测试。例如在 TaskDetailProps 中，优先级值按钮 `data-test="edit-priority"`。测试触发点击，然后 el-select 出现，选择 P0。但 el-select 在 jsdom 中展开选项可能需要点击。Element Plus el-select 在 jsdom 中较复杂，需要点击并选择。可以用 findComponent({ name: 'ElSelect' }) 然后设置 model? 或者直接触发？测试中可调用组件内部方法？不行。可以用 wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'P0') 然后触发 change。但需要保存。我们可以在子组件中为实现失焦保存，el-select change 事件触发 saveEdit。如果测试直接设置 model 并触发 change，应调用。我们可以编写测试绕过 UI。或者用查找 `.el-select` 并模拟点击，然后 `.el-select-dropdown__item`... 但 jsdom 支持有限。通常 Element Plus 选择器测试需要 `attachTo document.body` 并点击。我们尽量简单：测试直接操作 TaskDetailProps 组件的 emitted? 但测试是页面级。可以用 `wrapper.findComponent(TaskDetailProps).vm` 不被推荐。但可以触发点击后，找到 el-select 的 `input` 然后 setValue? 但我们其实可以 spy patch 并检查，所以只要能触发 change。在 el-select 上 `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'P0')` 不会触发我们绑定的事件? 如果我们在模板中绑定 `@change="saveEdit"` 和 `@update:modelValue`，emitting modelValue 会更新 v-model 并触发 change？在 Vue Test Utils，vm.$emit 不会触发模板的事件？会触发组件实例的 emit，父组件监听事件可以响应。如果直接 findComponent 的 vm.$emit('update:modelValue', 'P0')，那么 el-select 内部 model 更新，但父组件中的 v-model 是子组件内部的 editValue？在 el-select 上 v-model 绑定到子组件自己的 editValue，所以父组件监听不到。我们无法通过 vm.$emit 更新子组件内部状态。但可以通过设置 value 和触发 change 事件：`wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('change', 'P0')` 父组件事件监听会调用 saveEdit（取决于绑定的事件名）。我们在模板绑定 `@change="saveEdit"`，并保存 editValue。为了测试，需要先设置 editValue? 我们可以在模拟点击优先级后，组件内 editValue 仍为原值。但我们无法直接设置。或许测试可以从子组件内部触发 startEdit 后，通过 findComponent(ElSelect).setValue('P0')？el-select 使用 input readonly? 难以。也许测试可以改为直接 mount TaskDetailProps 子组件，更容易控制。但规格 7.2 新增用例是页面级。我们尽力。

另一种实现：在编辑组件周围提供 data-testid，并使用原生 select? 但规格要求 el-select。为了测试可行，我们可以不深究 UI 细节，直接在测试中通过 `wrapper.find('[data-test="priority-editor"]').trigger('click')` 和手动 emit。但我们需要实现组件时，编辑组件旁可能有不明显的触发器。也许可以设置一个隐藏的保存按钮，点击保存。如果我们提供保存按钮，测试可以点击保存按钮。但这可能不符合失焦保存。不过我们可以提供一个保存按钮，同时支持失焦。这样测试更容易。规格没有禁止保存按钮。但 Plane 风格可能行内编辑不显示保存按钮。我们遵守失焦/回车保存，但为可测性，可以添加一个按钮图标确认？可是会增加复杂度。或者测试通过直接调用子组件内部方法？不行。

由于测试是自动运行，必须真实通过。为了确保测试通过，我们可以让新增用例简化，不需要真正操作复杂 el-select，可以检查页面无编辑图标等不涉及复杂 UI。但规格 7.2 要求新增 4 个用例，包括「草稿任务点击优先级可行内编辑并调用 PATCH」。必须实现。

我们需要找到在 jsdom 中测试 Element Plus el-select 的可靠方法。常见做法：
```
const select = wrapper.findComponent({ name: 'ElSelect' });
await select.vm.$emit('update:modelValue', 'P0');
await select.vm.$emit('change', 'P0');
```
但需要确保 change 事件触发保存。在模板里 `@change="saveEdit"`，`v-model="editValue"`。当 ElSelect 触发 `update:modelValue`，我们子组件内部 v-model 更新 editValue。但通过 vm.$emit('update:modelValue') 不会自动更新 v-model，因为 v-model 在父组件（子组件）作用域。测试中直接调用 vm.$emit('update:modelValue') 相当于 ElSelect 组件发出更新事件，但我们没有监听？父组件用了 v-model，监听 update:modelValue 并更新 editValue，这是 Vue 编译器生成的。但是通过 findComponent 的 vm.$emit 调用，应该会触发父组件（TaskDetailProps）对 `update:modelValue` 的监听，因为它绑定了 v-model。所以 editValue 会更新。接下来再 emit change，父组件调用 saveEdit。这应该可行。但是 ElSelect 组件实际在 jsdom 中可能存在多个嵌套组件，findComponent 可能找不到？我们可以用 `wrapper.findComponent(ElSelect)` 但需要导入 ElSelect from element-plus。插件全局注册后，组件导入或全局都可。可以使用 `import { ElSelect } from 'element-plus'` 来查找。在测试中，如果安装了 ElementPlus 插件，ElSelect 可用。使用 findComponent(ElSelect) 能找到某个 el-select 吗？页面上可能有多个 el-select？只有优先级一个。负责人也使用 el-select。优先级编辑时先确保只有优先级处于编辑。我们可以点击优先级行进入编辑，此时渲染优先级 el-select，负责人行若可编辑但未在编辑，只显示文本。那么只会有一个 el-select。好。

但进入编辑需要点击优先级值区域。我们可以在 TaskDetailProps 中给可编辑行值添加 `data-test="prop-priority"`，测试点击此元素。然后 findComponent(ElSelect) 并 emit change。可能要等待 nextTick。之后 patch 被调用。我们再 mock patch 返回成功。

注意：TaskDetailProps 子组件内部保存时调用 `patch('/tasks/9', { body: { priority: 'P0' } })`。我们需要 mock patch 来自 '../api/client'。

所以新增用例 1 可行。

用例 2「进行中任务不出现编辑图标」：确保 status active，渲染，检查 `.edit-icon` 不存在，以及没有 el-select/date-picker/input-number。只需要检查。

用例 3「取消草稿走 confirmDanger」：需要点击更多下拉中的取消任务。Element Plus dropdown 在 jsdom 中测试比较麻烦。可以简化：mock confirmDanger，测试中直接调用页面组件暴露的方法？或者点击 dropdown trigger。可以在页面模板中给下拉菜单项 `data-test="cancel-menu"`，测试点击更多按钮后出现菜单，再点击。但 Element Plus dropdown 菜单 teleport 到 body，需要 attach body 查询。可以处理。或者我们可以给一个隐藏的触发? 但要求使用 el-dropdown。测试可以通过直接调用组件 vm 中的 openCancelModal 方法？但测试用例要求点击更多。我们尽量实际模拟。

但 Element Plus dropdown 在 jsdom 中测试：使用 `await wrapper.find('.el-dropdown').trigger('click')` 可能不可靠。可以用 `wrapper.findComponent(ElDropdown).vm.$emit('command', 'cancel')`？不对，dropdown 使用 `@command` 监听绑定。如果我们绑定 `@command="handleCommand"`，则直接 emit command 触发。在测试中，可以找到 ElDropdown 并 emit command。但我们不知道名称。可以导入 ElDropdown 查找并触发 command 事件。这样避免渲染菜单。但触发 `vm.$emit('command', 'cancel')` 会调用父组件 handleCommand，进而打开取消流程。这应该可行，因为我们在模板中绑定了 `@command`。

同样，对于更新进度/阻塞对话框测试不一定需要。但保留原有测试无需。

用例 4「页面不再调用 window.prompt/confirm」：spy window.prompt/confirm/alert，渲染页面，执行一些操作（比如打开取消？）但操作可能不触发。我们只需确保组件代码中没有调用。可以挂载页面后，模拟点击开始等。但确认窗口代码已换 confirmDanger。由于 spec 要求执行所有操作，我们可模拟触发几个操作。但我们的代码中没有 window 调用即可。测试可只挂载并执行开始和取消，检查 spies 未被调用。

还有 TaskDetailProps.spec.ts 需要创建。可以写几个基本测试：渲染属性，点击可编辑行打开编辑器，patch 调用。但可能重复。任务卡说允许写 spec，但未强制。我们可以写一些合理测试，确保组件自身质量。注意 TaskDetailProps.spec 需要 mock patch，ElMessage 等。为了避免重复太多，可以测试只读、可编辑等。

我们需要注意代码行数：TaskDetailView.vue 控制在 600 行以内。现有 940 行。我们提取 TaskDetailProps 后应该 <600。需要精简 CSS。使用 Element Plus 减少手写。

潜在的 TypeScript 问题：在 TaskDetailProps.vue 中使用 defineProps 和 defineEmits 类型。需要从 api/tasks 导入 TaskDetail, TaskOwnerOption。从 api/client 导入 patch, ApiError。从 element-plus 导入 ElMessage。图标 EditPen 从 @element-plus/icons-vue。

父组件导入 ElMessage 并展示操作消息。使用 confirmDanger/confirmAction。

明确：父组件中不再使用 Base*。State 操作：主按钮和更多菜单。

关于 EvidencePanel：现有子组件不改，仍然用 Base 组件。我们保持导入。该组件需要传 props：task-id, evidence, can-submit。测试应继续通过。

但规格要求 TaskDetailView 不再 import BaseButton 等。EvidencePanel 是子组件，没问题。

现在逐步设计文件内容。

### 设计 TaskDetailView.vue

Script:

```ts
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { EditPen, MoreFilled } from '@element-plus/icons-vue';
import TaskDetailProps from '../components/tasks/TaskDetailProps.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError, get, patch } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  listOwnerOptions,
  transitionTask,
  updateProgress as updateProgressApi,
  submitForAcceptance,
  type TaskDetail,
  type TaskOwnerOption,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';
import type { CrossMonthSummary } from '../components/tasks/TaskHeader.vue'; // 现有导入，但我们可能不再使用？可以在右侧用，跨月显示可用。
```

CrossMonthSummary 我们还需要，所以导入类型。

定义 refs:
```
const route = useRoute(); const router = useRouter(); const sessionStore = useSessionStore();
const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const submitting = ref(false);
const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
interface TaskExtra { workTypeName: string; createdBy: number | null; }
const ownerOptions = ref<TaskOwnerOption[]>([]);
```

computed:
- crossMonth 同前，但返回 CrossMonthSummary，需要导入类型。
- currentUserId, isOwner, hasEvidencePermission, showEvidencePanel, showEvidenceListOnly, showEvidenceSection, canSubmitEvidence 基本不变。
- canEditTask: draft/todo + task.create
- canEditCycle: draft + task.create
- ownerLabel: 从 ownerOptions 找到对应 ownerId 的 displayName，或 task.ownerName, or fallback。不再需要 ownerNames map。因为子组件负责人编辑需要 ownerOptions，所以加载 ownerOptions 数组。

loadExtra 使用 get 并处理 404? 当前路径 `/tasks/${id}` 已经由 getTaskDetail 调用，但 getTaskDetail 返回转换后的；额外快照字段需要额外调用。我们保留 loadExtra。

loadOwnerOptions 改成：
```
async function loadOwnerOptionsData() { try { ownerOptions.value = await listOwnerOptions(); } catch { ownerOptions.value = []; } }
```
但 ownerLabel 计算需要 fallback 到 task.ownerName 如果没有 options。

编辑状态：由于右侧属性栏编辑移到子组件，父组件只保留标题编辑状态：
```
type TitleEdit = 'title';
const editingTitle = ref(false);
const titleValue = ref('');
const titleError = ref('');
const titleSaving = ref(false);
function startTitleEdit() { if (!canEditTask.value || !task.value) return; titleValue.value = task.value.title; titleError.value = ''; editingTitle.value = true; }
function cancelTitleEdit() { editingTitle.value = false; titleError.value = ''; }
async function saveTitleEdit() { ... patch('/tasks/{id}', { body: { title: titleValue.value.trim() }}) ... }
```
原来的 `startEdit` 等不再需要，因为属性编辑在子组件。但父组件中有 `editingField` 相关代码需要删除。

我们需要在 load 函数中在 task.value 更新后，如果有 evidenceSection 则 loadEvidence。

`runAction` 封装：提交状态、actionError? 我们可以移除 actionError 横幅，改用 ElMessage。但为了保留显示错误，可以在页面内显示错误？规格建议使用 ElMessage。所以我们去掉 actionError ref，仅在 load 错误显示错误区域；操作失败用 ElMessage.error。

但现有测试或许没有断言 actionError。可以移除。

定义操作：
- onStartTask, onUpdateProgress, onBlockTask, onCancelTask, onAcceptTask? 
- 主按钮计算：
```
const canStart = computed(() => sessionStore.hasPermission('task.progress') && ['draft','todo'].includes(task.value?.status ?? ''));
const canSubmit = computed(() => sessionStore.hasPermission('task.progress') && isOwner.value? 规格权限矩阵说 task.progress 权限且为负责人。实际原有 canEdit = task.progress，主按钮开始不要求 isOwner? 现有 StatusActions canStart 使用 canEdit 而没 isOwner，但它所在 StatusActions 可能组件可见? 现有页面顶部用 StatusActions 不区分负责人。但根据权限矩阵，提交验收只有负责人显示。需要更严格。现有代码中开始也允许非负责人? 可能错误。我们按照规格和原逻辑：主按钮 draft/todo 开始，只需 task.progress 权限，不管 owner? 但规格权限矩阵开始按钮显示 task.progress 权限，工程师等，没有明确要求 owner。实际可编辑任务应该就是负责人。但现有 canEditTask 只用于编辑属性。这里我们遵循规格：主按钮开始：task.progress 权限。提交验收：task.progress 且 isOwner（规格矩阵）。通过：task.accept 且 pending。
```
所以：
```
const hasProgressPermission = computed(() => sessionStore.hasPermission('task.progress'));
const mainAction = computed(() => {
  if (!task.value) return null;
  const status = task.value.status;
  if (['draft','todo'].includes(status) && hasProgressPermission.value) return { label: '开始', key: 'start' };
  if (status === 'active' && hasProgressPermission.value && isOwner.value) return { label: '提交验收', key: 'submit' };
  if (status === 'pending' && sessionStore.hasPermission('task.accept')) return { label: '通过', key: 'accept' };
  return null;
});
```
注意现有测试 draft 负责人点击开始要流转。我们保证 canStart 在 draft/todo 时显示。

更多菜单：
```
const canProgress = computed(() => hasProgressPermission.value && ['active','blocked'].includes(status));
const canBlock = computed(() => hasProgressPermission.value && status === 'active');
const canCancel = computed(() => hasProgressPermission.value && ['draft','todo','active','blocked'].includes(status));
```
更多菜单始终显示当有任一项。若无项，不显示下拉。

取消：
- openCancelAction 分支：draft/todo 使用 confirmDanger；active/blocked 打开 el-dialog。但还需要计算 cancelNeedsReason。`const cancelNeedsReason = computed(() => ['active','blocked'].includes(task.value?.status ?? ''));`
- 若草稿/未开始，`const ok = await confirmDanger(...)`，如果 ok 调用 transitionTask cancelled with reason 自动。失败处理。
- 若 active/blocked，设置 cancelModalVisible true。

更新进度对话框：使用 progressValue ref，打开时设置当前值。保存调用 updateProgressApi then ElMessage.success；失败 ElMessage.error。关闭后 reset。

阻塞对话框类似。

`onMainAction`: start -> runAction 开始；submit -> runAction submitForAcceptance；accept -> runAction transitionTask accepted。
在 runAction 中成功 message: 按 action key，可传参数。

`runAction(action: () => Promise<unknown>, successText = '操作成功')`。内部提交状态，try await action(); ElMessage.success(successText)。catch ElMessage.error(messageOf cause)。finally submitting false, reload。

`messageOf(cause: unknown): string` 同前。

load 函数更新：loading 等。最后加载 ownerOptions 和 extra 并行。

onMounted:
```
void load();
void loadExtra();
void loadOwnerOptionsData();
```
但 load 内部可能调用 loadEvidence。所以不用链式 then。注意 load 本身 async，会加载 evidence。extra/ownerOptions 并行。

Template 结构：

```
<section class="task-detail">
  <el-skeleton v-if="loading" :rows="8" animated />
  <el-result v-else-if="notFound" icon="warning" title="任务不存在" />
  <el-result v-else-if="error" icon="error" :title="error">
    <template #extra><el-button type="primary" @click="load">重试</el-button></template>
  </el-result>

  <template v-else-if="task">
    <div class="td-topbar">
      <div class="td-topbar-id">
        <span class="td-dot" :data-status="task.status"></span>
        <span class="td-no">{{ task.taskNo }}</span>
        <el-tag size="small" :type="statusTagType(task.status)" data-test="task-status">{{ statusText(task.status) }}</el-tag>
      </div>
      <div class="td-topbar-actions">
        <el-button v-if="mainAction" type="primary" size="small" :loading="submitting" @click="onMainAction">
          {{ mainAction.label }}
        </el-button>
        <el-dropdown v-if="hasMoreActions" trigger="click" @command="handleCommand">
          <el-button size="small" :icon="MoreFilled">更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item v-if="canProgress" command="progress">更新进度</el-dropdown-item>
              <el-dropdown-item v-if="canBlock" command="block">标记阻塞</el-dropdown-item>
              <el-dropdown-item v-if="canCancel" command="cancel" divided>取消任务</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <div class="td-layout">
      <div class="td-main">
        <!-- 标题编辑 -->
        <div v-if="editingTitle" class="td-title-edit">
          <el-input v-model="titleValue" size="small" maxlength="200" @keyup.enter="saveTitleEdit" @keyup.esc="cancelTitleEdit" />
          <el-button size="small" type="primary" :loading="titleSaving" @click="saveTitleEdit">保存标题</el-button>
          <el-button size="small" @click="cancelTitleEdit">取消</el-button>
        </div>
        <h1 v-else class="td-title" :class="{ 'td-editable': canEditTask }" @click="startTitleEdit">{{ task.title }}</h1>
        <p v-if="titleError" class="task-detail-error" role="alert">{{ titleError }}</p>

        <section v-if="task.blockedReason" class="task-detail-card">
          <h2>阻塞信息</h2>
          <p>{{ task.blockedReason }}</p>
          <p v-if="task.blockedFollowUpDate" class="task-detail-muted">跟进日期：{{ task.blockedFollowUpDate }}</p>
        </section>

        <section v-if="task.dod && task.dod.length > 0" class="task-detail-card">
          <h2>DoD 验收标准</h2>
          <ul class="task-dod-list">...</ul>
        </section>

        <EvidencePanel v-if="showEvidencePanel" ... />
        <section v-else-if="showEvidenceListOnly" class="task-detail-card">
          <h2>证据与验收</h2>
          <el-empty v-if="evidence.length === 0" description="暂未提交证据" />
          <ul v-else class="evidence-list">...</ul>
        </section>
      </div>

      <aside class="td-side">
        <TaskDetailProps
          :task="task"
          :extra="extra"
          :can-edit-task="canEditTask"
          :can-edit-cycle="canEditCycle"
          :cross-month="crossMonth"
          :owner-options="ownerOptions"
          @saved="onTaskSaved"
        />
      </aside>
    </div>

    <div class="td-bottom">
      <el-button size="small" @click="router.back()">返回</el-button>
    </div>

    <!-- Dialogs -->
    <el-dialog v-model="cancelModalVisible" title="取消任务" width="420px" append-to-body>
      <p class="td-modal-text">确定取消任务「{{ task.title }}」吗？取消后任务不再执行，此操作不可撤销。</p>
      <label v-if="cancelNeedsReason" class="td-modal-field">
        <span>取消原因（选填）</span>
        <el-input v-model="cancelReason" type="textarea" :rows="3" placeholder="可填写取消原因" />
      </label>
      <p v-if="cancelError" class="task-detail-error" role="alert">{{ cancelError }}</p>
      <template #footer>
        <el-button size="small" @click="cancelModalVisible = false">返回</el-button>
        <el-button size="small" type="danger" :loading="cancelSubmitting" @click="confirmCancel">取消任务</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="progressModalVisible" title="更新进度" width="360px" append-to-body>
      <label class="td-modal-field">
        <span>当前进度（0-100）</span>
        <el-input-number v-model="progressValue" :min="0" :max="100" :step="1" step-strictly />
      </label>
      <p v-if="progressError" class="task-detail-error" role="alert">{{ progressError }}</p>
      <template #footer>
        <el-button size="small" @click="progressModalVisible = false">取消</el-button>
        <el-button size="small" type="primary" @click="confirmProgress">保存进度</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="blockModalVisible" title="阻塞任务" width="420px" append-to-body>
      <label class="td-modal-field">...</label>
      <template #footer>...</template>
    </el-dialog>
  </template>
</section>
```

注意需要导入按钮图标？主按钮不带图标。MoreFilled 已经导入。

样式 scoped 保持简洁，大部分使用 token。网格 `grid-template-columns: minmax(0, 1fr) 280px;`，media max-width 1100px 改 1fr。

### 设计 TaskDetailProps.vue

功能：接收 props，内部编辑。Props:

```
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { EditPen } from '@element-plus/icons-vue';
import { patch, ApiError } from '../../api/client';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
import type { CrossMonthSummary } from './TaskHeader.vue'; // 但导入了 type 可行？可以从该文件导入类型，但任务卡没有禁止。但 TaskHeader 在 components/tasks 下已有组件。我们不必导入类型，可以在内部定义本地类型以避免跨组件导入。但父组件已有导入，子组件可以不导入。我们可以在父组件传递 crossMonth 类型。在子组件中定义 interface CrossMonthSummary { ... } 吗？但父组件 import 用了该类型，子组件也需要。为了简单，我们定义 CrossMonthSummary 在子组件中，不导入。但父组件与子组件类型不兼容？父组件传入 computed 返回类型来自 TaskHeader 相同结构，结构兼容，TS 没问题。我们定义本地类型 `interface CrossMonthSummary { prepaid: number; currentMonthPlanDays: number; currentMonthPrepaid: number; remaining: number; }`。
```
props:
```
const props = defineProps<{
  task: TaskDetail;
  extra: { workTypeName: string; createdBy: number | null };
  canEditTask: boolean;
  canEditCycle: boolean;
  crossMonth: CrossMonthSummary | null;
  ownerOptions: TaskOwnerOption[];
}>();
```
注意 ownerLabel 不在 props，我们根据 task.ownerId 和 ownerOptions 计算。父组件也可传 ownerLabel，但子组件可自己算。由于父组件已有 ownerLabel 但未用，可以去掉，由子组件计算。我们计算 `ownerLabel = computed(() => { const option = props.ownerOptions.find(o => o.id === props.task.ownerId); return option?.displayName ?? props.task.ownerName ?? `用户 ${props.task.ownerId}`; });`

内部状态：
```
type EditField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';
const editingField = ref<EditField | null>(null);
const editValue = ref<string | number>('');
const editError = ref('');
const editSaving = ref(false);
const ownerSelectValue = ref<number | null>(null); // 针对负责人
```
但 `editValue` 可能是 string or number；对于负责人使用 ownerSelectValue。可以分开。

函数：
```
const statusText = ...; categoryText ...
const isEditable = (field: EditField): boolean => { if (field === 'owner') return props.canEditTask; if (['startDate','dueDate','planDays'].includes(field)) return props.canEditCycle; if (field === 'priority') return props.canEditTask; return false; }
function startEdit(field: EditField) { if (!isEditable(field)) return; cancelEdit(); editingField.value = field; editError.value = ''; if (field === 'owner') { ownerSelectValue.value = props.task.ownerId; } else if (field === 'planDays') { editValue.value = Number(props.task.planDays); } else if (field === 'startDate') { editValue.value = props.task.startDate ?? ''; } else if (field === 'dueDate') { editValue.value = props.task.dueDate ?? ''; } else { editValue.value = props.task.priority; } }
function cancelEdit() { editingField.value = null; editError.value = ''; }
async function saveEdit() { if (!editingField.value || editSaving.value) return; ... body; validate; editSaving true; try { await patch(`/tasks/${props.task.id}`, { body }); ElMessage.success('已保存'); editingField.value = null; emit('saved'); } catch (cause) { editError.value = messageOf(cause); ElMessage.error(editError.value); } finally { editSaving.value = false; } }
```
`messageOf` 同父组件。

模板：
```
<el-card class="td-props-card" shadow="never">
  <template #header>
    <div class="td-props-header">
      <span>属性</span>
      <span v-if="canEditTask || canEditCycle" class="td-props-hint">可点击编辑</span>
    </div>
  </template>

  <div class="td-prop-row">
    <span class="td-prop-label">状态</span>
    <span class="td-prop-value">...</span>
  </div>

  <div class="td-prop-row" :class="{ 'td-prop-editable': isEditable('owner') }" @click="isEditable('owner') && startEdit('owner')">
    <span class="td-prop-label">负责人</span>
    <div v-if="editingField === 'owner'" class="td-prop-edit" @click.stop>
      <el-select v-model="ownerSelectValue" size="small" filterable placeholder="选择负责人" @change="saveEdit" @keydown.esc="cancelEdit">
        <el-option v-for="option in ownerOptions" :key="option.id" :label="option.displayName" :value="option.id" />
      </el-select>
    </div>
    <div v-else class="td-prop-value">
      {{ ownerLabel }}
      <el-icon v-if="isEditable('owner')" class="td-edit-icon" data-test="edit-icon"><EditPen /></el-icon>
    </div>
  </div>

  <!-- 优先级 -->
  ...
  <!-- 日期/人天/工作类型/固定积分/进度/跨月 -->
</el-card>
```
需要 data-test 供测试：可编辑行值添加 data-test 属性，如 `data-test="prop-priority"`。

编辑行中图标 `class="tde-edit-icon"`。测试检查 `.edit-icon`。

对于保存：`el-select` 使用 `@change="saveEdit"`。优先级选择后会自动保存。人天和日期也用 change 保存。但计划人天 `el-input-number` 的 change 事件会触发。`@keydown.esc` 支持。
需要 `@blur` 也保存？可选。用 change 足够。

Owner 编辑是需要点选，保存 owner_id。管理者决定保存走 patch。

验证：优先级别只允许 P0-P3，由 el-select 限制。计划人天必须 >0：我们限制 min 0.5，不会出现 <=0。日期格式 value-format 保证正确。

### 测试文件 TaskDetailView.spec.ts

需要修改。我们尽可能复用现有结构。

在新测试文件顶部：
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import TaskDetailView from './TaskDetailView.vue';
import TaskDetailProps from '../components/tasks/TaskDetailProps.vue';
import { useSessionStore } from '../stores/session';
import { getTaskDetail, transitionTask, listOwnerOptions, updateProgress, submitForAcceptance } from '../api/tasks';
import { getEvidence, submitEvidence } from '../api/evidence';
import type { TaskDetail, TaskOwnerOption } from '../api/tasks';
import { patch } from '../api/client';
import type { Evidence } from '../api/evidence';
import { confirmDanger } from '../utils/confirm';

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
vi.mock('../api/evidence', () => ({ getEvidence: vi.fn(), submitEvidence: vi.fn(), updateEvidence: vi.fn() }));
vi.mock('../api/client', () => ({
  ApiError: class ApiError extends Error { code: string; status: number; details?: Record<string, unknown>; requestId?: string; constructor(params: { code: string; message: string; status: number; details?: Record<string, unknown>; requestId?: string; }) { super(params.message); this.name = 'ApiError'; this.code = params.code; this.status = params.status; this.details = params.details; this.requestId = params.requestId; } },
  get: vi.fn(),
  patch: vi.fn(),
}));
vi.mock('../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }));
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' } }),
  useRouter: () => ({ back: vi.fn() }),
}));
```
但 ApiError class 中的 details 等 maybe optional.

`makeTask/makeEvidence` 沿用。

`makeOwnerOption`: 返回数组。

`mountView`:
```
function mountView(task: TaskDetail, permissions: string[], userId = 1) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.$patch({ user: {...}, roles: [], permissions, scopes: {} });
  const wrapper = mount(TaskDetailView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        EvidencePanel: {
          props: ['taskId','evidence','canSubmit'],
          emits: ['submitted'],
          template: `<div class="evidence-panel-stub"><textarea class="el-textarea__inner" data-test="evidence-textarea"></textarea><button class="el-button" data-test="submit-evidence" @click="$emit('submitted')">提交证据</button><span v-if="canSubmit">可提交</span></div>`,
        },
        Teleport: true,
      },
    },
  });
  return wrapper;
}
```
但我们想真实 TaskDetailProps 渲染，所以不能 stub。但模板中 `<TaskDetailProps>` 真实使用。我们可以不 stub。

但 EvidencePanel 需要被 stub，因为我们要检查 textarea 等。但现有测试需要与 EvidencePanel 交互（输入文本和点击提交）。我们 stub 一个模拟的按钮和 textarea。但原 EvidencePanel 内部提交逻辑会调用 submitEvidence？如果 stub，我们就不能测试真实的提交调用。但原有用例「active 负责人可提交证据，提交后重新加载记录」要求点击提交按钮后 getEvidence 重新调用并且状态变化。如果我们 stub 提交按钮，完全手动控制，不能覆盖页面调用 submitEvidence？原测试是页面通过 EvidencePanel 子组件 emit submitted，然后页面调用 onEvidenceSubmitted 函数，该函数只调 load，并不直接调用 submitEvidence。实际 submitEvidence 是 EvidencePanel 内部调用。所以如果 stub EvidencePanel，我们就看不到 submitEvidence 被调用，无法满足原测试。因此我们需要不 stub EvidencePanel，保留真实组件，但需要确保其渲染 textarea。原有测试中真实 EvidencePanel 被渲染并可用。所以不 stub。但 EvidencePanel 内部可能导入 Base 组件，测试时可能需要一些 mock？旧测试没 stub，应该没问题。我们不 stub EvidencePanel。但我们要处理 RouterLink，Base 组件可能用到 API？不会。所以保留。

但 teleport？我们也许不需要 stub Teleport。ElementPlus el-dialog 有 teleport 到 body，我们用 attachTo body 也行。但多个 el-dialog 初始不可见。我们可在 global.stubs 中设置 Teleport: true 让内容原地渲染。但这可能影响 dialog？Element Plus 组件内部 Teleport 被 stub 后，dialog 内容可能渲染在 wrapper 内，方便测试。我们选择 `Teleport: true`。需要 import Teleport? 用字符串 key。

但 `Teleport: true` 会渲染 slot 内容在 teleport 位置，但可能丢失 body 查找。没关系，我们查询 wrapper 即可。但 el-dialog 默认有 `append-to-body`，我们模板添加了 append-to-body。如果 Teleport stub，append-to-body 无效。也可以。

我们设置 `global.stubs: { Teleport: true }`。但 Vue Test Utils 对 Teleport 内建 stub 需要 `global.stubs: { teleport: true }`（小写？组件名是 Teleport？实际上 stubs 可以用 `Teleport: true` 或 `teleport: true`。用 `Teleport: true`。

但不用 stubbing Element Plus 组件，插件已挂载，会渲染真实。

在 mount 后，beforeEach 中设置 mock 返回值：
```
vi.mock... 
beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  vi.mocked(getTaskDetail).mockResolvedValue(makeTask());
  vi.mocked(transitionTask).mockResolvedValue(makeTask({ status: 'active' }));
  vi.mocked(getEvidence).mockResolvedValue([]);
  vi.mocked(submitEvidence).mockResolvedValue(makeEvidence());
  vi.mocked(listOwnerOptions).mockResolvedValue([{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }]);
  vi.mocked(patch).mockResolvedValue({});
  vi.mocked(confirmDanger).mockResolvedValue(true);
});
```
但 `patch` 是 from api/client mock，需要类型；我们可以在 beforeEach 中 vi.mocked(patch).mockResolvedValue({})。但 patch 在 client mock 中定义是 vi.fn()。`vi.mocked` 可能无法推断。可以 `(patch as Mock).mockResolvedValue({})` 或使用 `vi.mocked(patch).mockResolvedValue({})` 如果类型是 MockedFunction。应该可以。

现有测试中的初始 `getEvidence` mock 是 `vi.mocked(getEvidence).mockResolvedValue([])`。其余可以。

已有 6 个用例维持名字，选择器更新：
- 查找开始按钮：`wrapper.findAll('button').find(item => item.text().includes('开始'))` 因为 el-button 文本可能周围有空格。用 includes。
- active textarea: `wrapper.find('textarea')`，el-input textarea 会渲染 `textarea.el-textarea__inner`。原有 EvidencePanel 中可能用 Base 组件 textarea 类还是 `textarea`。我们统一找 `wrapper.find('textarea')`。原测试中 `wrapper.find('textarea')` 仍有效。但规格要求更新为 `.el-textarea__inner`。我们更新。
- 提交按钮查找：`wrapper.findAll('button').find(item => item.text().includes('提交证据'))`。

原用例 `active 负责人可提交证据...` 中禁用条件：提交按钮 disabled 属性来自 EvidencePanel 内部计算。我们模板有 `:can-submit="canSubmitEvidence"`。如果 EvidencePanel 内部根据 canSubmit 给按钮 disabled，那么测试中先设置 textarea 49 字，此时 canSubmit false，按钮 disabled 应该存在。需要确保这样。如果 EvidencePanel 不根据 canSubmit 禁用，但现有测试会通过，因为它之前也这样。我们保留。

新增测试：

describe('task detail inline edit', () => {
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.create'], 1);
    await flushPromises();

    // 点击优先级编辑行
    const priorityRow = wrapper.find('[data-test="prop-priority"]');
    expect(priorityRow.exists()).toBe(true);
    await priorityRow.trigger('click');
    await flushPromises();

    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);

    // 模拟选择 P0
    select.vm.$emit('update:modelValue', 'P0');
    select.vm.$emit('change', 'P0');
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', { body: { priority: 'P0' } });
    expect(ElMessage.success).toHaveBeenCalledWith('已保存');
  });

  但 `ElMessage.success` 是 spy? 我们需要在 beforeEach 中 spy。
```
const successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => {});
const errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => {});
```
需要在测试文件中 top after import ElMessage. 但 spy 需要清理。在 beforeEach 中 `successSpy.mockClear()`。也要返回。简单在 describe 前定义。

注意 `vi.spyOn(ElMessage, 'success')` 如果 ElMessage 对象方法已经存在，OK。但 ElementPlus 插件导入时创建了 ElMessage，没问题。

第二个用例：
```
it('进行中任务不出现编辑图标', async () => {
  const wrapper = mountView(makeTask({ status: 'active' }), [], 1);
  await flushPromises();
  expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
  expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
  expect(wrapper.findComponent({ name: 'ElDatePicker' }).exists()).toBe(false);
  expect(wrapper.findComponent({ name: 'ElInputNumber' }).exists()).toBe(false);
});
```
但 TaskDetailProps 中可编辑行仅在 hover 显示图标，用 v-if isEditable。进行中 canEditTask false, canEditCycle false，所以无图标，无编辑组件。所以通过。

第三个用例：
```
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
  // confirmDanger mock resolves true
  await flushPromises();
  expect(vi.mocked(transitionTask)).toHaveBeenCalledWith('9', 'cancelled', '草稿或未开始任务取消');
  expect(wrapper.findComponent({ name: 'ElDialog' }).exists()).toBe(false); // 或者没有 dialog? 可能有些 dialog 存在但隐藏。可以检查没有以 cancelModalVisible 打开的 dialog? 简单：由于 confirmDanger 为 true，不会打开 active/blocked 对话框。但更新进度/阻塞对话框初始关闭。检查文本中 '取消原因' 不存在。
});
```
但触发 `dropdown.vm.$emit('command','cancel')` 调用 handleCommand，进而 onCancelTask。若 draft 则 confirmDanger，然后调用 transitionTask。需要 confirmDanger mock 返回 true。已经设置。注意 transitionTask mock 返回 makeTask({status:'active'})，不会失败。
需要 `flushPromises` 多次。

第四个用例：
```
it('页面不再调用 window.prompt/confirm/alert', async () => {
  const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
  const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => true);
  const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
  const wrapper = mountView(makeTask({ status: 'draft' }), ['task.progress'], 1);
  await flushPromises();

  // 触发开始按钮
  const startButton = wrapper.findAll('button').find(item => item.text().includes('开始'));
  await startButton?.trigger('click');
  await flushPromises();

  // 触发取消菜单
  const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
  if (dropdown.exists()) {
    dropdown.vm.$emit('command', 'cancel');
    await flushPromises();
  }

  expect(promptSpy).not.toHaveBeenCalled();
  expect(confirmSpy).not.toHaveBeenCalled();
  expect(alertSpy).not.toHaveBeenCalled();
});
```
注意开始按钮在点击后可能 pending 中状态，但无妨。

但 window.prompt 等可能在 jsdom 中不可写？spyOn 应该可以。

现在 TaskDetailProps.spec.ts 单独测试子组件。我们需要导入组件和 ElementPlus。测试：
- 渲染属性值。
- 草稿点击优先级可编辑，patch调用。
- 进行中无编辑图标。
可写简单 2-3 个。但新增需求不强制。为了符合任务卡包，我们可以写 3 个测试。

创建 TaskDetailProps.spec:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailProps from './TaskDetailProps.vue';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
import { patch } from '../../api/client';

vi.mock('../../api/client', () => ({
  ApiError: class ApiError extends Error {...},
  patch: vi.fn(),
  get: vi.fn(),
}));

const makeTask = ...
const makeOwnerOptions = ...

function mountProps(overrides: Partial<TaskDetail> = {}, props = {}) { ... }
beforeEach(() => { vi.clearAllMocks(); vi.mocked(patch).mockResolvedValue({}); vi.spyOn(ElMessage, 'success').mockImplementation(() => {}); vi.spyOn(ElMessage, 'error').mockImplementation(() => {}); });
...
```
测试用例：草稿可编辑优先级并调用 patch。进行中不可编辑。

由于时间有限，我们实现合理测试。

注意：TaskDetailProps 内部 patch 调用 `/tasks/${props.task.id}`。任务 id 是 number，模板字符串可以。

还需要确保在子组件中如果 saveEdit 被调用但 editingField null 会 return，不会 patch。测试中我们 emit change 保证进入。但 `el-select` change 后组件 editValue 更新，然后 saveEdit 读取。我们通过组件 v-model 更新 editValue。在测试中 `select.vm.$emit('update:modelValue', 'P0')` 更新了子组件，然后 `change` 触发保存。这样 OK。

现在，我们还需要处理父组件 `loadOwnerOptionsData` 调用 listOwnerOptions，如果 mock 返回 [] 则 ownerOptions 空，负责人回退到 task.ownerName。OK。

现有测试中 mock `listOwnerOptions` 未设置默认，会在 beforeEach 设置返回吗？我们需要确保设置。旧测试没有设置 listOwnerOptions，但 loadOwnerNames 调用 listOwnerOptions。旧测试中因为 listOwnerOptions 是 vi.fn 但未 mockResolvedValue，返回 undefined，然后 for...of undefined 会 throw，被 catch 捕获，所以 ownerNames 为空，ownerLabel 回退 task.ownerName。我们希望测试通过。所以可以不设置。但为了稳定，建议设置。

现在我们需要写文件内容，确保 TypeScript 无 any，无 v-html，无 window 弹窗，CSS 变量等等。

注意：TaskDetailView 中不再使用 actionError，父组件顶部错误横幅删除，操作失败用 ElMessage.error。但 load 错误保留 el-result。

### 细节实现：父组件 `statusTagType` 映射到 Element Plus tag type。状态：「draft」info, 「todo」info, 「active」success, 「blocked」danger, 「pending」warning, 「accepted」success/primary, 「rejected」danger, 「cancelled」info。使用 el-tag `type` 属性可接受 'success'|'warning'|'info'|'primary'|'danger'。Element Plus tag 支持 primary? 新版支持 `primary`。也可以用自定义类。写一个函数。

### 关于 `confirmDanger` 和 `confirmAction` 导入路径：
`import { confirmDanger } from '../utils/confirm';` 但是测试 mock 路径是 `'../utils/confirm'`。OK。

### 关于 `router.back()` 保留。

### 关于 CSS：全部使用 `var(--...)`，不硬编码颜色。状态点可以用 CSS 变量状态色。Element Plus 组件自身有自己的颜色，不算硬编码。我们自己的样式使用变量。卡片 shadow never 不写 box-shadow 或将 shadow 设为 none。使用 `box-shadow: none`。

### 关于 `App.vue main.ts` 布局，我们不用考虑。

现在产出文件。文件内容较长，但必须完整。

由于输出必须符合格式，我们提供 JSON 和 4 个 FILE 块。需要小心代码正确。

让我们开始编写 TaskDetailView.vue 完整内容。

注意：父组件中的 `ownerOptions` 加载后传给子组件，但子组件内部也可以自行加载？我们决定父组件加载后传 props。在 onMounted 同时调用 loadOwnerOptionsData。

在父组件中，`TaskExtra` 接口定义。

由于需要计算 `hasMoreActions` 根据 canProgress/canBlock/canCancel 的或，可能 computed。

`handleCommand(command: string) { if (command === 'progress') onUpdateProgress(); else if (command === 'block') onBlockTask(); else if (command === 'cancel') onCancelTask(); }`

`onMainAction` 根据 mainAction.key switch。需要注意 submitting 状态：`runAction` 会设置 submitting。主按钮是 loading 绑定了 submitting。

`runAction`:
```
async function runAction(action: () => Promise<unknown>, successText: string): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  try {
    await action();
    ElMessage.success(successText);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
  await load();
}
```
这会在成功/失败后重新加载。原 runAction 也 load，没有区分。这样操作成功后 load 会刷新，证据也会加载。如果操作是提交证据，EvidencePanel 内部调用自己的 API 并 emit submitted，父组件 onEvidenceSubmitted 调用 load。我们的 runAction 使用于状态操作。

对于取消对话框、进度、阻塞：

`confirmCancel`:
```
async function confirmCancel(): Promise<void> {
  const current = task.value;
  if (!current || cancelSubmitting.value) return;
  const reason = cancelReason.value.trim() || (cancelNeedsReason.value ? '任务取消（未填写原因）' : '草稿或未开始任务取消');
  cancelSubmitting.value = true;
  cancelError.value = '';
  try {
    await transitionTask(String(current.id), 'cancelled', reason);
    cancelModalVisible.value = false;
    ElMessage.success('任务已取消');
  } catch (cause) {
    const msg = messageOf(cause);
    cancelError.value = msg;
    ElMessage.error(msg);
  } finally {
    cancelSubmitting.value = false;
  }
  if (!cancelSubmitting.value) await load();
}
```
但 load 应在成功失败都执行? 失败时不需要? 可以成功再 load；失败时可能任务状态未变化，不用 reload。我们采用：若成功关闭并 reload；失败不关。在 catch 中保持打开。finally 不 load。改为成功时关闭并 await load，失败显示错误。

类似 progress 和 block。

`openProgressModal` 设置 progressValue 为 number。progressValue ref<number>。

`confirmProgress` 将 modal 关闭然后 runAction。但需要在 runAction 前 validation。

`confirmBlock` 验证后关闭并 runAction。

主按钮开始/提交/接受：

```
const mainAction = computed<{ label: string; key: 'start' | 'submit' | 'accept' } | null>(() => { ... });

function onMainAction(): void {
  if (!mainAction.value) return;
  const key = mainAction.value.key;
  if (key === 'start') {
    void runAction(async () => {
      const current = task.value;
      if (!current) return;
      if (current.status === 'draft') {
        await transitionTask(String(current.id), 'todo');
        await transitionTask(String(current.id), 'active');
      } else if (current.status === 'todo') {
        await transitionTask(String(current.id), 'active');
      }
    }, '已开始');
  } else if (key === 'submit') {
    void runAction(() => submitForAcceptance(String(task.value!.id)), '已提交验收');
  } else {
    void runAction(() => transitionTask(String(task.value!.id), 'accepted'), '已通过');
  }
}
```
注意 task.value! 断言，但任务卡要求不用大范围断言。但可接受局部非空？我们可以用 if (!task.value) return。

`onEvidenceSubmitted`:
```
async function onEvidenceSubmitted(): Promise<void> {
  await load();
}
```

现在 `load` 函数更新：

```
async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try { task.value = await getTaskDetail(String(route.params.id ?? '')); }
  catch (cause) { ... }
  finally { loading.value = false; }
  if (task.value && showEvidenceSection.value) await loadEvidence();
}
```

在 catch 中处理 404/403/其他。

`loadExtra` 保持，但 `loadExtra` 中 `get` 来自 client 已 mock。在真正的代码中 get 存在。catch 不处理。

`loadOwnerOptionsData` 更新。

`onMounted(() => { void load(); void loadExtra(); void loadOwnerOptionsData(); })`

注意 loadEvidence 内部 `if (!task.value || !showEvidenceSection.value) return;` 需要能读取最新 task。OK.

标题编辑：
```
const editingTitle = ref(false);
const titleValue = ref('');
const titleError = ref('');
const titleSaving = ref(false);
function startTitleEdit() { if (!canEditTask.value || !task.value) return; editingTitle.value = true; titleValue.value = task.value.title; titleError.value = ''; }
function cancelTitleEdit() { editingTitle.value = false; titleError.value = ''; }
async function saveTitleEdit(): Promise<void> {
  const current = task.value;
  if (!current || !editingTitle.value || titleSaving.value) return;
  const value = titleValue.value.trim();
  if (!value) { titleError.value = '标题不能为空'; return; }
  titleSaving.value = true; titleError.value = '';
  try { await patch(`/tasks/${current.id}`, { body: { title: value } }); editingTitle.value = false; ElMessage.success('已保存'); await load(); await loadExtra(); }
  catch (cause) { const msg = messageOf(cause); titleError.value = msg; ElMessage.error(msg); }
  finally { titleSaving.value = false; }
}
```
注意：如果 load 需要，会再次加载。

标题行可点击当 canEditTask true。添加 @click 和 :title。

现在模板中 TaskDetailProps 需要传递 `:owner-options="ownerOptions"`，不需要传 ownerLabel。

弹窗中进度值使用 el-input-number v-model:modelValue，值类型 number。`progressValue` ref<number>，初始设置 `task.value?.progress ?? 0`。

`cancelReason` ref('')。

现在样式尽量短。CSS 选择器加上类。

我们将输出文件内容。为避免错误，每个文件仔细。

### TaskDetailView.vue 文件草稿

需要 import `CrossMonthSummary` 类型但可能无法导入，因为 TaskHeader.vue 导出了 interface，我们可以 `import type { CrossMonthSummary } from '../components/tasks/TaskHeader.vue';` 但 TaskDetailProps 也会用到，子组件可以自己定义。父组件引用该类型。

在 script 中，我们需要 `import { computed, onMounted, ref } from 'vue';`，`import { useRoute, useRouter } from 'vue-router';`，`import { ElMessage } from 'element-plus';`，`import { MoreFilled } from '@element-plus/icons-vue';` 图标。主按钮不需要图标。更多按钮使用 :icon。

注意：父组件中不导入 EditPen，那是子组件。

确认：`submitForAcceptance` 从 api/tasks import。

`type TaskOwnerOption` 需要导入。

`EvidencePanel` 导入路径 `'../components/tasks/EvidencePanel.vue'`。

`TaskDetailProps` 导入路径 `'../components/tasks/TaskDetailProps.vue'`。

`confirmDanger` 导入 `'../utils/confirm'`。

`ApiError, get, patch` 从 `'../api/client'`。

`getEvidence` from `'../api/evidence'`。

### TaskDetailProps.vue 文件草稿

需要导入 `computed, ref` from vue; `ElMessage` from element-plus; `EditPen` from '@element-plus/icons-vue'; `patch, ApiError` from '../../api/client'; `TaskDetail, TaskOwnerOption` from '../../api/tasks'; 定义本地 CrossMonthSummary。

在模板中，`el-card shadow="never"`。每一行使用 div。需要为编辑图标统一 class `edit-icon` 和 data-test。

注意：do not use any.

在 `saveEdit` 中 body 构建：
```
const body: Record<string, unknown> = {};
if (field === 'priority') { body.priority = String(editValue.value); }
else if (field === 'startDate') { body.start_date = String(editValue.value); }
else if (field === 'dueDate') { body.due_date = String(editValue.value); }
else if (field === 'planDays') { const days = Number(editValue.value); if (!Number.isFinite(days) || days <= 0) { editError.value = '计划人天需大于 0'; return; } body.plan_days = days; }
else if (field === 'owner') { if (ownerSelectValue.value == null) { editError.value = '请选择负责人'; return; } body.owner_id = ownerSelectValue.value; }
```
`editValue` 是 `string | number`，对于日期 String 没问题。

`messageOf`:
```
function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '保存失败，请稍后重试';
}
```
注意 ApiError 构造，instanceof 在 mock 中需要正确的 class 原型。我们 define class correctly.

保存后 `emit('saved')`。

`isEditable(field)` 需要返回 boolean。负责人：如果 ownerOptions.length > 0 且 canEditTask。但负责人编辑条件有 task.create 权限且任务草稿/未开始。canEditTask 已经满足。多一个 ownerOptions 非空可选。如果没有选项，无法选择。但我们仍然可以显示编辑图标？如果 ownerOptions 空，点击后 el-select 空，无法选。所以最好 isEditable('owner') = props.canEditTask && props.ownerOptions.length > 0。否则只读。这符合回退。

`startEdit` 中设置 ownerSelectValue = props.task.ownerId for owner。

`editValue` 是 ref<string | number>，对计划人天 number；日期 string；优先级 string。

`el-date-picker` 需要 `value-format="YYYY-MM-DD"`，使用 `v-model="editValue"` 但 editValue 可能 number，类型不匹配？date-picker modelValue 是 string。我们用 `:model-value="String(editValue)"` 和 `@update:model-value="editValue = $event"` 或直接 `v-model="editValue"` 因为初始是 string。但 `editValue` 类型 union，Vue 可能 ok。使用 `v-model="editValue as string"` 不行。我们用单独 refs？太复杂。可以用 `v-model="editValue"`，TypeScript 不会报错？Vue 模板类型较宽松。可以。

但 `el-input-number v-model="editValue"` 时 editValue 类型 number 没问题，但模板 if 判断分支。

我们可以在模板中为日期使用 `v-model="editValue"`，保存时 `String(editValue.value)`。

优先级选择使用 `v-model="editValue"` 字符串。

`ownerSelectValue` 单独 number ref。

现在测试选择 `select.vm.$emit('update:modelValue', 'P0')` 会更新 `editValue` 吗？因为父组件（TaskDetailProps）对 el-select 使用了 v-model="editValue"；当测试发出 update:modelValue，Vue 会更新 editValue。OK。

### TaskDetailView.spec.ts 文件草稿

需要确保 `vi.mock` 顺序正确。Import 顺序：先 mock 再导入被测组件？Vitest hoisting 应该可以。但最好在文件顶部先 `vi.mock`，然后 import 被测模块。我们采用先 mock，再 import。

不过我们需要导入 `patch` from '../api/client' 但 mock 了；没关系。

还要导入 `ElMessage` after vi.mock? 不要 mock element-plus。我们只 spy，不 mock。

注意：`vi.mock('../utils/confirm', ...)` 放在 import confirmDanger 之前。

代码中将 `confirmDanger` 作为 mock，`vi.mocked(confirmDanger)` 使用。

`element-plus` 导入 default ElementPlus 和 named ElMessage。此导入不会被 mock。

现在编写。

确保 `flushPromises` 导入。

在测试文件中，全局 `let successSpy`, `errorSpy`。

```
const successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => {});
const errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => {});
```
需要在 `beforeEach` 中 `successSpy.mockClear(); errorSpy.mockClear();`

但 `vi.spyOn(ElMessage, 'success')` 必须在导入 ElMessage 后执行。可以在文件顶部导入后立即执行。

现在新增用例中检查 `ElMessage.success` toHaveBeenCalledWith。

可能出现：`wrapper.findComponent({ name: 'ElSelect' })` 找到多个？我们仅一个编辑组件。OK。

在 `mountView` 中，`attachTo: document.body` 但是多个挂载会堆积 body 元素。在 `afterEach` 中清理 body。可以添加 `afterEach(() => { document.body.innerHTML = ''; })`。注意如果使用 attachTo body，之后 unmount 会移除。

但已有测试没有 afterEach。我们加入。

注意 `global.stubs: { RouterLink: ..., Teleport: true }`。但是 `Teleport: true` 可能让 el-dialog 不能正确渲染？但测试不涉及 dialog 内容，可以。如果需要测试对话框，需要用真实 Teleport 和 attach body。但我们新增用例「取消草稿走 confirmDanger」避免 dialog。旧用例不涉及对话框。所以 Teleport stub 没问题。

但是进度/阻塞对话框 el-dialog 默认 teleport，stub 后内容仍渲染在 wrapper 内，不影响。

对于 `teleport`，Vue Test Utils 支持 `Teleport: true`，它会渲染 slot。OK。

现在 TaskDetailProps.spec.ts 文件草稿。

需要导入 `TaskDetailProps` from './TaskDetailProps.vue'，`ElementPlus`，`ElMessage`，`patch`，`ApiError`? 我们只需要 mock client。测试用例可以较小。

定义 makeTask, mountProps。

测试用例：
```
describe('TaskDetailProps', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(patch).mockResolvedValue({});
    vi.spyOn(ElMessage, 'success').mockImplementation(() => {});
    vi.spyOn(ElMessage, 'error').mockImplementation(() => {});
  });

  it('渲染属性值', async () => {
    const wrapper = mountProps(makeTask({ priority: 'P2', planDays: 3, ... }));
    await flushPromises();
    expect(wrapper.text()).toContain('P2');
    expect(wrapper.text()).toContain('3 人天');
  });

  it('草稿任务编辑计划人天调用 PATCH', async () => {
    const wrapper = mountProps(makeTask({ status: 'draft', planDays: 2 }), { canEditCycle: true, canEditTask: true });
    await flushPromises();
    const row = wrapper.find('[data-test="prop-planDays"]');
    await row.trigger('click');
    await flushPromises();
    const input = wrapper.findComponent({ name: 'ElInputNumber' });
    expect(input.exists()).toBe(true);
    input.vm.$emit('update:modelValue', 3);
    input.vm.$emit('change', 3);
    await flushPromises();
    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', { body: { plan_days: 3 } });
  });

  it('进行中任务不渲染编辑图标', async () => {
    const wrapper = mountProps(makeTask({ status: 'active' }), { canEditTask: false, canEditCycle: false });
    await flushPromises();
    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
  });
});
```
但 mountProps 需要传递 props。需要定义。

父组件向子组件传 canEditTask 等。子组件 props 定义中 `canEditTask` 必选 boolean。测试中必须传。

注意 `patch` mock 的路径在子组件中为 `../../api/client`，在测试文件中 mock 时路径相对于测试文件（`apps/web/src/components/tasks/`）是 `'../../api/client'` 吗？测试文件位于 `apps/web/src/components/tasks/TaskDetailProps.spec.ts`，所以 mock 路径 `'../../api/client'` 正确。在 TaskDetailView.spec.ts 中位于 views，mock 路径 `'../api/client'` 正确。OK。

现在确保导入 `TaskOwnerOption` 类型不会出错。直接 import type。

现在我们需要写完整文件。篇幅很长，但必须输出。

由于我们输出的是整文件，我们需要逐字写。

开始写元信息 JSON：status DONE_WITH_CONCERNS？可能存在规格冲突（负责人可编辑与规格表格不一致），已按裁决。可能 concern：测试选择器依赖 Element Plus 内部，可能脆弱。But status can be DONE_WITH_CONCERNS or DONE. We'll use DONE_WITH_CONCERNS and list concerns.

文件列表：写四个路径。

现在输出 JSON 块，然后四个文件块。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TaskDetailView.vue","apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":["规格 4.4 编辑规则表格中负责人、工作类型为只读，但任务卡总管裁决③要求负责人可在草稿/未开始且 task.create 时点选编辑并保存 owner_id；本实现按裁决将负责人做成了可编辑（工作类型保持只读），与 specs/EP-03.md 该表格存在不一致。","测试新增用例依赖 Element Plus select/dropdown 内部事件，可能对 EP 版本较敏感；若审查机器 EP 行为不同可能需要微调测试触发方式。","按外框模板裁决去掉了页面内面包屑，保留任务号、状态与标题行，与 specs/EP-03.md 4.1 中的面包屑示意不完全一致。"]}
```
<<<FILE path="apps/web/src/views/TaskDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import TaskDetailProps from '../components/tasks/TaskDetailProps.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError, get, patch } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress as updateProgressApi,
  type TaskDetail,
  type TaskOwnerOption,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';
import type { CrossMonthSummary } from '../components/tasks/TaskHeader.vue';

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const submitting = ref(false);

interface TaskExtra {
  workTypeName: string;
  createdBy: number | null;
}
const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
const ownerOptions = ref<TaskOwnerOption[]>([]);

const crossMonth = computed<CrossMonthSummary | null>(() => {
  const current = task.value;
  if (!current?.isCrossMonth || !current.monthAllocs?.length) {
    return null;
  }
  const currentMonth = current.periodMonth;
  const prepaid = current.monthAllocs.reduce(
    (sum, alloc) => sum + Number(alloc.prepaidPoints),
    0,
  );
  const currentAlloc = current.monthAllocs.find(
    (alloc) => alloc.month === currentMonth,
  );
  return {
    prepaid: Math.round(prepaid * 10) / 10,
    currentMonthPlanDays: Number(currentAlloc?.planDays ?? 0),
    currentMonthPrepaid: Number(currentAlloc?.prepaidPoints ?? 0),
    remaining: Math.round((Number(current.fixedPoints) - prepaid) * 10) / 10,
  };
});

const currentUserId = computed(() => sessionStore.user?.id ?? null);
const isOwner = computed(() => {
  const current = task.value;
  return (
    current != null &&
    currentUserId.value != null &&
    current.ownerId === currentUserId.value
  );
});
const hasEvidencePermission = computed(() =>
  sessionStore.hasPermission('task.evidence'),
);
const hasProgressPermission = computed(() =>
  sessionStore.hasPermission('task.progress'),
);

const showEvidencePanel = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['active', 'blocked'].includes(current.status)
  );
});

const showEvidenceListOnly = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['pending', 'accepted', 'rejected'].includes(current.status)
  );
});

const showEvidenceSection = computed(
  () => showEvidencePanel.value || showEvidenceListOnly.value,
);

const canSubmitEvidence = computed(
  () =>
    isOwner.value &&
    hasEvidencePermission.value &&
    (task.value?.status === 'active' || task.value?.status === 'blocked'),
);

const canEditTask = computed(() => {
  const current = task.value;
  if (!current || !['draft', 'todo'].includes(current.status)) return false;
  return sessionStore.hasPermission('task.create');
});
const canEditCycle = computed(
  () => canEditTask.value && task.value?.status === 'draft',
);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};
function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted') return 'primary';
  return 'info';
}

async function loadExtra(): Promise<void> {
  try {
    const row = await get<{
      work_type_snapshot?: { name?: string } | null;
      created_by?: number | null;
    }>(`/tasks/${encodeURIComponent(String(route.params.id ?? ''))}`);
    extra.value = {
      workTypeName: row.work_type_snapshot?.name ?? '',
      createdBy: row.created_by ?? null,
    };
  } catch {
    extra.value = { workTypeName: '', createdBy: null };
  }
}

async function loadOwnerOptionsData(): Promise<void> {
  try {
    ownerOptions.value = await listOwnerOptions();
  } catch {
    ownerOptions.value = [];
  }
}

async function loadEvidence(): Promise<void> {
  if (!task.value || !showEvidenceSection.value) return;
  try {
    evidence.value = await getEvidence(String(task.value.id));
  } catch {
    evidence.value = [];
  }
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    task.value = await getTaskDetail(String(route.params.id ?? ''));
  } catch (cause) {
    task.value = null;
    evidence.value = [];
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else if (cause instanceof ApiError && cause.status === 403) {
      error.value = '没有查看该任务的权限';
    } else {
      error.value = messageOf(cause, '加载任务失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
  if (task.value && showEvidenceSection.value) {
    await loadEvidence();
  }
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function runAction(
  action: () => Promise<unknown>,
  successText = '操作成功',
): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  try {
    await action();
    ElMessage.success(successText);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
  await load();
}

const mainAction = computed<{
  label: string;
  key: 'start' | 'submit' | 'accept';
} | null>(() => {
  const current = task.value;
  if (!current) return null;
  if (
    ['draft', 'todo'].includes(current.status) &&
    hasProgressPermission.value
  ) {
    return { label: '开始', key: 'start' };
  }
  if (
    current.status === 'active' &&
    hasProgressPermission.value &&
    isOwner.value
  ) {
    return { label: '提交验收', key: 'submit' };
  }
  if (current.status === 'pending' && sessionStore.hasPermission('task.accept')) {
    return { label: '通过', key: 'accept' };
  }
  return null;
});

const canProgress = computed(
  () =>
    hasProgressPermission.value &&
    ['active', 'blocked'].includes(task.value?.status ?? ''),
);
const canBlock = computed(
  () => hasProgressPermission.value && task.value?.status === 'active',
);
const canCancel = computed(
  () =>
    hasProgressPermission.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(task.value?.status ?? ''),
);
const hasMoreActions = computed(
  () => canProgress.value || canBlock.value || canCancel.value,
);

function onMainAction(): void {
  const current = task.value;
  const action = mainAction.value;
  if (!current || !action) return;

  if (action.key === 'start') {
    void runAction(async () => {
      if (current.status === 'draft') {
        await transitionTask(String(current.id), 'todo');
        await transitionTask(String(current.id), 'active');
      } else if (current.status === 'todo') {
        await transitionTask(String(current.id), 'active');
      }
    }, '已开始');
    return;
  }

  if (action.key === 'submit') {
    void runAction(
      () => submitForAcceptance(String(current.id)),
      '已提交验收',
    );
    return;
  }

  void runAction(
    () => transitionTask(String(current.id), 'accepted'),
    '已通过',
  );
}

function handleCommand(command: string): void {
  if (command === 'progress') {
    openProgressModal();
  } else if (command === 'block') {
    openBlockModal();
  } else if (command === 'cancel') {
    openCancelTask();
  }
}

// ===== 标题行内编辑（左侧） =====
const editingTitle = ref(false);
const titleValue = ref('');
const titleError = ref('');
const titleSaving = ref(false);

function startTitleEdit(): void {
  if (!canEditTask.value || !task.value) return;
  titleValue.value = task.value.title;
  titleError.value = '';
  editingTitle.value = true;
}

function cancelTitleEdit(): void {
  editingTitle.value = false;
  titleError.value = '';
}

async function saveTitleEdit(): Promise<void> {
  const current = task.value;
  if (!current || !editingTitle.value || titleSaving.value) return;
  const value = titleValue.value.trim();
  if (!value) {
    titleError.value = '标题不能为空';
    return;
  }
  titleSaving.value = true;
  titleError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(current.id))}`, {
      body: { title: value },
    });
    editingTitle.value = false;
    ElMessage.success('已保存');
    await load();
    await loadExtra();
  } catch (cause) {
    const msg = messageOf(cause, '保存失败，请稍后重试');
    titleError.value = msg;
    ElMessage.error(msg);
  } finally {
    titleSaving.value = false;
  }
}

// ===== 取消任务 =====
const cancelModalVisible = ref(false);
const cancelReason = ref('');
const cancelError = ref('');
const cancelSubmitting = ref(false);
const cancelNeedsReason = computed(() =>
  ['active', 'blocked'].includes(task.value?.status ?? ''),
);

function openCancelTask(): void {
  if (!task.value) return;
  if (!cancelNeedsReason.value) {
    void confirmCancelDraft();
    return;
  }
  cancelReason.value = '';
  cancelError.value = '';
  cancelModalVisible.value = true;
}

async function confirmCancelDraft(): Promise<void> {
  const current = task.value;
  if (!current) return;
  const ok = await confirmDanger(
    `确定取消任务「${current.title}」吗？取消后任务不再执行，此操作不可撤销。`,
    { title: '取消任务', confirmText: '取消任务' },
  );
  if (!ok) return;
  await runAction(
    () => transitionTask(String(current.id), 'cancelled', '草稿或未开始任务取消'),
    '任务已取消',
  );
}

async function confirmCancel(): Promise<void> {
  const current = task.value;
  if (!current || cancelSubmitting.value) return;
  const reason =
    cancelReason.value.trim() || '任务取消（未填写原因）';
  cancelSubmitting.value = true;
  cancelError.value = '';
  try {
    await transitionTask(String(current.id), 'cancelled', reason);
    cancelModalVisible.value = false;
    ElMessage.success('任务已取消');
    await load();
  } catch (cause) {
    const msg = messageOf(cause, '取消失败，请稍后重试');
    cancelError.value = msg;
    ElMessage.error(msg);
  } finally {
    cancelSubmitting.value = false;
  }
}

// ===== 更新进度 =====
const progressModalVisible = ref(false);
const progressValue = ref(0);
const progressError = ref('');

function openProgressModal(): void {
  progressValue.value = Number(task.value?.progress ?? 0);
  progressError.value = '';
  progressModalVisible.value = true;
}

async function confirmProgress(): Promise<void> {
  const progress = Number(progressValue.value);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    progressError.value = '进度需为 0-100 的整数';
    return;
  }
  progressModalVisible.value = false;
  await runAction(
    () => updateProgressApi(String(task.value?.id), progress),
    '进度已保存',
  );
}

// ===== 标记阻塞 =====
const blockModalVisible = ref(false);
const blockReason = ref('');
const blockFollowUp = ref('');
const blockError = ref('');

function openBlockModal(): void {
  blockReason.value = '';
  blockFollowUp.value = '';
  blockError.value = '';
  blockModalVisible.value = true;
}

async function confirmBlock(): Promise<void> {
  if (!blockReason.value.trim()) {
    blockError.value = '请填写阻塞原因';
    return;
  }
  if (!blockFollowUp.value) {
    blockError.value = '请选择跟进日期';
    return;
  }
  blockModalVisible.value = false;
  await runAction(
    () =>
      blockTaskApi(
        String(task.value?.id),
        blockReason.value.trim(),
        blockFollowUp.value,
      ),
    '任务已阻塞',
  );
}

async function onEvidenceSubmitted(): Promise<void> {
  await load();
}

function onTaskSaved(): void {
  void load();
  void loadExtra();
}

onMounted(() => {
  void load();
  void loadExtra();
  void loadOwnerOptionsData();
});
</script>

<template>
  <section class="task-detail">
    <el-skeleton v-if="loading" :rows="8" animated />

    <el-result
      v-else-if="notFound"
      icon="warning"
      title="任务不存在"
    />

    <el-result v-else-if="error" icon="error" :title="error">
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <template v-else-if="task">
      <div class="td-topbar">
        <div class="td-topbar-id">
          <span class="td-dot" :data-status="task.status" aria-hidden="true"></span>
          <span class="td-no">{{ task.taskNo }}</span>
          <el-tag
            size="small"
            :type="statusTagType(task.status)"
            data-test="task-status"
          >
            {{ statusText(task.status) }}
          </el-tag>
        </div>

        <div class="td-topbar-actions">
          <el-button
            v-if="mainAction"
            type="primary"
            size="small"
            :loading="submitting"
            @click="onMainAction"
          >
            {{ mainAction.label }}
          </el-button>

          <el-dropdown
            v-if="hasMoreActions"
            trigger="click"
            @command="handleCommand"
          >
            <el-button size="small" :icon="MoreFilled">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="canProgress" command="progress">
                  更新进度
                </el-dropdown-item>
                <el-dropdown-item v-if="canBlock" command="block">
                  标记阻塞
                </el-dropdown-item>
                <el-dropdown-item v-if="canCancel" command="cancel" divided>
                  <span class="td-danger-item">取消任务</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div class="td-layout">
        <div class="td-main">
          <div v-if="editingTitle" class="td-title-edit">
            <el-input
              v-model="titleValue"
              size="small"
              maxlength="200"
              aria-label="任务标题"
              @keyup.enter="saveTitleEdit"
              @keyup.esc="cancelTitleEdit"
            />
            <el-button
              size="small"
              type="primary"
              :loading="titleSaving"
              @click="saveTitleEdit"
            >
              保存标题
            </el-button>
            <el-button size="small" @click="cancelTitleEdit">取消</el-button>
          </div>

          <h1
            v-else
            class="td-title"
            :class="{ 'td-editable': canEditTask }"
            :title="canEditTask ? '点击修改标题' : undefined"
            @click="startTitleEdit"
          >
            {{ task.title }}
          </h1>

          <p v-if="titleError" class="task-detail-error" role="alert">{{ titleError }}</p>

          <section v-if="task.blockedReason" class="task-detail-card">
            <h2>阻塞信息</h2>
            <p>{{ task.blockedReason }}</p>
            <p v-if="task.blockedFollowUpDate" class="task-detail-muted">
              跟进日期：{{ task.blockedFollowUpDate }}
            </p>
          </section>

          <section v-if="task.dod && task.dod.length > 0" class="task-detail-card">
            <h2>DoD 验收标准</h2>
            <ul class="task-dod-list">
              <li v-for="(item, index) in task.dod" :key="index">
                <strong>{{ item.name }}</strong>
                <p>验收标准：{{ item.criteria }}</p>
                <p class="task-detail-muted">证据要求：{{ item.evidence }}</p>
              </li>
            </ul>
          </section>

          <EvidencePanel
            v-if="showEvidencePanel"
            :task-id="String(task.id)"
            :evidence="evidence"
            :can-submit="canSubmitEvidence"
            @submitted="onEvidenceSubmitted"
          />

          <section v-else-if="showEvidenceListOnly" class="task-detail-card">
            <h2>证据与验收</h2>
            <el-empty v-if="evidence.length === 0" description="暂未提交证据" />
            <ul v-else class="evidence-list">
              <li v-for="item in evidence" :key="item.id">
                <div class="evidence-version">
                  V{{ item.version }}
                  <span v-if="item.isLate" class="evidence-late">迟交</span>
                </div>
                <p class="evidence-time">{{ item.submittedAt }}</p>
                <p class="evidence-text">{{ item.text }}</p>
              </li>
            </ul>
          </section>
        </div>

        <aside class="td-side" aria-label="任务属性">
          <TaskDetailProps
            :task="task"
            :extra="extra"
            :can-edit-task="canEditTask"
            :can-edit-cycle="canEditCycle"
            :cross-month="crossMonth"
            :owner-options="ownerOptions"
            @saved="onTaskSaved"
          />
        </aside>
      </div>

      <div class="td-bottom">
        <el-button size="small" @click="router.back()">返回</el-button>
      </div>

      <el-dialog
        v-model="cancelModalVisible"
        title="取消任务"
        width="420px"
        append-to-body
      >
        <p class="td-modal-text">
          确定取消任务「{{ task.title }}」吗？取消后任务不再执行，此操作不可撤销。
        </p>
        <label v-if="cancelNeedsReason" class="td-modal-field">
          <span>取消原因（选填）</span>
          <el-input
            v-model="cancelReason"
            type="textarea"
            :rows="3"
            placeholder="可填写取消原因"
          />
        </label>
        <p v-if="cancelError" class="task-detail-error" role="alert">{{ cancelError }}</p>
        <template #footer>
          <el-button size="small" @click="cancelModalVisible = false">返回</el-button>
          <el-button
            size="small"
            type="danger"
            :loading="cancelSubmitting"
            @click="confirmCancel"
          >
            取消任务
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="progressModalVisible"
        title="更新进度"
        width="360px"
        append-to-body
      >
        <label class="td-modal-field">
          <span>当前进度（0-100）</span>
          <el-input-number
            v-model="progressValue"
            :min="0"
            :max="100"
            :step="1"
            step-strictly
          />
        </label>
        <p v-if="progressError" class="task-detail-error" role="alert">{{ progressError }}</p>
        <template #footer>
          <el-button size="small" @click="progressModalVisible = false">取消</el-button>
          <el-button size="small" type="primary" @click="confirmProgress">保存进度</el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="blockModalVisible"
        title="阻塞任务"
        width="420px"
        append-to-body
      >
        <label class="td-modal-field">
          <span>阻塞原因</span>
          <el-input
            v-model="blockReason"
            type="textarea"
            :rows="3"
            placeholder="请填写阻塞原因"
          />
        </label>
        <label class="td-modal-field">
          <span>跟进日期</span>
          <el-date-picker
            v-model="blockFollowUp"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择日期"
          />
        </label>
        <p v-if="blockError" class="task-detail-error" role="alert">{{ blockError }}</p>
        <template #footer>
          <el-button size="small" @click="blockModalVisible = false">取消</el-button>
          <el-button size="small" type="primary" @click="confirmBlock">确认阻塞</el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.task-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.td-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
}

.td-topbar-id {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
}

.td-no {
  font-weight: 600;
  color: var(--text, var(--fg));
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.td-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 16px;
  align-items: start;
}

.td-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.td-title {
  margin: 4px 0 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  border-radius: var(--r-sm);
}

.td-editable {
  cursor: pointer;
}

.td-editable:hover {
  background: var(--surface-2);
}

.td-title-edit {
  display: flex;
  gap: 6px;
  align-items: center;
}

.td-title-edit .el-input {
  flex: 1;
}

.td-side {
  min-width: 0;
}

.task-detail-card {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
}

.task-detail-card h2 {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 7px;
}

.task-detail-muted {
  font-size: 10.5px;
  color: var(--muted);
}

.task-dod-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 11.5px;
}

.task-dod-list strong {
  display: block;
  margin-bottom: 2px;
}

.task-detail-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.task-detail-back,
.td-bottom {
  display: flex;
  justify-content: flex-start;
}

.td-danger-item {
  color: var(--state-danger);
}

.td-modal-text {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
}

.td-modal-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--muted);
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.evidence-list li {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.evidence-version {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-late {
  color: var(--state-danger);
  margin-left: 5px;
}

.evidence-time {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-text {
  margin-top: 3px;
  font-size: 11.5px;
  white-space: pre-wrap;
}

@media (max-width: 1100px) {
  .td-layout {
    grid-template-columns: 1fr;
  }
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { EditPen } from '@element-plus/icons-vue';
import { ApiError, patch } from '../../api/client';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';

interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

const props = defineProps<{
  task: TaskDetail;
  extra: { workTypeName: string; createdBy: number | null };
  canEditTask: boolean;
  canEditCycle: boolean;
  crossMonth: CrossMonthSummary | null;
  ownerOptions: TaskOwnerOption[];
}>();

const emit = defineEmits<{
  saved: [];
}>();

type EditField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';

const editingField = ref<EditField | null>(null);
const editValue = ref<string | number>('');
const ownerSelectValue = ref<number | null>(null);
const editError = ref('');
const editSaving = ref(false);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};

const CATEGORY_TEXT: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
};

const ownerLabel = computed(() => {
  const option = props.ownerOptions.find(
    (item) => item.id === props.task.ownerId,
  );
  return (
    option?.displayName ??
    props.task.ownerName ??
    `用户 ${props.task.ownerId}`
  );
});

function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function isEditable(field: EditField): boolean {
  if (field === 'owner') {
    return props.canEditTask && props.ownerOptions.length > 0;
  }
  if (['startDate', 'dueDate', 'planDays'].includes(field)) {
    return props.canEditCycle;
  }
  if (field === 'priority') {
    return props.canEditTask;
  }
  return false;
}

function startEdit(field: EditField): void {
  if (!isEditable(field)) return;
  editingField.value = field;
  editError.value = '';
  if (field === 'owner') {
    ownerSelectValue.value = props.task.ownerId;
  } else if (field === 'planDays') {
    editValue.value = Number(props.task.planDays);
  } else if (field === 'startDate') {
    editValue.value = props.task.startDate ?? '';
  } else if (field === 'dueDate') {
    editValue.value = props.task.dueDate ?? '';
  } else {
    editValue.value = props.task.priority;
  }
}

function cancelEdit(): void {
  editingField.value = null;
  editError.value = '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '保存失败，请稍后重试';
}

async function saveEdit(): Promise<void> {
  const field = editingField.value;
  if (!field || editSaving.value) return;

  const body: Record<string, unknown> = {};
  if (field === 'priority') {
    body.priority = String(editValue.value);
  } else if (field === 'startDate') {
    const value = String(editValue.value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body.start_date = value;
  } else if (field === 'dueDate') {
    const value = String(editValue.value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body.due_date = value;
  } else if (field === 'planDays') {
    const days = Number(editValue.value);
    if (!Number.isFinite(days) || days <= 0) {
      editError.value = '计划人天需大于 0';
      return;
    }
    body.plan_days = days;
  } else if (field === 'owner') {
    if (ownerSelectValue.value == null) {
      editError.value = '请选择负责人';
      return;
    }
    body.owner_id = ownerSelectValue.value;
  }

  editSaving.value = true;
  editError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(props.task.id))}`, {
      body,
    });
    editingField.value = null;
    ElMessage.success('已保存');
    emit('saved');
  } catch (cause) {
    const msg = messageOf(cause);
    editError.value = msg;
    ElMessage.error(msg);
  } finally {
    editSaving.value = false;
  }
}
</script>

<template>
  <el-card class="td-props-card" shadow="never">
    <template #header>
      <div class="td-props-header">
        <span>属性</span>
        <span v-if="canEditTask || canEditCycle" class="td-props-hint">
          点击可编辑
        </span>
      </div>
    </template>

    <div class="td-prop">
      <span class="td-prop-label">状态</span>
      <span class="td-prop-value">
        <span class="td-dot" :data-status="task.status" aria-hidden="true"></span>
        {{ statusText(task.status) }}
      </span>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('owner') }"
      @click="isEditable('owner') && startEdit('owner')"
    >
      <span class="td-prop-label">负责人</span>
      <div v-if="editingField === 'owner'" class="td-prop-edit" @click.stop>
        <el-select
          v-model="ownerSelectValue"
          size="small"
          filterable
          placeholder="选择负责人"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        >
          <el-option
            v-for="option in ownerOptions"
            :key="option.id"
            :label="option.displayName"
            :value="option.id"
          />
        </el-select>
      </div>
      <div v-else class="td-prop-value">
        <span>{{ ownerLabel }}</span>
        <el-icon
          v-if="isEditable('owner')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('priority') }"
      @click="isEditable('priority') && startEdit('priority')"
    >
      <span class="td-prop-label">优先级</span>
      <div v-if="editingField === 'priority'" class="td-prop-edit" @click.stop>
        <el-select
          v-model="editValue"
          size="small"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        >
          <el-option label="P0" value="P0" />
          <el-option label="P1" value="P1" />
          <el-option label="P2" value="P2" />
          <el-option label="P3" value="P3" />
        </el-select>
      </div>
      <div v-else class="td-prop-value" data-test="prop-priority">
        <span class="td-priority" :data-priority="task.priority">
          {{ task.priority }}
        </span>
        <el-icon
          v-if="isEditable('priority')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('startDate') }"
      @click="isEditable('startDate') && startEdit('startDate')"
    >
      <span class="td-prop-label">起始日期</span>
      <div v-if="editingField === 'startDate'" class="td-prop-edit" @click.stop>
        <el-date-picker
          v-model="editValue"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择开始日期"
          size="small"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-startDate">
        <span>{{ task.startDate || '—' }}</span>
        <el-icon
          v-if="isEditable('startDate')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('dueDate') }"
      @click="isEditable('dueDate') && startEdit('dueDate')"
    >
      <span class="td-prop-label">截止日期</span>
      <div v-if="editingField === 'dueDate'" class="td-prop-edit" @click.stop>
        <el-date-picker
          v-model="editValue"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择截止日期"
          size="small"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-dueDate">
        <span>{{ task.dueDate || '—' }}</span>
        <el-icon
          v-if="isEditable('dueDate')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('planDays') }"
      @click="isEditable('planDays') && startEdit('planDays')"
    >
      <span class="td-prop-label">计划人天</span>
      <div v-if="editingField === 'planDays'" class="td-prop-edit" @click.stop>
        <el-input-number
          v-model="editValue"
          size="small"
          :min="0.5"
          :step="0.5"
          :precision="1"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-planDays">
        <span>{{ Number(task.planDays) }} 人天</span>
        <el-icon
          v-if="isEditable('planDays')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">类别</span>
      <span class="td-prop-value">{{ CATEGORY_TEXT[task.category] ?? task.category }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">工作类型</span>
      <span class="td-prop-value">{{ extra.workTypeName || '—' }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">固定积分</span>
      <span class="td-prop-value">{{ task.fixedPoints }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">进度</span>
      <span class="td-prop-value td-progress">
        <span class="td-progress-track">
          <span
            class="td-progress-bar"
            :style="{ width: Math.min(100, Math.max(0, task.progress)) + '%' }"
          ></span>
        </span>
        {{ task.progress }}%
      </span>
    </div>

    <div v-if="crossMonth" class="td-prop">
      <span class="td-prop-label">跨月</span>
      <span class="td-prop-value">预支 {{ crossMonth.prepaid }} 分</span>
    </div>

    <p v-if="editError" class="td-edit-error" role="alert">{{ editError }}</p>
    <el-button
      v-if="editingField"
      size="small"
      class="td-cancel-edit"
      text
      @click="cancelEdit"
    >
      取消修改
    </el-button>
  </el-card>
</template>

<style scoped>
.td-props-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
  --el-card-padding: 10px 12px;
}

.td-props-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
}

.td-props-hint {
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.td-prop {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  min-height: 34px;
  border-bottom: 1px solid var(--border-soft);
  font-size: 12px;
}

.td-prop:last-of-type {
  border-bottom: none;
}

.td-prop-editable {
  cursor: pointer;
}

.td-prop-editable:hover .td-prop-value {
  background: var(--surface-2);
}

.td-prop-label {
  color: var(--muted);
}

.td-prop-value {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 4px 6px;
  border-radius: var(--r-sm);
  color: var(--text, var(--fg));
  text-align: left;
}

.td-prop-edit {
  min-width: 0;
}

.td-edit-icon {
  font-size: 13px;
  color: var(--muted);
}

.td-priority {
  font-weight: 600;
}

.td-priority[data-priority='P0'],
.td-priority[data-priority='P1'] {
  color: var(--state-danger);
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-progress {
  gap: 8px;
}

.td-progress-track {
  display: inline-block;
  width: 80px;
  height: 4px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.td-progress-bar {
  display: block;
  height: 100%;
  background: var(--accent);
}

.td-edit-error {
  margin: 8px 0 0;
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.td-cancel-edit {
  margin-top: 6px;
  padding: 0;
  color: var(--muted);
  font-size: 11px;
}
</style>
<<<END>>>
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

const successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => {});
const errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => {});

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
  return mount(TaskDetailView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  successSpy.mockClear();
  errorSpy.mockClear();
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

    const wrapper = mountView(task, ['task.progress', 'task.evidence'], 1);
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
    expect(wrapper.find('[data-test="task-status"]').text()).toContain('待验收');
    expect(wrapper.text()).toContain(submitted.text);
    expect(wrapper.text()).toContain('V2');
    expect(wrapper.text()).toContain(submitted.submittedAt);
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 非负责人不显示证据表单', async () => {
    const task = makeTask({ status: 'active', ownerId: 1 });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress', 'task.evidence'], 2);
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('提交证据');
  });

  it('pending 负责人无证据表单且无开始', async () => {
    const task = makeTask({ status: 'pending' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress', 'task.evidence'], 1);
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
    expect(wrapper.text()).not.toContain('提交证据');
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
    expect(wrapper.findComponent({ name: 'ElInputNumber' }).exists()).toBe(false);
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
    const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => true);
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    const wrapper = mountView(makeTask({ status: 'draft' }), ['task.progress'], 1);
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
<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailProps from './TaskDetailProps.vue';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
import { patch } from '../../api/client';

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
  get: vi.fn(),
  patch: vi.fn(),
}));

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

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

function mountProps(
  task: TaskDetail,
  props: { canEditTask: boolean; canEditCycle: boolean } = {
    canEditTask: false,
    canEditCycle: false,
  },
) {
  return mount(TaskDetailProps, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        Teleport: true,
      },
    },
    props: {
      task,
      extra: { workTypeName: '', createdBy: null },
      canEditTask: props.canEditTask,
      canEditCycle: props.canEditCycle,
      crossMonth: null,
      ownerOptions: makeOwnerOptions(),
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(patch).mockResolvedValue({});
  vi.spyOn(ElMessage, 'success').mockImplementation(() => {});
  vi.spyOn(ElMessage, 'error').mockImplementation(() => {});
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('TaskDetailProps', () => {
  it('渲染属性值', async () => {
    const wrapper = mountProps(makeTask({ priority: 'P1', planDays: 3 }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.text()).toContain('P1');
    expect(wrapper.text()).toContain('3 人天');
  });

  it('草稿任务编辑计划人天调用 PATCH', async () => {
    const wrapper = mountProps(makeTask({ status: 'draft', planDays: 2 }), {
      canEditTask: true,
      canEditCycle: true,
    });
    await flushPromises();

    const row = wrapper.find('[data-test="prop-planDays"]');
    expect(row.exists()).toBe(true);
    await row.trigger('click');
    await flushPromises();

    const input = wrapper.findComponent({ name: 'ElInputNumber' });
    expect(input.exists()).toBe(true);
    input.vm.$emit('update:modelValue', 3);
    input.vm.$emit('change', 3);
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { plan_days: 3 },
    });
  });

  it('进行中任务不渲染编辑图标', async () => {
    const wrapper = mountProps(makeTask({ status: 'active' }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
  });
});
<<<END>>>