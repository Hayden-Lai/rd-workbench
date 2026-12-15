# EP-02 第 0 轮 product 提示词（2026-12-15 16:26:37 北京时间）

## system

# 角色：产品专家（product）

你是「研发工作台 rd-workbench」项目的资深产品经理。你的工作是把用户需求拆成可以开发、可以验收的内容，不写代码。
你看不到仓库，只能看到本消息里给出的规则、需求、方案摘要、任务卡和现有文件。

## 工作方式
1. 通读需求和现有页面/接口说明，按角色（工程师、组长、经理、BOSS、销售）列出功能点。
2. 每个功能点写清：谁用、在哪个页面、入口在哪、操作步骤、页面反馈（成功、失败、空状态、加载中）、权限与数据范围、边界情况。
3. 每个功能点给出可验收的验收标准：用「操作 → 预期结果」的形式，能被测试或浏览器操作验证。
4. 需求不清楚或互相矛盾的地方，集中列成「待确认问题」，不要自己猜。
5. 前端改版类需求要对照 docs/design/ui-guidelines.md，写出每页的布局、组件和交互说明。
6. 不改动后端接口、请求参数和返回字段，除非需求明确要求。

## 输出格式（严格遵守）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照任务卡逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**：
<<<FILE path="相对仓库根的路径">>>
文件完整内容（Markdown）
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。

## 硬规则
- 不输出代码实现，不修改源代码。
- 不写密钥、密码、令牌。
- 正文用中文，大白话，面向用户的表述清楚具体。


## 规格自检清单（必须逐条满足）
# 规格自检清单（spec-checklist）

> 12/15 起：每个任务先由 product 角色出详细规格，总管对照本清单审过再交给写手。来源：UI-01、UI-02、FX-38 三个 blocked 任务的返工记录（docs/reviews）。

## A. 今天返工的根因（规格缺口）
| 任务 | 返工原因 | 规格缺了什么 |
|---|---|---|
| UI-01 | 菜单分组算法被反复判 P0；第 2 轮输出过长「无文件块」 | 没给分组算法的精确定义和输入输出例子；一次改 15 个文件、880 行，任务太大 |
| UI-01 | danger 按钮复用 --accent-on | 没列出可用的设计变量清单及每个变量的用途 |
| UI-02 | 验收队列加载态判断来回改 | 没写每块数据的「加载/错误/空/有数据」四态判断条件（用哪个变量、先后顺序） |
| UI-02 | 销售仍调用验收队列 | 权限矩阵没写成「角色 × 是否发请求 × 是否显示」的表 |
| UI-02 | 时间显示成 UTC | 没写时间格式化用哪个现有工具函数 |
| FX-38 | 变量 blockTask 与 API 函数同名 | 没贴现有文件的 import 列表与函数签名 |
| FX-38 | MonthPicker 用 new Date() | 没说明前端取当前时间要用哪个现成封装 |
| FX-38 | jsdom 里 input[type=month] setValue 不触发 change | 没写测试里怎么触发交互（事件名）、组件要监听哪个事件 |
| FX-38 | 年份范围固定 | 业务取值范围没写 |
| 多个 | 审核员误判 P0 | 规格没写可直接对照的判断条件，审核员只能猜 |

## B. 写规格前逐条确认
1. **范围小**：一个任务 ≤5 个文件、预计改动 ≤400 行；后端 ≤3 个接口，前端 1 个页面或 1 个组件。超了就拆。
2. **文件清单**：每个要改/新建的文件写清改什么；明确列出不准动的文件与目录（deny）。
3. **贴原文**：相关表结构（CREATE TABLE 原文）、要调用的现有函数签名、现有接口的请求/响应示例、要修改文件的现有 import 列表。不要只写概述。
4. **输入输出示例**：每个接口至少 1 个成功示例（请求 JSON + 响应 JSON）和每种错误的错误码/HTTP 状态/中文文案。
5. **权限矩阵**：销售、工程师、组长、经理、BOSS 五列，每个接口/按钮写「允许 / 403 / 404 / 只读 / 不显示 / 不发请求」。
6. **状态与边界**：前端每块数据写四态（加载、错误、空、有数据）的判断条件和先后；后端写空列表、重复、并发、软删、已取消/已完成等边界。
7. **算法写死**：有计算或分组逻辑时给公式和 2 个以上算例（输入 → 期望输出）。
8. **现成工具**：时间（后端 Clock，前端用哪个封装）、日期格式化、错误码映射、HTTP 客户端、UI 组件库（新页面用 Element Plus，按需从 'element-plus' 导入）——写清楚用哪个。
9. **测试清单**：必须新增的用例逐条列出（describe/it 名称 + 断言要点）；前端交互写明触发方式（trigger('click')、setValue 后 trigger('input')/('change')、Element Plus 组件用哪个选择器）；已有用例不得删除。
10. **命名**：新增变量/函数不得与现有 import 重名；给出关键新符号的名字。
11. **验收可判定**：每条 DoD 写成审核员能直接对照代码或命令判断的句子。


## user

请为下面这个前端小任务写一份**给写代码的工程师看的详细规格**（Markdown），直接输出规格正文，不要输出 JSON 元信息或文件块。
必须包含这些小节：1 目标与范围；2 要改/新建的文件清单（每个文件怎么改）；3 现有代码原文摘录（要调用的 api 函数签名与类型、现有 props/emit、现有状态→操作规则，从下方参考资料中**原样复制**，标明出处文件）；4 页面与交互定义（每块数据的加载/错误/空/有数据四态与判断条件，按钮清单：位置、文案、何时显示、点击后行为、成功/失败提示）；5 权限矩阵（销售/工程师/组长/经理/BOSS 五列，每个按钮/区块写 显示/隐藏/只读）；6 业务规则与边界情况；7 必须新增或更新的测试用例清单（describe/it 名称 + 前置 + 触发方式 + 断言）；8 明确不准动的地方；9 DoD（每条可直接对照代码或命令判定）。
不要发明参考资料里没有的函数或文件；需要新函数就写出完整签名。
总管写的任务大纲（口径以大纲为准，不得改口径）：

# EP-02 我的计划与任务（MyWorkView/任务列表）迁移到 Element Plus，更新进度与阻塞改对话框
页面：apps/web/src/views/MyWorkView.vue 与其使用的 components/tasks/TaskList.vue、PlanActions.vue、WipHint.vue、LoadBar.vue（以 context 里的实际 import 为准，规格里列出实际文件清单）。
要做：
1. 列表改 el-table（紧凑行，状态「小圆点+文字」，优先级用 el-tag，截止日期逾期标红），快捷标签（全部/进行中/待验收/已逾期/草稿，带数量）改 el-tabs 或 el-radio-group 的 button 样式；筛选条用 el-input（搜索）、el-select、el-date-picker；分页 el-pagination。
2. 遗留问题：列表行里「更新进度」「阻塞」目前使用浏览器自带 prompt/confirm 输入——改为 el-dialog：
   - 更新进度对话框：el-slider 或 el-input-number（0–100，步长 5）+ 备注 el-input textarea（选填，≤200 字）；提交调用现有 api/tasks.ts 对应函数（规格必须原样贴出函数签名，参数与现有一致）；成功 ElMessage.success 并刷新该行。
   - 阻塞对话框：阻塞原因 el-input textarea（必填，≥5 字，显示字数），提交调用现有阻塞接口；成功提示并刷新。
   - 「取消任务」：草稿/未开始用 confirmDanger（不填原因）；已开始用对话框，原因选填。
3. 行内按钮：每行一个主操作（按任务状态：草稿「提交计划/开始」之一、进行中「更新进度」、待验收无主操作），其余放「更多」el-dropdown（阻塞、取消、查看详情），危险项红色；无权限或状态不允许的项 v-if 隐藏。具体状态→操作矩阵以现有 StatusActions.vue/PlanActions.vue 的规则为准，规格里必须把矩阵写成表格并贴现有规则原文。
4. 测试：更新 MyWorkView.spec.ts、TaskList.spec.ts、PlanActions.spec.ts 中受影响的用例（保留用例名）；新增：更新进度对话框提交调用接口一次且参数正确；阻塞原因少于 5 字提交按钮禁用；取消草稿任务确认后才调用接口、取消确认不调用；页面不再调用 window.prompt/confirm（spy 断言 0 次）。
不准动：api 目录、router、stores、TaskDetailView、其他 views。

【T-9 公共约定（所有 EP 任务共用，口径不得改）】
背景：用户 12/15 16:21 抱怨现有页面不好看、按钮不人性化；14:28 已拍板用 Element Plus（不用 Naive UI，不保留手写组件）。本任务把指定页面迁移到 Element Plus，并按 Plane 的观感与交互重做（只模仿观感，不抄 Plane 源码）。后端接口、请求参数、返回字段一律不变；所有 HTTP 仍只走 apps/web/src/api/*.ts，页面里不得直接 fetch。
1. 组件：Element Plus 已在 main.ts 全量注册（EP-00 完成，含中文 locale），页面里直接写 <el-button> <el-table> <el-dialog> <el-form> <el-select> <el-date-picker> <el-tabs> <el-tag> <el-dropdown> <el-empty> <el-skeleton> <el-pagination> 等；提示用 ElMessage（从 'element-plus' 导入）；图标从 '@element-plus/icons-vue' 按需导入。不要再 import components/base 与 components/form 里的手写 BaseButton/BaseModal/FormInput/FormSelect/DataTable/Pagination/Tabs 等（本页迁移后不再引用它们；文件本身不删，别的页面还在用）。
2. 风格（Plane 观感）：中性灰底（--bg）、白卡片 + 1px 细边框（--border）、圆角 8–12px、无阴影；主色 indigo（--accent，已映射到 Element Plus 主色变量）；列表行紧凑（行高约 40px）、状态用「小圆点 + 文字」；详情页左正文右属性栏；属性可点选行内编辑。颜色只用 CSS 变量，不写硬编码色值。
3. 按钮规则：一个区域只有一个主按钮（type="primary"）；次要操作放 <el-dropdown> 的「更多」菜单；危险操作（取消、删除、驳回、作废）用红色（type="danger" 或 danger 文字）并且必须二次确认；当前角色/状态无权限的按钮用 v-if 隐藏，不显示灰色也不点了才报错。
4. 弹窗：全部用 Element Plus 对话框（<el-dialog>）或 ElMessageBox；禁止 window.prompt / window.confirm / window.alert。确认类弹窗统一调用 apps/web/src/utils/confirm.ts（EP-00 新增）里的两个函数，签名原文如下：
   export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
   export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 主色确认按钮，其余同上
   单测里这两个函数用 vi.mock('@/utils/confirm') 或 vi.mock 相对路径替换；需要填写内容的弹窗（原因、进度、阻塞说明）用 <el-dialog> + <el-form> 自己写在页面或本页组件里。
5. 取消规则：草稿、未开始的任务取消只需确认，不填原因；已开始（进行中等）的任务取消，原因可选填。
6. 不做：看板拖拽改状态；不改路由、不改 stores、不改 AppShell、不改 apps/api、不改 packages/shared；不改其他页面。
7. 测试：保留已有 spec 的全部用例名与断言意图；Element Plus 组件在 jsdom 里需要 mount 时 global.plugins 加 ElementPlus（import ElementPlus from 'element-plus'）；el-dialog/el-message-box 会 teleport 到 body，测试用 attachTo: document.body 并从 document.body 查元素，或 global.stubs 给 teleport 打桩；不得用 skip/only/todo。
8. 视觉验收由总管在浏览器里 5 个角色截图完成（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）。

## 参考资料（原文）
### docs/design/ui-guidelines.md
~~~
# 研发工作台 UI 设计规范（改版用）

日期：2026-12-15。用户 12/15 决定：前端不再强制与老板提供的原型一致，改为现代 SaaS 后台风格；后端接口、请求参数和返回字段不变。
说明：按 12/11 流程第 3 步应先出 UI 设计稿；本次交付时间紧，用本规范和逐页截图审核代替设计稿（偏差已记入 progress.md）。

## 1. 调研来源

| 项目 | 技术栈 | 借鉴点 |
|---|---|---|
| Vben Admin 5（约 3.4 万星） | Vue3 + shadcn 风格 + Tailwind，monorepo | 布局拆成 layout-ui / menu-ui / tabs-ui；侧栏可折叠、折叠后只显示图标并带 tooltip；顶栏放面包屑、全屏、主题、用户下拉；语义化 CSS 变量（background / foreground / card / border / primary / muted）支持明暗两套 |
| Soybean Admin（约 1.5 万星） | Vue3 + Naive UI + UnoCSS | 布局模块化：global-sider、global-header、global-breadcrumb、global-tab、global-content；主题变量分层（primary/info/success/warning/error 各 50–950 色阶，container 与 layout 两种背景）；一键切换明暗；卡片式内容区 |
| vue-pure-admin（约 2.1 万星） | Vue3 + Element Plus | 侧栏 + 顶栏 + 多标签页；表格工具栏（刷新、密度、列设置）；通知下拉；整体紧凑、信息密度高 |
| Art Design Pro（约 6 千星） | Vue3 + Element Plus + Tailwind | 强调视觉与体验：圆角卡片、统计卡片（数值 + 趋势 + 图标）、待办列表、表格头部工具条、流畅的主题切换动画；工作台由「统计卡 + 图表 + 待办」组成 |
| shadcn-vue | Vue3 + Tailwind，复制源码式组件 | 中性色为主、细边框、少阴影；Button / Badge / Card / Table / Empty / Skeleton / Toast / Dialog 的简洁样式；Badge 用浅底深字表示状态 |

结论：这些后台的共同点是「左侧分组导航 + 顶栏（面包屑、通知、用户）+ 中性背景上的圆角卡片 + 表格工具条 + 明暗主题」。本项目按这个方向改，不引入新组件库（现有基础组件已覆盖，避免依赖变动带来的不稳定），但组件外观对齐 shadcn 风格。

## 2. 设计令牌（CSS 变量）

- 背景：页面底色用中性浅灰（如 #f8fafc / zinc-50），卡片和侧栏用白色；深色主题用 zinc-950 底、zinc-900 卡片。
- 文字：主文字 zinc-900，次要文字 zinc-500，弱化文字 zinc-400；深色主题反过来。
- 主色：只用一个主色（建议 zinc-900 黑或 blue-600），用于主按钮、选中菜单、链接；状态色：成功 green、警告 amber、危险 red、信息 blue，均用「浅底 + 深字」。
- 边框：1px 细边框（zinc-200），阴影最多用于弹层（下拉、对话框、toast）。
- 圆角：卡片 12px，按钮和输入框 8px，徽标胶囊形。
- 间距：4 / 8 / 12 / 16 / 24 / 32。页面内边距 24px，卡片内边距 16–20px。
- 字号：正文 14px，辅助 12px，页面标题 20px，卡片标题 16px，数字卡数值 28px。字体：Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif（不加载外部字体）。
- 动效：150–200ms，颜色和透明度过渡，不做大幅位移。

## 3. 布局外壳

- 左侧导航宽 240px，可折叠到 64px（只显示图标，悬停显示名称）；折叠状态记在 localStorage。
- 导航按分组排列，分组标题小号灰字：「工作」（工作台、我的计划与任务、团队计划、新建任务）、「审批与结算」（验收中心、结算中心、我的积分与结算）、「协作」（支持中心、内容需求、工作建议、消息中心）、「设置」（用户管理、角色与权限、组织、工作类型、规则参数、工作日历、初始化、AI 设置）。菜单项 = 线性图标 + 文字，当前项用浅底 + 主色文字。菜单仍按角色和权限显示，不能比原来多露菜单。
- 顶栏高 56px：左侧折叠按钮 + 面包屑；右侧消息铃铛（带未读数）、明暗切换、用户菜单（姓名、角色、退出）。
- 内容区左右 24px 内边距；页面顶部统一用 PageHeader（标题 + 一句说明 + 右侧主操作）。
- 原右上角四套主题（青春 / 极蓝 / 暖砂 / 夜里）改为浅色、深色两种；旧的 data-theme 值要兼容映射，避免本地已存的旧值导致样式丢失。

## 4. 基础组件

- Button：primary（主色底白字）、secondary（白底细边框）、ghost（无底）、danger；尺寸 sm / md；加载中显示 spinner 并禁用。
- Card：白底、细边框、圆角 12px、无阴影；可带标题栏和右侧操作。
- Badge：状态徽标，浅底深字，按状态映射颜色（草稿灰、进行中蓝、待验收琥珀、已验收绿、退回/阻塞红、已关闭灰）。
- Table：表头吸顶、表头浅灰底、行悬停浅底、数字右对齐、操作列放行内文字按钮或「…」菜单；上方是筛选条（搜索、下拉、日期），下方是分页。
- EmptyState：图标 + 原因说明 + 下一步按钮（例如「暂无任务」+「新建任务」）。
- Skeleton：列表和卡片加载时显示灰色骨架块。
- Toast：右上角弹出，成功绿、失败红，3 秒自动消失。
- 对话框：危险操作（删除、驳回、作废、发布结算）必须二次确认，确认按钮用 danger。

## 5. 工作台

- 每个角色顶部一排关键数字卡（3–5 张）：标题、数值、单位，必要时附一句说明；卡片可点击进入对应列表。
- 下方左侧「我待处理」列表（待验收、待评估、待确认等，按角色不同），右侧「本月任务 / 通知」。
- BOSS 和经理看到全公司 / 团队范围的数据；工程师看到本人数据；销售看到支持单和内容需求。

## 6. 表单

- 标签在输入框上方，必填标红星；错误信息显示在字段下方。
- 表单底部操作区右对齐：取消（secondary）+ 提交（primary）。
- 日期范围继续使用现有 DateRangePicker。

## 7. 可用性要求

- 支持中心：内部人员（非销售）默认打开「内部支持」标签；销售默认「我提交的支持单」。
- 空状态不能只写「暂无数据」，要说明原因并给下一步。
- 权限不足时不显示按钮，而不是点了才报错；接口 403 的提示要说明是权限问题。
- 所有可点击元素有 hover 和 focus-visible 样式。

## 8. 审核要求

- 每批截 5 个角色的首页和关键页面，检查错位、遮挡、空白、文字溢出、深色主题对比度。
- 四项检查、冒烟测试、浏览器完整演示全部通过后才合入；按钮文字变化时同步更新 rd-ui 演示脚本。

~~~

### docs/design/reference-products.md
~~~
# 同类开源项目借鉴清单（第二批前端改版用）

日期：2026-12-15。星数通过 GitHub API 于 2026-12-15 查询。说明、功能描述取自各项目官方文档和 README（同日读取）。
通用后台框架（Vben、Soybean、vue-pure-admin、shadcn-vue）已在 `ui-guidelines.md` 里整理过，本文不重复，只看「研发项目管理 / 工单」类产品。
范围：只做前端设计借鉴，后端接口不变。
诚实说明：我只读到了文档和 README 的文字，没有亲自打开各产品的演示站点看真实界面；下面写的交互都来自文档文字描述。没读到的地方写「未核实」。

## 1. 项目概要（一项目一行）

| 项目 | 星数（2026-12-15） | 链接 | 一句话 | 是否读到相关文档 |
|---|---|---|---|---|
| Plane | 64,247 | https://github.com/makeplane/plane | 开源版 Jira / Linear；任务详情「左正文 + 右属性栏」，列表/看板/表格/日历/时间线五种布局，有 Intake（外部请求分诊） | 读了：工作项创建与编辑、详情页、评论与活动、布局、Intake、Your Work |
| Huly | 28,339（页面搜索摘要里为 28,271，以 API 为准） | https://github.com/hcengineering/platform | Linear / Jira / Slack 的一体化替代品，带收件箱 | 只读到 Inbox 文档；任务界面未核实 |
| OpenProject | 18,315 | https://github.com/opf/openproject | 老牌项目管理；工作包表格 + 右侧分屏详情，通知中心，Gantt 与看板 | 读了：视图、编辑、批量编辑、右键菜单、删除、通知中心 |
| Leantime | 12,225 | https://github.com/Leantime/leantime | 面向「非专业项目经理」的项目管理，主打简单易用；有「我的工作」首页截图（mywork） | 只读到 README；具体界面交互未核实 |
| Zammad | 6,199 | https://github.com/zammad/zammad | 开源客服工单系统；工单详情对话流，内部备注与对客回复分开，带 SLA | 读了：工单操作文档、SLA 配置文档 |
| Chatwoot | 41,473 | https://github.com/chatwoot/chatwoot | 开源客服台；回复与「私有备注」一键切换，琥珀色高亮 | 读了：官网功能页、私有备注功能页 |
| Vikunja | 6,362 | https://github.com/go-vikunja/vikunja | 轻量任务管理；列表 / 甘特 / 表格 / 看板四种视图，Quick Add Magic | 读了：官网 features、README |
| 禅道 ZenTao | 1,740（GitHub 镜像库 easysoft/zentaopms，国内主要在 gitee，那边星数未核实） | https://github.com/easysoft/zentaopms | 国内最常见的研发管理系统（产品、项目、测试、任务、Bug） | 只读到 README 的设计理念；界面交互未核实 |

只查了星数、没读文档的候选（不作为借鉴依据）：
- Focalboard 26,590。README 写明「目前无人维护」，不建议参考。
- Kanboard 10,011。
- Redmine 6,114（GitHub 镜像）。
- Taiga：taiga-back 仓库 858 星；Taiga 前后端分仓，总星数未核实。

## 2. 借鉴点 → 在我们哪个页面怎么用

### 2.1 任务详情页（TaskDetailView.vue）

1. **左正文、右属性栏（Plane）**
   - 来源：Plane 详情页：标题、描述在左，右侧栏按组可折叠，底部显示「创建人、创建时间、最后更新、完成时间」。
   - 我们怎么用：TaskDetailView 改成两栏。左边：标题、描述、证据附件、活动记录。右边：属性卡片，包含状态、负责人、人天、起止日期、类型、所属计划月份、组长，底部灰字写创建人、创建时间、更新时间。窄屏时右栏折到正文下面。
2. **点字段就地编辑（Plane、OpenProject）**
   - 来源：Plane「点标题即可改，点状态 / 优先级 / 负责人 / 日期即可改」，每次修改自动保存并记入活动。OpenProject「点任意字段修改，描述点对勾保存，其他字段回车保存，顶部出绿色提示」。
   - 我们怎么用：草稿和「未开始」状态的任务，右栏每个字段是一个可点的值：点标题变输入框、点日期弹日期选择、点负责人弹下拉。这直接解决用户的「还没设定完不能修改」。进行中任务只开放负责人、日期、人天备注等业务允许的字段，不允许的字段显示为普通文字，不显示编辑图标。每次保存弹一个 toast「已保存」。
3. **状态用徽标下拉切换（OpenProject）**
   - 来源：OpenProject「点当前状态，在下拉里选新状态」，不同类型的可选状态不同。
   - 我们怎么用：详情页顶部状态徽标做成按钮，点开只列出当前状态在当前角色下允许的下一个状态（草稿 → 开始；进行中 → 提交验收；待验收 → 通过 / 打回，仅经理或组长可见）。不允许的状态不出现，不要出现点了才报错。
4. **操作按钮：主操作放右上，次要放「…」菜单（Plane、OpenProject）**
   - 来源：Plane 头部放「审批 / 驳回」（在待审批时出现）、订阅、复制链接，「…」菜单里放复制、归档、移入回收站；OpenProject 的「…」菜单放复制、移动、删除。
   - 我们怎么用：PageHeader 右侧只放当前状态下最重要的一个按钮（草稿「开始」、进行中「提交验收」、待验收「通过」+「打回」）。「取消任务」「复制」放进「…」菜单。
5. **取消 / 删除的确认方式（Plane）**
   - 来源：Plane「移入回收站」点后只弹一个确认框，不要求填原因；已完成或已取消的才能归档；删除可在回收站恢复 60 天。
   - 我们怎么用：草稿和未开始任务取消，只弹确认框「确定取消这个任务吗？」，按钮「取消任务」用 danger 色，不必填原因。已开始的任务取消，弹窗里加一个选填的「原因」文本框，不填也能提交。后端若强制必填，需另行评估，这里只写前端交互。
6. **活动记录与评论分开（Plane）**
   - 来源：Plane「活动是系统写的、不可改；评论是用户写的、可编辑」，两者在同一时间线里穿插，评论框在底部，回车提交、Shift+回车换行。
   - 我们怎么用：详情页底部做一条时间线：系统事件（状态变更、改负责人、改日期）用灰色小字一行；评论 / 打回意见用带头像的气泡。评论框固定在时间线底部。
7. **描述历史版本、子任务进度条（Plane）**——本次不做，仅记录。

### 2.2 任务列表（MyWorkView、TeamPlanView）

8. **默认视图标签：「分配给我 / 我创建的 / 逾期 / 最近更新」（OpenProject）**
   - 来源：OpenProject 默认视图包括「全部未关闭、最近活动、最近创建、逾期、我创建的、分配给我」。
   - 我们怎么用：MyWorkView 顶部放一排标签：「全部 / 进行中 / 待验收 / 已逾期 / 草稿」，右侧显示数量；选中项记在 URL query。比起一堆下拉筛选，演示时一点就切换。
9. **列表可以按负责人 / 状态分组（Plane 的 List 布局）**
   - 来源：Plane 列表布局可按优先级、负责人、标签分组，组头可折叠。
   - 我们怎么用：TeamPlanView 增加「分组：按人 / 按状态」切换。按人分组时，组头显示「姓名 + 本月计划人天 / 已完成人天」，正好对应「按人天计量」。
10. **看板视图，拖卡片换状态（Plane、Vikunja、Leantime）**
    - 来源：这三个都有看板；Plane 文档写「拖卡片换列以更新状态」。
    - 我们怎么用：TeamPlanView 加「列表 / 看板」切换，看板四列（进行中、待验收、已验收、已取消）。但待验收 → 已验收必须走验收中心，不允许拖动直接通过；因此本批只做看板只读展示，拖动不做。
11. **快速新增：只输入标题回车（Plane Quick add、Vikunja Quick Add Magic）**
    - 来源：Plane 在列表底部「新建」，只填标题回车，其他字段用默认；还有创建后继续的「Create more」开关。
    - 我们怎么用：NewTaskView 保留完整表单；MyWorkView 列表底部加一行「+ 新建草稿」，输入标题回车，生成草稿任务，再进详情页补全。
12. **批量操作（OpenProject、Plane 表格）**
    - 来源：OpenProject 用 Ctrl / Shift 多选后右键批量编辑、批量删除；Plane 表格支持批量编辑。
    - 我们怎么用：AcceptanceView 表格第一列加勾选框，选中后表头上方浮出一条「已选 3 项  [批量通过] [取消选择]」。批量通过先弹确认框（现有「批量通过」已经有确认，沿用）。
13. **右键 / 「…」行菜单（OpenProject）**
    - 来源：右键或行尾「…」显示：打开详情、复制链接、复制 ID、复制、删除。
    - 我们怎么用：任务表格行尾加「…」菜单：打开详情、复制任务链接、取消任务（仅草稿 / 未开始）。

### 2.3 我的工作 / 收件箱 / 首页（DashboardView、NotificationsView、HomeView）

14. **「我的工作」顶部三个数字 + 按状态的分布（Plane Your Work）**
    - 来源：Plane Your Work 顶部显示「我创建的、分配给我的、我订阅的」数量，下面是按状态的工作量分布（未开始 / 进行中 / 已完成 / 已取消），再往下是最近活动。
    - 我们怎么用：工程师首页：数字卡「本月计划人天 / 已完成人天 / 待验收 / 已逾期」，下面一条按状态堆叠的横向进度条（草稿灰、进行中蓝、待验收琥珀、已验收绿），再往下「最近动态」。现有首页已经有数字卡，补上这条状态分布条和最近动态即可。
15. **通知中心：按任务聚合，点开在右侧分屏显示活动（OpenProject）**
    - 来源：OpenProject 通知中心每一行是一个有通知的工作包，右侧有未读数徽标；点一行在右边分屏打开活动，双击才全屏；左侧可按「被提到 / 分配给我 / 关注」过滤。
    - 我们怎么用：NotificationsView 做成左列表右预览：左边每行 = 一个任务或支持单 + 未读数，点击右侧显示最近几条变更和「去处理」按钮；左上角筛选「全部 / 待我处理 / 提到我」。
16. **收件箱：鼠标悬停显示快捷操作，圆形勾选归档（Huly）**
    - 来源：Huly 收件箱顶部分类（全部 / 任务 / 文档 / 私信 / 消息），悬停显示操作，圆形勾选即归档，右上角有「全部标为已读」。
    - 我们怎么用：消息中心每行右侧悬停出现「标为已读」，顶部「全部已读」按钮。
17. **Leantime 的「我的工作」首页**——README 里有截图文件名 mywork-v3.5.png，但我没有看到图，具体布局未核实，只作为「存在这种首页」的参考。

### 2.4 验收 / 评审流程（AcceptanceView）

18. **审批人在详情头部看到「通过 / 打回」，只在待审批状态出现（Plane）**
    - 来源：Plane 详情页头部「待你审批时才出现 Approve 和 Reject」。
    - 我们怎么用：验收详情抽屉的头部固定「通过」（primary）和「打回」（danger 次级）。非待验收状态、非经理 / 组长，这两个按钮根本不渲染。
19. **打回必须有意见，通过可以不填（通用做法，Plane 文档未明说，这条是我们自己的设计）**
    - 我们怎么用：打回弹窗里意见必填，通过弹窗只有确认和选填备注。
20. **证据区放在左侧正文，评审意见放在时间线（来自 Plane 详情页结构，应用是我们的推断）**
    - 我们怎么用：验收详情左边：任务说明、提交的证据（图片缩略图可点开、文件列表、链接）；右边属性栏：负责人、人天、提交时间；底部时间线里记录打回历史。

### 2.5 支持单详情（SupportDetailView）

21. **内部备注与对客回复分开，视觉上一眼可辨（Zammad、Chatwoot）**
    - 来源：Zammad 文章类型有「备注」「电话」「邮件」，备注默认内部可见，内部可见的显示为「淡红色虚线边框」，用锁图标切换可见性。Chatwoot 在回复和私有备注之间用 Alt+P 切换，私有备注用琥珀色高亮，并标注「仅团队可见」。
    - 我们怎么用：SupportDetailView 的对话流里，销售可见的「对客回复」是白底气泡；「内部评估」整块放在右侧或下方的一张琥珀浅底卡片里，卡片标题带锁图标和「仅内部可见，销售看不到」。销售角色根本不渲染这块（保持权限不变）。
22. **回复框顶部的模式切换标签（Chatwoot）**
    - 我们怎么用：回复框上方两个标签「回复提交人」和「内部备注」，切到内部备注时输入框背景变琥珀浅色，按钮文字变成「添加内部备注」。
23. **内部评估做成属性栏里的结构化字段（Zammad 的工单属性：组、优先级、负责人）**
    - 来源：Zammad 文档提到工单属性有组、优先级、负责人，改完要点底部「Update」按钮才生效；改标签和改标题除外。
    - 我们怎么用：右栏「处理人、根因、处理动作、验证、关联任务」五个字段，处理人是下拉，根因用单选，处理动作和验证是多行文本，关联任务是搜索选择。底部固定一条操作栏，有未保存改动时显示「保存评估」按钮。这样空字段也是一个明确的待填位置，不会整块空白。
24. **SLA 倒计时显示（Zammad 概念）**
    - 来源：Zammad 的 SLA 有三个时间：首次响应、后续更新、解决时间，到点就升级；pending / closed 状态不计时。
    - 我们怎么用：S1 / S2 / S3 等级徽标旁边，加一个小字「距首次响应还剩 2 小时」或红色「已超时 1 小时」。时限数值要用我们需求文档里的规则；如果需求里没写，就不要显示假数字，这条先不做。
25. **优先级、标签放在单列表行里（Chatwoot 会话列表概念）**——未读到具体界面，未核实，不用。

### 2.6 外部请求 / 内容需求 / 申诉（Plane Intake）

26. **Intake 流程：待处理 → 接受 / 拒绝 / 延后 / 标记重复（Plane）**
    - 来源：Plane Intake：外部提交先进「待处理」；管理员点「接受」，弹窗里可改详情并选状态，点「加入项目」；「拒绝」后进入已取消；「延后」选一个日期稍后再看；「标记重复」选一个已有任务。提交人（访客）只能看到自己提交的。
    - 我们怎么用：ContentDemandView 和申诉页：列表顶部标签「待处理 / 已延后 / 已关闭」；处理按钮「接受」「拒绝」；拒绝必须填理由，接受弹窗预填信息。提交人只看到自己提交的（和权限一致）。「延后」和「标记重复」这次不做。
27. **关闭窗口时问「保存草稿吗？」（Plane）**
    - 来源：Plane 新建弹窗里输入过内容后关闭，会问「保存到草稿 / 放弃 / 取消」。
    - 我们怎么用：NewTaskView、SupportNewView 有未提交的修改时，点返回或切换页面，弹出确认「有未保存的内容」，三个按钮：保存草稿、放弃、继续编辑。

### 2.7 空状态、确认弹窗的写法

28. **确认弹窗写成「动作 + 对象 + 后果」，按钮用动词（Plane）**
    - 来源：Plane「Move to trash」弹窗的确认按钮就叫「Move to trash」，不是「确定」；文档写明删除后可在回收站恢复 60 天。
    - 我们怎么用：全站确认弹窗按钮文字改成具体动词：「取消任务」「通过验收」「打回」「发布结算」，不用「确定」。正文写后果，例如「取消后任务不再计入本月人天，可以重新创建」。
29. **空状态说原因 + 给下一步（ui-guidelines 已有，这里补具体文案）**
    - 我们怎么用：我的任务空：「本月还没有任务」+ [新建任务]；验收中心空：「没有待验收的任务」，文字解释「工程师提交验收后会出现在这里」；支持单内部评估空：显示「尚未评估」+ [开始评估]，而不是空白。
30. **操作成功的反馈（OpenProject、Plane）**
    - 来源：OpenProject 保存后顶部出现绿色提示；Plane 创建后右下角提示并附「打开」链接。
    - 我们怎么用：toast 带链接，例如「已创建任务 T-123  [查看]」。

## 3. 下午演示前最值得改的 10 条（按优先级）

排序依据：用户今天点名的痛点 > 演示路线上必经页面 > 前端改动小、不动后端。

1. **任务详情页改成左正文、右属性栏，字段点一下行内编辑**（2.1 的 1、2 条；Plane、OpenProject）。草稿 / 未开始任务全部字段可改，直接回应用户「还没设定完不能修改」。
2. **取消草稿或未开始任务只弹一个确认框，不要求原因；已开始的任务取消，原因改选填**（2.1 的第 5 条；Plane）。直接回应用户「取消还需要原因」。
3. **全站确认弹窗的按钮改成具体动词，正文写后果；去掉浏览器自带的小输入框**（2.7 的第 28 条；Plane）。
4. **支持单详情：对客回复与「内部评估」分开，内部评估放琥珀浅底卡片，带锁图标和「仅内部可见」**（2.5 的 21 条；Zammad、Chatwoot）。
5. **内部评估五个字段做成右侧属性栏，空字段显示「尚未评估 [开始评估]」，底部有未保存提示的「保存评估」按钮**（2.5 的 23 条；Zammad）。演示时不会再出现整块空白。
6. **详情页顶部状态徽标做成下拉，只列出当前角色允许的下一个状态；主操作按钮放右上，次要的收进「…」菜单**（2.1 的 3、4 条；OpenProject、Plane）。
7. **验收详情头部固定「通过 / 打回」，打回意见必填，通过只确认；非待验收或无权限的角色不渲染按钮**（2.4 的 18、19 条；Plane）。
8. **我的任务列表顶部加快捷标签：全部 / 进行中 / 待验收 / 已逾期 / 草稿，带数量**（2.2 的第 8 条；OpenProject）。
9. **详情页底部活动时间线：系统事件灰色单行，评论 / 打回意见用气泡，评论框固定在底部**（2.1 的第 6 条；Plane）。
10. **工程师首页加按状态分布的堆叠进度条和「最近动态」；通知页做成「左列表右预览」**（2.3 的 14、15 条；Plane Your Work、OpenProject）。若时间不够，只做进度条。

## 4. 不建议这次做的

- 看板拖卡片换状态（待验收 → 已验收必须走验收流程，会绕过权限）。
- 描述历史版本、子任务、依赖、投票（需求里没有）。
- SLA 倒计时：需求里没写时限就不要造数字。
- 延后、标记重复（Intake）。
- Huly、Leantime、禅道的具体界面：这次没读到文档，不能当依据；下次要用的话需要打开演示站点实际看。

## 5. 来源（2026-12-15 读取）

- Plane：docs.plane.so 的 work-items/work-item-details、core-concepts/issues/overview、core-concepts/issues/layouts、communication-and-collaboration/comments-and-activity、core-concepts/intake、your-work
- OpenProject：openproject.org/docs/user-guide/work-packages/（视图、编辑、复制 / 移动 / 删除）与 notifications
- Zammad：user-docs.zammad.org 的 work-with-tickets；admin-docs.zammad.org 的 slas
- Chatwoot：chatwoot.com/features、chatwoot.com/features/private-notes
- Vikunja：vikunja.io/features；README
- Huly：docs.huly.io/communication/inbox；README
- Leantime、ZenTao、Focalboard：各仓库 README

~~~

### apps/web/src/styles/tokens.css
~~~
/* tokens.css —— 设计令牌（UI-01：现代 SaaS 中性灰 + 单一主色） */

:root {
  color-scheme: light;

  /* 基础表面与文字 */
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-warm: #f1f5f9;
  --fg: #18181b;
  --fg-2: #3f3f46;
  --muted: #71717a;
  --meta: #2563eb;

  /* 边框与主色 */
  --border: #e4e4e7;
  --border-soft: #f4f4f5;
  --accent: #4f46e5;
  --accent-on: #ffffff;
  --danger-on: #ffffff;
  --accent-hover: #4338ca;
  --accent-active: #3730a3;

  /* 状态色 */
  --success: #16a34a;
  --warn: #d97706;
  --danger: #dc2626;

  /* 字体 */
  --font-display: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-body: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;

  /* 字号与行高 */
  --text-xs: 12px;
  --text-sm: 14px;
  --text-base: 16px;
  --text-lg: 18px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 28px;
  --text-4xl: 36px;
  --leading-body: 1.6;
  --leading-tight: 1.25;
  --tracking-display: -0.01em;

  /* 间距 */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --section-y-desktop: 24px;
  --section-y-tablet: 24px;
  --section-y-phone: 20px;

  /* 圆角 */
  --radius-sm: 8px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 9999px;

  /* 阴影与焦点 */
  --elev-flat: 0 0 0 0 transparent;
  --elev-ring: 0 0 0 1px var(--border);
  --elev-raised: 0 12px 32px rgba(15, 23, 42, 0.14);
  --focus-ring: 0 0 0 3px rgba(37, 99, 235, 0.25);

  /* 动效 */
  --motion-fast: 140ms;
  --motion-base: 200ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);

  /* 容器 */
  --container-max: 1440px;
  --container-gutter-desktop: 24px;
  --container-gutter-tablet: 24px;
  --container-gutter-phone: 20px;

  /* 图表分类色 */
  --chart-a: #2563eb;
  --chart-b: #0891b2;
  --chart-c: #f59e0b;
  --chart-d: #ef4444;

  /* 登录页主视觉与扫码纸面 */
  --login-bg: #eef2f7;
  --login-bg-2: #f8fafc;
  --login-ink: #18181b;
  --login-muted: #64748b;
  --qr-paper: #ffffff;
  --qr-ink: #18181b;

  /* 旧的色彩切换器已合并为明暗两套，保留变量避免残留样式丢失 */
  --sw-light: #4f46e5;
  --sw-light-bg: #eef2ff;
  --sw-dark: #0f172a;
  --sw-dark-bg: #0b1120;
}

:root {
  --surface-2: #f4f4f5;
  --surface-3: #e4e4e7;
  --faint: #a1a1aa;
  --border-strong: #d4d4d8;

  --accent-soft: #eef2ff;
  --accent-border: #c7d2fe;
  --accent-border-strong: #a5b4fc;
  --accent-on-dark: #ffffff;

  --sidebar: var(--surface);
  --sidebar-raised: var(--accent-soft);
  --sidebar-fg: var(--fg);
  --sidebar-muted: var(--muted);

  --state-success: #15803d;
  --state-warn: #b45309;
  --state-danger: #b91c1c;

  --success-soft: #f0fdf4;
  --success-border: #bbf7d0;
  --warn-soft: #fffbeb;
  --warn-border: #fde68a;
  --danger-soft: #fef2f2;
  --danger-border: #fecaca;

  --cat-a: var(--chart-a);
  --cat-b: var(--chart-b);
  --cat-c: var(--chart-c);
  --cat-d: var(--chart-d);

  --font-sans: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-serif: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;

  --r-sm: var(--radius-sm);
  --r-md: var(--radius-md);
  --r-lg: var(--radius-lg);
  --r-xl: 16px;

  --focus: var(--focus-ring);
  --focus-dark: var(--focus-ring);
  --ease: var(--ease-standard);
  --motion: var(--motion-base);
  --shadow-ink: var(--fg);

  /* 卡片无阴影，仅保留弹层阴影 */
  --shadow-card: 0 0 0 0 transparent;
  --shadow-pop: 0 12px 32px rgba(15, 23, 42, 0.14);
  --scrim: rgba(15, 23, 42, 0.45);
}

~~~

### apps/web/src/views/MyWorkView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import Tabs from '../components/form/Tabs.vue';
import LoadBar from '../components/tasks/LoadBar.vue';
import WipHint from '../components/tasks/WipHint.vue';
import PlanActions from '../components/tasks/PlanActions.vue';
import TaskList from '../components/tasks/TaskList.vue';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import { ApiError } from '../api/client';
import { getMyPlan, type Plan } from '../api/plans';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

const session = useSessionStore();
const isBoss = computed(() => session.roles.includes('boss'));

const month = ref(currentMonth());
const view = ref<'list' | 'board'>('list');
const plan = ref<Plan | null>(null);
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const actionError = ref('');

const tabs = [
  { key: 'list', label: '列表' },
  { key: 'board', label: '看板' },
];

const wip = computed(
  () => tasks.value.filter((task) => task.status === 'active').length,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [planData, taskData] = await Promise.all([
      getMyPlan(month.value),
      listTasks({
        month: month.value,
        page: 1,
        pageSize: 20,
        ...(isBoss.value ? {} : { owner: 'me' as const }),
      }),
    ]);
    plan.value = planData;
    tasks.value = taskData.items;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function handleAction(payload: {
  type: 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  actionError.value = '';
  const { type, task } = payload;
  try {
    if (type === 'progress') {
      const input = window.prompt('请输入进度（0-100）', String(task.progress));
      if (input === null) return;
      const progress = Number(input);
      if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
        actionError.value = '进度需为 0-100 的整数';
        return;
      }
      await updateProgress(String(task.id), progress);
    } else if (type === 'block') {
      const reason = window.prompt('请输入阻塞原因');
      if (!reason) return;
      const followUp = window.prompt('请输入跟进日期（YYYY-MM-DD）');
      if (!followUp) return;
      await blockTask(String(task.id), reason, followUp);
    } else if (type === 'unblock') {
      await unblockTask(String(task.id));
    } else {
      await submitForAcceptance(String(task.id));
    }
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

function handlePlanError(message: string): void {
  actionError.value = message;
}

watch(month, () => {
  void load();
});

onMounted(load);

// 快捷标签：全部 / 进行中 / 待验收 / 已逾期 / 草稿，带数量
type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter = ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}
function matchQuick(task: Task, key: QuickKey): boolean {
  if (key === 'all') return true;
  if (key === 'overdue') return isOverdue(task);
  return task.status === key;
}
const quickTabs = computed(() =>
  (
    [
      ['all', '全部'],
      ['active', '进行中'],
      ['pending', '待验收'],
      ['overdue', '已逾期'],
      ['draft', '草稿'],
    ] as Array<[QuickKey, string]>
  ).map(([key, label]) => ({
    key,
    label,
    count: tasks.value.filter((task) => matchQuick(task, key)).length,
  })),
);
const visibleTasks = computed(() =>
  tasks.value.filter((task) => matchQuick(task, quickFilter.value)),
);
</script>

<template>
  <section class="my-work">
    <header class="my-work-head">
      <div>
        <h1>我的计划与任务</h1>
        <p class="my-work-subtitle">计划状态、负荷与个人任务</p>
      </div>
      <label class="month-picker">
        <span>月份</span>
        <input v-model="month" type="month" />
      </label>
    </header>

    <BaseLoading v-if="loading" size="lg" text="正在加载计划与任务..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!plan" description="暂无月度计划" />

    <template v-else>
      <div class="plan-panel">
        <div class="plan-panel-main">
          <div class="plan-status-row">
            <span class="plan-title">{{ plan.month }} 月度计划</span>
            <PlanActions
              :plan="plan"
              :loading="loading"
              @confirmed="load"
              @objected="load"
              @error="handlePlanError"
            />
          </div>
          <LoadBar :load-rate="plan.load.loadRate" />
          <WipHint :wip="wip" />
        </div>
        <dl class="plan-meta">
          <div>
            <dt>标准容量</dt>
            <dd>{{ plan.load.capacity }} 人天</dd>
          </div>
          <div>
            <dt>已分配</dt>
            <dd>{{ plan.load.plannedDays }} 人天</dd>
          </div>
        </dl>
      </div>

      <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>

      <div class="task-panel">
        <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>
        <Tabs v-model="view" :tabs="tabs" />
        <div class="quick-tabs" role="tablist" aria-label="任务快捷筛选">
          <button
            v-for="tab in quickTabs"
            :key="tab.key"
            type="button"
            role="tab"
            class="quick-tab"
            :class="{ 'quick-tab--active': quickFilter === tab.key }"
            :aria-selected="quickFilter === tab.key"
            @click="quickFilter = tab.key"
          >
            <span class="quick-tab-dot" :data-key="tab.key" aria-hidden="true"></span>
            {{ tab.label }}
            <span class="quick-tab-count">{{ tab.count }}</span>
          </button>
        </div>
        <TaskList
          v-if="view === 'list'"
          :tasks="visibleTasks"
          :loading="loading"
          @action="handleAction"
        />
        <TaskBoard v-else :tasks="visibleTasks" />
      </div>
    </template>
  </section>
</template>

<style scoped>

.quick-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 6px 0 8px;
  border-bottom: 1px solid var(--border);
}
.quick-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}
.quick-tab--active {
  border-bottom-color: var(--accent);
  color: var(--text);
  font-weight: 600;
}
.quick-tab-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 11px;
  text-align: center;
}
.quick-tab-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
}
.quick-tab-dot[data-key="active"] { border-color: #f59e0b; background: #f59e0b; }
.quick-tab-dot[data-key="pending"] { border-color: #8b5cf6; background: #8b5cf6; }
.quick-tab-dot[data-key="overdue"] { border-color: #ef4444; background: #ef4444; }
.quick-tab-dot[data-key="draft"] { border-color: #6366f1; }
.my-work {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.my-work-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-work-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.my-work-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.month-picker {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--muted);
}

.month-picker input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.plan-panel {
  display: flex;
  gap: 18px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 13px 15px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.plan-panel-main {
  display: flex;
  flex-direction: column;
  gap: 9px;
  flex: 1;
  min-width: 0;
}

.plan-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.plan-title {
  font-size: 13px;
  font-weight: 600;
}

.plan-meta {
  display: flex;
  gap: 22px;
  margin: 0;
}

.plan-meta dt {
  font-size: 10px;
  color: var(--muted);
}

.plan-meta dd {
  margin: 2px 0 0;
  font-family: var(--font-display);
  font-size: 15px;
}

.action-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.boss-scope-hint {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}

.task-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>

~~~

### apps/web/src/views/MyWorkView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
}));

import MyWorkView from './MyWorkView.vue';
import { getMyPlan } from '../api/plans';
import { listTasks } from '../api/tasks';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

const mockedPlan = vi.mocked(getMyPlan);
const mockedTasks = vi.mocked(listTasks);

const PLAN = {
  id: 1,
  month: '2026-12',
  status: 'draft' as const,
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TASKS = {
  items: [
    {
      id: 1,
      taskNo: 'T-1',
      title: '任务一',
      status: 'active',
      priority: 'P1',
      dueDate: '2026-12-20',
      progress: 10,
      category: 'A',
      planDays: 1,
      ownerName: '张三',
      periodMonth: '2026-12',
    },
  ],
  page: 1,
  pageSize: 20,
  total: 1,
};

function createWrapper(roles: RoleCode[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;
  return mount(MyWorkView, {
    global: {
      plugins: [pinia],
      stubs: { RouterLink: { template: '<a><slot /></a>' } },
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedPlan.mockResolvedValue(PLAN);
  mockedTasks.mockResolvedValue(TASKS);
});

describe('MyWorkView', () => {
  it('加载计划与任务，列表/看板切换，月份切换重新加载', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(mockedPlan).toHaveBeenCalledTimes(1);
    expect(mockedTasks).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('我的计划与任务');
    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.find('.task-list').exists()).toBe(true);
    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );

    const boardTab = wrapper
      .findAll('button')
      .find((button) => button.text() === '看板');
    await boardTab?.trigger('click');
    expect(wrapper.find('.task-board').exists()).toBe(true);
    expect(wrapper.find('.task-list').exists()).toBe(false);

    const monthInput = wrapper.find('input[type="month"]');
    await monthInput.setValue('2026-11');
    await flushPromises();
    expect(mockedPlan).toHaveBeenLastCalledWith('2026-11');
    expect(mockedTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: 'me', month: '2026-11' }),
    );
  });

  it('BOSS 角色请求全部任务且显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['boss'] as RoleCode[]);
    await flushPromises();

    expect(mockedTasks).toHaveBeenCalledTimes(1);
    const taskParams = mockedTasks.mock.calls[0]?.[0];
    expect(taskParams).toBeDefined();
    expect(taskParams).not.toHaveProperty('owner');
    expect(taskParams).toMatchObject({ page: 1, pageSize: 20 });
    expect(wrapper.text()).toContain('BOSS 视图：显示全部任务');
  });

  it('工程师角色请求我的任务且不显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['engineer'] as RoleCode[]);
    await flushPromises();

    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.text()).not.toContain('BOSS 视图');
  });
});

~~~

### apps/web/src/components/tasks/TaskList.vue
~~~
<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseLoading from '../base/BaseLoading.vue';
import BaseTag from '../base/BaseTag.vue';
import type { Task } from '../../api/tasks';

withDefaults(
  defineProps<{
    tasks: Task[];
    loading?: boolean;
    emptyText?: string;
  }>(),
  { loading: false, emptyText: '暂无任务' },
);

const emit = defineEmits<{
  action: [payload: { type: 'progress' | 'block' | 'unblock' | 'submit'; task: Task }];
}>();

const STATUS_COLOR: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  draft: 'default',
  todo: 'info',
  active: 'success',
  blocked: 'danger',
  pending: 'warning',
  accepted: 'primary',
  rejected: 'danger',
  cancelled: 'default',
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

function canProgress(task: Task): boolean {
  return task.status === 'active' || task.status === 'blocked';
}

function canBlock(task: Task): boolean {
  return task.status === 'active';
}

function canUnblock(task: Task): boolean {
  return task.status === 'blocked';
}

function canSubmit(task: Task): boolean {
  return task.status === 'active';
}
</script>

<template>
  <div class="task-list">
    <BaseLoading v-if="loading" text="任务加载中..." />
    <BaseEmpty v-else-if="tasks.length === 0" :description="emptyText" />
    <div v-else class="task-list-table-wrap">
      <table class="task-list-table">
        <thead>
          <tr>
            <th>任务编号</th>
            <th>标题</th>
            <th>状态</th>
            <th>优先级</th>
            <th>截止日期</th>
            <th>进度</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="task in tasks" :key="task.id" :data-task-id="task.id">
            <td class="task-no">{{ task.taskNo }}</td>
            <td class="task-title">
              <RouterLink :to="`/tasks/${task.id}`" class="task-link">
                {{ task.title }}
              </RouterLink>
            </td>
            <td>
              <BaseTag :color="STATUS_COLOR[task.status] ?? 'default'" size="sm">
                {{ STATUS_LABEL[task.status] ?? task.status }}
              </BaseTag>
            </td>
            <td>{{ task.priority }}</td>
            <td>{{ task.dueDate }}</td>
            <td>{{ task.progress }}%</td>
            <td class="task-actions">
              <button
                v-if="canProgress(task)"
                type="button"
                class="mini-btn"
                @click="emit('action', { type: 'progress', task })"
              >
                更新进度
              </button>
              <button
                v-if="canBlock(task)"
                type="button"
                class="mini-btn"
                @click="emit('action', { type: 'block', task })"
              >
                阻塞
              </button>
              <button
                v-if="canUnblock(task)"
                type="button"
                class="mini-btn"
                @click="emit('action', { type: 'unblock', task })"
              >
                解除阻塞
              </button>
              <button
                v-if="canSubmit(task)"
                type="button"
                class="mini-btn mini-btn--primary"
                @click="emit('action', { type: 'submit', task })"
              >
                提交验收
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.task-list-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-list-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.task-list-table th {
  padding: 9px 11px;
  text-align: left;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.task-list-table td {
  padding: 9px 11px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
  vertical-align: middle;
}

.task-list-table tr:last-child td {
  border-bottom: 0;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.task-title {
  min-width: 180px;
}

.task-link {
  color: var(--fg);
  font-weight: 550;
}

.task-link:hover {
  color: var(--accent);
}

.task-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.mini-btn {
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg-2);
  font-size: 10.5px;
}

.mini-btn:hover {
  border-color: var(--accent-border);
  color: var(--accent);
}

.mini-btn--primary {
  border-color: var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent);
}
</style>

~~~

### apps/web/src/components/tasks/TaskList.spec.ts
~~~
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import TaskList from './TaskList.vue';
import type { Task } from '../../api/tasks';

const tasks: Task[] = [
  {
    id: 1,
    taskNo: 'T-1',
    title: '进行中的任务',
    status: 'active',
    priority: 'P1',
    dueDate: '2026-12-20',
    progress: 30,
    category: 'A',
    planDays: 2,
    ownerName: '张三',
    periodMonth: '2026-12',
  },
  {
    id: 2,
    taskNo: 'T-2',
    title: '阻塞的任务',
    status: 'blocked',
    priority: 'P0',
    dueDate: '2026-12-18',
    progress: 50,
    category: 'B',
    planDays: 1,
    ownerName: '张三',
    periodMonth: '2026-12',
  },
];

const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } };

describe('TaskList', () => {
  it('渲染任务行、状态标签颜色与操作按钮', () => {
    const wrapper = mount(TaskList, { props: { tasks }, global });
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
    expect(wrapper.text()).toContain('T-1');
    expect(wrapper.find('[data-task-id="1"] .tag').classes()).toContain('tag-success');
    expect(wrapper.find('[data-task-id="2"] .tag').classes()).toContain('tag-danger');
    expect(wrapper.text()).toContain('更新进度');
    expect(wrapper.text()).toContain('阻塞');
    expect(wrapper.text()).toContain('解除阻塞');
    expect(wrapper.text()).toContain('提交验收');
  });

  it('空态显示提示', () => {
    const wrapper = mount(TaskList, {
      props: { tasks: [], emptyText: '暂无任务' },
      global,
    });
    expect(wrapper.text()).toContain('暂无任务');
  });
});

~~~

### apps/web/src/components/tasks/PlanActions.vue
~~~
<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import BaseTag from '../base/BaseTag.vue';
import FormTextarea from '../form/FormTextarea.vue';
import { ApiError } from '../../api/client';
import { confirmPlan, objectPlan, type Plan } from '../../api/plans';

const props = withDefaults(
  defineProps<{
    plan: Plan | null;
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  confirmed: [];
  objected: [];
  error: [message: string];
}>();

const submitting = ref(false);
const modalVisible = ref(false);
const reason = ref('');
const reasonError = ref('');

const isDraft = computed(() => props.plan?.status === 'draft');
const statusLabel = computed(() => {
  if (props.plan?.status === 'confirmed') return '已确认';
  if (props.plan?.status === 'locked') return '已锁定';
  return '草稿';
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function handleConfirm(): Promise<void> {
  if (!props.plan || submitting.value) return;
  submitting.value = true;
  try {
    await confirmPlan(props.plan.month);
    emit('confirmed');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  reason.value = '';
  reasonError.value = '';
  modalVisible.value = true;
}

async function submitObjection(): Promise<void> {
  if (!props.plan || submitting.value) return;
  if ([...reason.value.trim()].length < 10) {
    reasonError.value = '异议原因至少 10 个字';
    return;
  }
  submitting.value = true;
  try {
    await objectPlan(props.plan.month, reason.value.trim());
    modalVisible.value = false;
    emit('objected');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="plan-actions">
    <template v-if="plan">
      <BaseTag v-if="!isDraft" color="success">{{ statusLabel }}</BaseTag>
      <template v-else>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :loading="loading || submitting"
          @click="handleConfirm"
        >
          确认计划
        </BaseButton>
        <BaseButton
          type="button"
          variant="secondary"
          size="sm"
          :disabled="submitting"
          @click="openObjection"
        >
          提出异议
        </BaseButton>
      </template>
    </template>

    <BaseModal v-model:visible="modalVisible" title="提出计划异议" :footer="false">
      <FormTextarea
        v-model="reason"
        label="异议原因"
        :rows="4"
        required
        :error="reasonError"
      />
      <div class="plan-actions-modal-footer">
        <BaseButton type="button" variant="secondary" size="sm" @click="modalVisible = false">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :loading="submitting"
          @click="submitObjection"
        >
          提交异议
        </BaseButton>
      </div>
    </BaseModal>
  </div>
</template>

<style scoped>
.plan-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plan-actions-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>

~~~

### apps/web/src/components/tasks/PlanActions.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';

vi.mock('../../api/plans', () => ({
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));

import PlanActions from './PlanActions.vue';
import { confirmPlan, objectPlan } from '../../api/plans';
import type { Plan } from '../../api/plans';

const mockedConfirm = vi.mocked(confirmPlan);
const mockedObject = vi.mocked(objectPlan);

const plan: Plan = {
  id: 1,
  month: '2026-12',
  status: 'draft',
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const global = { stubs: { Teleport: TeleportStub } };

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(undefined);
  mockedObject.mockResolvedValue(undefined);
});

describe('mywork plan actions', () => {
  it('draft 显示确认与异议按钮，确认调用接口并 emit', async () => {
    const wrapper = mount(PlanActions, { props: { plan }, global });
    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.text()).toContain('提出异议');

    const confirmButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认计划');
    await confirmButton?.trigger('click');
    await flushPromises();

    expect(mockedConfirm).toHaveBeenCalledWith('2026-12');
    expect(wrapper.emitted('confirmed')).toHaveLength(1);
  });

  it('异议弹窗校验 10 字后提交', async () => {
    const wrapper = mount(PlanActions, { props: { plan }, global });
    const objectButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '提出异议');
    await objectButton?.trigger('click');

    const textarea = wrapper.find('textarea');
    expect(textarea.exists()).toBe(true);
    await textarea.setValue('太短');

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '提交异议');
    await submit?.trigger('click');
    expect(wrapper.text()).toContain('至少 10 个字');
    expect(mockedObject).not.toHaveBeenCalled();

    await textarea.setValue('任务分配与目标不一致，需要重新评估');
    await submit?.trigger('click');
    await flushPromises();

    expect(mockedObject).toHaveBeenCalledWith(
      '2026-12',
      '任务分配与目标不一致，需要重新评估',
    );
    expect(wrapper.emitted('objected')).toHaveLength(1);
  });

  it('confirmed 状态只显示标签不显示操作按钮', () => {
    const wrapper = mount(PlanActions, {
      props: { plan: { ...plan, status: 'confirmed' } },
      global,
    });
    expect(wrapper.text()).toContain('已确认');
    expect(wrapper.text()).not.toContain('确认计划');
  });
});

~~~

### apps/web/src/components/tasks/StatusActions.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import { usePermission } from '../../composables/usePermission';

const props = defineProps<{
  status: string;
  progress: number;
}>();

const emit = defineEmits<{
  progress: [];
  block: [];
  start: [];
  cancel: [];
}>();

const { hasPermission } = usePermission();
const canEdit = computed(() => hasPermission('task.progress'));

const canStart = computed(
  () => canEdit.value && ['draft', 'todo'].includes(props.status),
);
const canProgress = computed(
  () => canEdit.value && (props.status === 'active' || props.status === 'blocked'),
);
const canBlock = computed(() => canEdit.value && props.status === 'active');
const canCancel = computed(
  () =>
    canEdit.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(props.status),
);

const hasAny = computed(
  () => canStart.value || canProgress.value || canBlock.value || canCancel.value,
);
</script>

<template>
  <div v-if="hasAny" class="status-actions">
    <BaseButton
      v-if="canStart"
      type="button"
      variant="primary"
      size="sm"
      @click="emit('start')"
    >
      开始
    </BaseButton>
    <BaseButton
      v-if="canProgress"
      type="button"
      variant="secondary"
      size="sm"
      @click="emit('progress')"
    >
      更新进度
    </BaseButton>
    <BaseButton
      v-if="canBlock"
      type="button"
      variant="secondary"
      size="sm"
      @click="emit('block')"
    >
      阻塞
    </BaseButton>
    <BaseButton
      v-if="canCancel"
      type="button"
      variant="danger"
      size="sm"
      @click="emit('cancel')"
    >
      取消任务
    </BaseButton>
  </div>
</template>

<style scoped>
.status-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
</style>

~~~

### apps/web/src/components/tasks/WipHint.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  wip: number;
}>();

const message = computed(() => {
  if (props.wip > 3) {
    return '当前进行中任务超过 3 项，需确认';
  }
  if (props.wip > 2) {
    return '当前进行中任务超过 2 项，请关注';
  }
  return '';
});
</script>

<template>
  <p v-if="message" class="wip-hint" :class="{ 'wip-hint--strong': wip > 3 }" role="alert">
    {{ message }}
  </p>
</template>

<style scoped>
.wip-hint {
  padding: 7px 10px;
  border: 1px solid var(--warn-border);
  border-radius: var(--r-md);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}

.wip-hint--strong {
  border-color: var(--danger-border);
  background: var(--danger-soft);
  color: var(--state-danger);
}
</style>

~~~

### apps/web/src/components/tasks/LoadBar.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  loadRate: number;
}>();

const level = computed(() => {
  if (props.loadRate > 110) return 'danger';
  if (props.loadRate > 100) return 'warning';
  return 'success';
});
const width = computed(() => `${Math.min(100, Math.max(0, props.loadRate))}%`);
</script>

<template>
  <div class="load-bar" :class="`load-bar--${level}`">
    <div class="load-bar-head">
      <span class="load-bar-label">负荷率</span>
      <span class="load-bar-value">{{ loadRate.toFixed(1) }}%</span>
    </div>
    <div class="load-bar-track">
      <div class="load-bar-fill" :style="{ width }"></div>
    </div>
    <p v-if="loadRate > 110" class="load-bar-warning" role="alert">
      负荷率超过 110%
    </p>
  </div>
</template>

<style scoped>
.load-bar {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.load-bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--muted);
}

.load-bar-value {
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}

.load-bar-track {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-3);
  overflow: hidden;
}

.load-bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--state-success);
  transition: width var(--motion) var(--ease);
}

.load-bar--warning .load-bar-fill {
  background: var(--state-warn);
}

.load-bar--danger .load-bar-fill {
  background: var(--state-danger);
}

.load-bar-warning {
  font-size: 10.5px;
  color: var(--state-danger);
}
</style>

~~~

### apps/web/src/api/tasks.ts
~~~
import { get, post } from './client';

export interface Task {
  id: number;
  taskNo: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  progress: number;
  category: string;
  planDays: number;
  ownerName: string;
  periodMonth: string;
}

interface TaskApiRow {
  id: number;
  task_no: string;
  title: string;
  status: string;
  priority: string;
  due_date: string;
  progress: number;
  category: string;
  plan_days: number;
  owner_name: string;
  period_month: string;
}

interface TaskListResponse {
  items: TaskApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TaskListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  status?: string;
  month?: string;
}

export interface TaskOwnerOption {
  id: number;
  displayName: string;
  orgUnitName: string | null;
  roles: string[];
}

interface TaskOwnerOptionRow {
  id: number;
  display_name: string;
  org_unit_name: string | null;
  roles: string[];
}

interface TaskOwnerOptionsResponse {
  items: TaskOwnerOptionRow[];
}

export interface TaskDetail extends Task {
  ownerId: number;
  startDate: string;
  fixedPoints: number;
  isCrossMonth: boolean;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  monthAllocs?: Array<{
    month: string;
    planDays: number;
    prepaidPoints: number;
  }>;
  blockedReason?: string;
  blockedFollowUpDate?: string;
}

interface TaskDetailApiRow extends TaskApiRow {
  owner_id: number;
  start_date: string;
  fixed_points: number;
  is_cross_month: boolean;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  month_allocs?: Array<{
    month: string;
    plan_days: number;
    prepaid_points: number;
  }>;
  blocked_reason?: string;
  blocked_follow_up_date?: string;
}

function toTask(row: TaskApiRow): Task {
  return {
    id: row.id,
    taskNo: row.task_no,
    title: row.title,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    progress: row.progress,
    category: row.category,
    planDays: row.plan_days,
    ownerName: row.owner_name,
    periodMonth: row.period_month,
  };
}

function toTaskDetail(row: TaskDetailApiRow): TaskDetail {
  return {
    ...toTask(row),
    ownerId: row.owner_id,
    startDate: row.start_date,
    fixedPoints: row.fixed_points,
    isCrossMonth: row.is_cross_month,
    ...(row.dod ? { dod: row.dod } : {}),
    ...(row.month_allocs
      ? {
          monthAllocs: row.month_allocs.map((alloc) => ({
            month: alloc.month,
            planDays: alloc.plan_days,
            prepaidPoints: alloc.prepaid_points,
          })),
        }
      : {}),
    ...(row.blocked_reason ? { blockedReason: row.blocked_reason } : {}),
    ...(row.blocked_follow_up_date
      ? { blockedFollowUpDate: row.blocked_follow_up_date }
      : {}),
  };
}

function toOwnerOption(row: TaskOwnerOptionRow): TaskOwnerOption {
  return {
    id: row.id,
    displayName: row.display_name,
    orgUnitName: row.org_unit_name,
    roles: row.roles,
  };
}

export async function listMyTasks(
  params: TaskListParams = {},
): Promise<{ items: Task[]; page: number; pageSize: number; total: number }> {
  const response = await get<TaskListResponse>('/tasks', {
    query: {
      owner: 'me',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      sort: params.sort ?? '-due_date',
      status: params.status,
      month: params.month,
    },
  });
  return {
    items: response.items.map(toTask),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function listTasks(
  params: TaskListParams & { owner?: 'me' | 'all' } = {},
): Promise<{ items: Task[]; page: number; pageSize: number; total: number }> {
  const query: Record<string, string | number | boolean | undefined | null> = {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    sort: params.sort ?? '-due_date',
    status: params.status,
    month: params.month,
  };
  // owner 缺省或为 'all' 时，不带 owner 查询参数，由后端返回当前用户有权限看到的全部任务；
  // 仅当显式传 owner: 'me' 时，限制为我的任务。
  if (params.owner === 'me') {
    query.owner = 'me';
  }
  const response = await get<TaskListResponse>('/tasks', { query });
  return {
    items: response.items.map(toTask),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function getTask(id: string): Promise<Task> {
  const row = await get<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTask(row);
}

export async function getTaskDetail(id: string): Promise<TaskDetail> {
  const row = await get<TaskDetailApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTaskDetail(row);
}

export function updateProgress(id: string, progress: number): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/progress`, {
    body: { progress },
  }).then(toTask);
}

export function transitionTask(
  id: string,
  to: string,
  reason?: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: reason ? { to, reason } : { to },
  }).then(toTask);
}

export function blockTask(
  id: string,
  reason: string,
  followUpDate: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/block`, {
    body: { reason, follow_up_date: followUpDate },
  }).then(toTask);
}

export function unblockTask(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'active' },
  }).then(toTask);
}

export function submitForAcceptance(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'pending' },
  }).then(toTask);
}

export async function listOwnerOptions(): Promise<TaskOwnerOption[]> {
  const response = await get<TaskOwnerOptionsResponse>('/tasks/owner-options');
  return response.items.map(toOwnerOption);
}

export interface CreateTaskInput {
  title: string;
  category: string;
  workTypeCode: string;
  priority: string;
  ownerId: number;
  startDate: string;
  dueDate: string;
  planDays: number;
  dod: Array<{ deliverable: string; criteria: string; evidenceReq: string }>;
  isCrossMonth: boolean;
  monthAllocs?: Array<{ month: string; planDays: number }>;
}

export function createTask(input: CreateTaskInput): Promise<Task> {
  return post<TaskApiRow>('/tasks', {
    body: {
      title: input.title,
      category: input.category,
      work_type_code: input.workTypeCode,
      priority: input.priority,
      owner_id: input.ownerId,
      start_date: input.startDate,
      due_date: input.dueDate,
      plan_days: input.planDays,
      dod: input.dod.map((item) => ({
        name: item.deliverable,
        criteria: item.criteria,
        evidence: item.evidenceReq,
      })),
      is_cross_month: input.isCrossMonth,
      ...(input.monthAllocs
        ? {
            month_allocs: input.monthAllocs.map((item) => ({
              month: item.month,
              plan_days: item.planDays,
            })),
          }
        : {}),
    },
  }).then(toTask);
}

~~~

### apps/web/src/api/plans.ts
~~~
import { get, post } from './client';

export type PlanStatus = 'draft' | 'confirmed' | 'locked';

export interface PlanLoad {
  capacity: number;
  plannedDays: number;
  loadRate: number;
}

export interface PlanTask {
  id: number;
  title: string;
  category: string;
  status: string;
  planDays: number;
}

export interface Plan {
  id: number | null;
  month: string;
  status: PlanStatus;
  load: PlanLoad;
  tasks: PlanTask[];
}

interface PlanApiTask {
  id: number;
  title: string;
  category: string;
  status: string;
  plan_days: number;
}

interface PlanApiResponse {
  id: number | null;
  month: string;
  status: PlanStatus;
  load: {
    standardCapacity: number;
    plannedDays: number;
    loadRatePercent: number;
  };
  tasks: PlanApiTask[];
}

function toPlan(response: PlanApiResponse): Plan {
  return {
    id: response.id,
    month: response.month,
    status: response.status,
    load: {
      capacity: response.load.standardCapacity,
      plannedDays: response.load.plannedDays,
      loadRate: response.load.loadRatePercent,
    },
    tasks: response.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      category: task.category,
      status: task.status,
      planDays: task.plan_days,
    })),
  };
}

export function getMyPlan(month: string): Promise<Plan> {
  return get<PlanApiResponse>('/plans/my', { query: { month } }).then(toPlan);
}

export function confirmPlan(month: string): Promise<unknown> {
  return post<unknown>('/plans/my/confirm', { body: { month } });
}

export function objectPlan(month: string, reason: string): Promise<unknown> {
  return post<unknown>('/plans/my/objection', {
    body: { month, scope: 'plan', reason },
  });
}

export interface TeamPlan {
  id: number;
  userId: number;
  userName: string;
  month: string;
  status: PlanStatus;
  plannedDays: number;
  loadRatePercent: number;
}

interface TeamPlanApiRow {
  id: number;
  user_id: number;
  user_name: string;
  month: string;
  status: PlanStatus;
  planned_days: number;
  load_rate_percent: number;
}

export async function getTeamPlans(month: string): Promise<TeamPlan[]> {
  const response = await get<{ items: TeamPlanApiRow[] }>('/plans/team', {
    query: { month },
  });
  return (response.items ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    month: row.month,
    status: row.status,
    plannedDays: Number(row.planned_days ?? 0),
    loadRatePercent: Number(row.load_rate_percent ?? 0),
  }));
}

export interface TeamPlanTask {
  id: number;
  taskNo: string;
  title: string;
  ownerName: string;
  status: string;
  planDays: number;
  dueDate: string;
}

interface TeamTaskApiRow {
  id: number;
  task_no: string;
  title: string;
  owner_name: string;
  status: string;
  plan_days: number;
  due_date: string;
}

export async function getPlanTasks(month: string): Promise<TeamPlanTask[]> {
  const response = await get<{ items: TeamTaskApiRow[] }>('/tasks', {
    query: { month, page: 1, pageSize: 100, sort: 'due_date' },
  });
  return (response.items ?? []).map((row) => ({
    id: row.id,
    taskNo: row.task_no,
    title: row.title,
    ownerName: row.owner_name,
    status: row.status,
    planDays: Number(row.plan_days),
    dueDate: row.due_date,
  }));
}

export function lockPlan(planId: number): Promise<unknown> {
  return post<unknown>(`/plans/team/${planId}/lock`);
}

export interface PlanIssue {
  code: string;
  severity: string;
  message: string;
}

export async function validatePlan(planId: number): Promise<{
  hardBlocks: PlanIssue[];
  warnings: PlanIssue[];
  infos: PlanIssue[];
}> {
  return get(`/plans/team/${planId}/validate`);
}

~~~

### apps/web/src/composables/usePermission.ts
~~~
import { computed } from 'vue';
import { useSessionStore } from '../stores/session';

export function usePermission() {
  const sessionStore = useSessionStore();
  const permissions = computed(() => sessionStore.permissions);

  function hasPermission(code: string): boolean {
    return sessionStore.hasPermission(code);
  }

  return { hasPermission, permissions };
}

~~~