# EP-05 第 0 轮 product 提示词（2026-12-15 16:33:40 北京时间）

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

# EP-05 支持单详情迁移到 Element Plus（左对话流右属性栏）
页面：apps/web/src/views/support/SupportDetailView.vue 与 components/support/SupportTimeline.vue、SupportActions.vue（+ spec 若存在）。
要做：
1. 布局 Plane/Zammad 风格：左侧正文与时间线（对客回复与「仅内部可见」内部评估分开，内部评估用琥珀色卡片 + 「仅内部可见」徽标；销售看不到内部评估，保持现有规则），右侧属性栏（状态、优先级、级别、提交人、处理人、创建/更新时间；可编辑的字段按现有 SupportActions 的规则与权限，不新增后端能力）。窄屏右栏折到下面。
2. 操作：一个主按钮（按状态与角色，如「开始评估」「回复」「分级」之一，以现有 SupportActions 规则为准，规格要列出现有规则原文），次要放「更多」el-dropdown，危险（关闭、驳回等）红色 + confirmDanger；需要填写的（回复内容、分级原因）用 el-dialog + el-form；无权限 v-if 隐藏。不得出现 window.prompt/confirm。
3. 四态与错误提示同公共约定。
4. 测试：保留已有用例名；新增：销售看不到内部评估区块；危险操作需确认；主按钮只有一个。
不准动：SupportListView、SupportNewView、标签组件、api、router、stores。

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

### apps/web/src/views/support/SupportDetailView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import BaseCard from '../../components/base/BaseCard.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import SupportStatusTag from '../../components/support/SupportStatusTag.vue';
import SupportPriorityTag from '../../components/support/SupportPriorityTag.vue';
import SupportTierTag from '../../components/support/SupportTierTag.vue';
import SupportTimeline from '../../components/support/SupportTimeline.vue';
import SupportActions from '../../components/support/SupportActions.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import { listOwnerOptions } from '../../api/tasks';
import {
  approveTier,
  confirmSupportTicket,
  evaluateTier,
  getSupportEvents,
  listSupportTickets,
  getSupportTicket,
  reopenSupportTicket,
  submitSupportAcceptance,
  transitionTicket,
  type SupportEvent,
  type SupportTicket,
  type SupportTransitionTarget,
} from '../../api/support';

const route = useRoute();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const ticket = ref<SupportTicket | null>(null);
const events = ref<SupportEvent[]>([]);
// 用户 id → 姓名（用于显示处理人、时间线操作人）
const userNames = ref<Record<number, string>>({});
// 详情接口不返回提交人姓名，从列表接口补齐
const listSubmitterName = ref('');
const loading = ref(true);
const actionLoading = ref(false);
const error = ref('');

const ticketId = computed(() => String(route.params.id ?? ''));
const canView = computed(() => hasPermission('support.view'));
const roles = computed(() => sessionStore.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));

const currentUser = computed(() => ({
  id: sessionStore.user?.id ?? 0,
  roles: roles.value,
  permissions: sessionStore.permissions,
}));

const internalFields = computed(() => {
  if (!ticket.value || isSales.value) return [];
  return [
    { label: '处理人', value: assigneeLabel.value },
    { label: '根因', value: ticket.value.rootCause ?? '尚未评估' },
    { label: '动作', value: ticket.value.action ?? '尚未评估' },
    { label: '验证', value: ticket.value.verification ?? '尚未评估' },
    { label: '内部备注', value: internalNote.value },
    { label: '关联任务', value: linkedTask.value },
  ];
});

const assigneeLabel = computed(() => {
  const id = ticket.value?.assigneeId;
  if (id == null) return '尚未分配';
  return userNames.value[id] ?? `用户 ${id}`;
});

// 内部备注保存在事件时间线中，以「内部备注：」开头
const internalNote = computed(() => {
  const notes = events.value
    .map((event) => event.note ?? '')
    .filter((note) => note.startsWith('内部备注：'))
    .map((note) => note.slice('内部备注：'.length).trim());
  if (notes.length > 0) return notes.join('；');
  return ticket.value?.isInternal ? '内部支持' : '暂无备注';
});

// 关联任务：从「生成 B 类任务 TS-B-xxxx」事件中取任务编号
const linkedTask = computed(() => {
  for (const event of events.value) {
    const matched = (event.note ?? '').match(/生成 B 类任务\s+(\S+)/);
    if (matched) return matched[1];
  }
  return ticket.value?.isDuplicate ? '重复单' : '尚未生成';
});

const submitterLabel = computed(() => {
  if (ticket.value?.submitterName) return ticket.value.submitterName;
  if (listSubmitterName.value) return listSubmitterName.value;
  if (isSales.value && ticket.value?.submitterId === sessionStore.user?.id) {
    return sessionStore.user?.displayName ?? '—';
  }
  return '—';
});

async function loadSubmitterName(): Promise<void> {
  if (isSales.value) return;
  try {
    const result = await listSupportTickets({ scope: 'all', pageSize: 100 });
    const row = result.items.find((item) => String(item.id) === ticketId.value);
    listSubmitterName.value = row?.submitterName ?? '';
  } catch {
    // 取不到时保持原显示
  }
}

async function loadUserNames(): Promise<void> {
  try {
    const options = await listOwnerOptions();
    const map: Record<number, string> = {};
    for (const option of options) map[option.id] = option.displayName;
    userNames.value = map;
  } catch {
    // 无权限时退回显示「用户 id」
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const [detail, eventRows] = await Promise.all([
      getSupportTicket(ticketId.value),
      getSupportEvents(ticketId.value),
    ]);
    ticket.value = detail;
    events.value = eventRows;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function run(action: () => Promise<unknown>): Promise<void> {
  if (actionLoading.value) return;
  actionLoading.value = true;
  error.value = '';
  try {
    await action();
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    actionLoading.value = false;
  }
}

function handleEvaluate(tier: 'S1' | 'S2' | 'S2L'): void {
  void run(() => evaluateTier(ticketId.value, tier));
}

function handleApprove(approve: boolean): void {
  void run(() => approveTier(ticketId.value, approve));
}

function handleTransition(to: SupportTransitionTarget): void {
  void run(() => transitionTicket(ticketId.value, to));
}

function handleClaim(): void {
  handleTransition('claimed');
}

function handleProcess(): void {
  handleTransition('processing');
}

function handleAccept(): void {
  handleTransition('pending_review');
}

function handleClose(): void {
  handleTransition('closed');
}

function handleSubmitEvidence(evidence: {
  rootCause: string;
  action: string;
  verification: string;
}): void {
  void run(() => submitSupportAcceptance(ticketId.value, evidence));
}

function handleConfirm(): void {
  void run(() => confirmSupportTicket(ticketId.value));
}

function handleReopen(): void {
  void run(() => reopenSupportTicket(ticketId.value, '销售申请重开'));
}

onMounted(() => {
  void load();
  if (!isSales.value) void loadUserNames();
  void loadSubmitterName();
});
</script>

<template>
  <section class="support-detail">
    <BaseLoading v-if="loading" size="lg" text="支持单加载中..." />
    <BaseError
      v-else-if="!canView"
      description="无权限查看支持单（403）"
    />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!ticket" description="暂无支持单数据" />

    <template v-else>
      <header class="support-detail-head">
        <div>
          <h1>{{ ticket.title }}</h1>
          <p class="support-detail-no">{{ ticket.ticketNo }}</p>
        </div>
        <SupportStatusTag :status="ticket.status" />
      </header>

      <BaseCard title="基本信息">
        <dl class="support-fields">
          <div><dt>单号</dt><dd>{{ ticket.ticketNo }}</dd></div>
          <div><dt>客户</dt><dd>{{ ticket.customer }}</dd></div>
          <div><dt>型号</dt><dd>{{ ticket.model ?? '—' }}</dd></div>
          <div><dt>固件版本</dt><dd>{{ ticket.fwVersion ?? '—' }}</dd></div>
          <div><dt>问题描述</dt><dd>{{ ticket.issue }}</dd></div>
          <div><dt>期望时间</dt><dd>{{ ticket.expectedAt ?? '—' }}</dd></div>
          <div><dt>联系人</dt><dd>{{ ticket.contact ?? '—' }}</dd></div>
          <div v-if="!isSales">
            <dt>优先级</dt>
            <dd><SupportPriorityTag :priority="ticket.priority" /></dd>
          </div>
          <div v-if="!isSales">
            <dt>档位</dt>
            <dd><SupportTierTag :tier="ticket.tier" /></dd>
          </div>
          <div class="field-wide"><dt>提交人</dt><dd>{{ submitterLabel }}</dd></div>
        </dl>
      </BaseCard>

      <section v-if="!isSales && internalFields.length > 0" class="internal-card" aria-label="内部评估">
        <header class="internal-card-head">
          <h2>内部评估</h2>
          <span class="internal-card-badge">🔒 仅内部可见</span>
        </header>
        <dl class="support-fields">
          <div v-for="field in internalFields" :key="field.label">
            <dt>{{ field.label }}</dt>
            <dd>{{ field.value }}</dd>
          </div>
        </dl>
      </section>

      <BaseCard title="事件时间线">
        <SupportTimeline :events="events" :user-names="userNames" />
      </BaseCard>

      <BaseCard title="操作">
        <SupportActions
          :ticket="ticket"
          :current-user="currentUser"
          :loading="actionLoading"
          @evaluate="handleEvaluate"
          @approve="handleApprove"
          @claim="handleClaim"
          @process="handleProcess"
          @submit-evidence="handleSubmitEvidence"
          @accept="handleAccept"
          @close="handleClose"
          @confirm="handleConfirm"
          @reopen="handleReopen"
        />
      </BaseCard>
    </template>
  </section>
</template>

<style scoped>

.internal-card {
  padding: 12px 14px;
  border: 1px solid #fcd34d;
  border-radius: var(--r-lg);
  background: #fffbeb;
  color: #1f2937;
}
.internal-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.internal-card-head h2 {
  font-size: 13px;
  font-weight: 600;
  color: #92400e;
}
.internal-card-badge {
  padding: 1px 8px;
  border: 1px solid #fcd34d;
  border-radius: 999px;
  background: #fef3c7;
  color: #92400e;
  font-size: 11px;
}
.support-detail {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.support-detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.support-detail-head h1 {
  font-size: 19px;
  font-weight: 600;
}

.support-detail-no {
  margin-top: 3px;
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--muted);
}

.support-fields {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.support-fields dt {
  font-size: 10px;
  color: var(--muted);
}

.support-fields dd {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.field-wide {
  grid-column: span 2;
}
</style>

~~~

### apps/web/src/components/support/SupportTimeline.vue
~~~
<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseTag from '../base/BaseTag.vue';
import type { SupportEvent } from '../../api/support';

const props = defineProps<{
  events: SupportEvent[];
  userNames?: Record<number, string>;
}>();

function operatorLabel(id: number): string {
  return props.userNames?.[id] ?? `用户 ${id}`;
}

const EVENT_LABEL: Record<string, string> = {
  created: '创建',
  status_changed: '状态变更',
};

const STATUS_LABEL: Record<string, string> = {
  pending_evaluation: '待评估',
  claimed: '已领取',
  processing: '处理中',
  pending_rd_acceptance: '待研发验收',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已作废',
};

function statusLabel(value: string | null): string {
  if (!value) return '—';
  return STATUS_LABEL[value] ?? value;
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}
</script>

<template>
  <section class="support-timeline">
    <BaseEmpty v-if="events.length === 0" description="暂无事件记录" />
    <ol v-else class="timeline-list">
      <li v-for="event in events" :key="event.id" class="timeline-item">
        <span class="timeline-dot" aria-hidden="true"></span>
        <div class="timeline-body">
          <div class="timeline-head">
            <BaseTag color="info" size="sm">
              {{ EVENT_LABEL[event.eventType] ?? event.eventType }}
            </BaseTag>
            <span class="timeline-status">
              {{ statusLabel(event.fromStatus) }} → {{ statusLabel(event.toStatus) }}
            </span>
            <span class="timeline-time">{{ formatTime(event.createdAt) }}</span>
          </div>
          <p class="timeline-meta">操作人：{{ operatorLabel(event.operatorId) }}</p>
          <p v-if="event.note" class="timeline-note">{{ event.note }}</p>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.support-timeline {
  display: flex;
  flex-direction: column;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-item {
  display: flex;
  gap: 9px;
}

.timeline-dot {
  width: 7px;
  height: 7px;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.timeline-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.timeline-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.timeline-status {
  font-size: 11px;
  color: var(--fg-2);
}

.timeline-time {
  font-size: 10px;
  color: var(--faint);
}

.timeline-meta,
.timeline-note {
  font-size: 10.5px;
  color: var(--muted);
}
</style>

~~~

### apps/web/src/components/support/SupportActions.vue
~~~
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import type { RoleCode } from '@rdw/shared';
import type { SupportTicket } from '../../api/support';

export interface SupportEvidencePayload {
  rootCause: string;
  action: string;
  verification: string;
}

const TIER_OPTIONS = ['S1', 'S2', 'S2L'] as const;
type SelectableTier = (typeof TIER_OPTIONS)[number];

const props = withDefaults(
  defineProps<{
    ticket: SupportTicket;
    currentUser: {
      id: number;
      roles: RoleCode[];
      permissions: string[];
    };
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  evaluate: [tier: SelectableTier];
  approve: [approve: boolean];
  claim: [];
  process: [];
  submitEvidence: [evidence: SupportEvidencePayload];
  accept: [];
  close: [];
  confirm: [];
  reopen: [];
}>();

const roles = computed(() => props.currentUser.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));
const isManagerOrBoss = computed(
  () => roles.value.includes('manager') || roles.value.includes('boss'),
);
const hasPerm = (code: string): boolean =>
  props.currentUser.permissions.includes(code) ||
  props.currentUser.permissions.includes('*');

function isSelectableTier(value: string): value is SelectableTier {
  return value === 'S1' || value === 'S2' || value === 'S2L';
}

const selectedTier = ref<SelectableTier>('S2');
watch(
  () => props.ticket.tier,
  (tier) => {
    selectedTier.value = isSelectableTier(tier) ? tier : 'S2';
  },
  { immediate: true },
);

const evidence = reactive<SupportEvidencePayload>({
  rootCause: '',
  action: '',
  verification: '',
});

let evidenceTicketId: string | undefined;
watch(
  () => props.ticket.id,
  (id) => {
    if (evidenceTicketId !== id) {
      evidenceTicketId = id;
      evidence.rootCause = '';
      evidence.action = '';
      evidence.verification = '';
    }
  },
  { immediate: true },
);

const canEvaluate = computed(
  () =>
    !isSales.value &&
    props.ticket.status === 'pending_evaluation' &&
    hasPerm('support.evaluate'),
);

const canApprove = computed(
  () =>
    props.ticket.tier === 'S2' &&
    props.ticket.tierStatus === 'pending' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClaim = computed(
  () =>
    props.ticket.status === 'pending_evaluation' &&
    props.ticket.assigneeId == null &&
    hasPerm('support.claim'),
);

const canProcess = computed(
  () =>
    props.ticket.status === 'claimed' &&
    props.ticket.assigneeId === props.currentUser.id &&
    (hasPerm('support.claim') || hasPerm('support.assign')),
);

const evidenceComplete = computed(
  () =>
    Boolean(evidence.rootCause.trim()) &&
    Boolean(evidence.action.trim()) &&
    Boolean(evidence.verification.trim()),
);

const canSubmitEvidence = computed(
  () =>
    props.ticket.status === 'processing' &&
    props.ticket.assigneeId === props.currentUser.id &&
    hasPerm('support.claim'),
);

const canAccept = computed(
  () =>
    props.ticket.status === 'pending_rd_acceptance' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClose = computed(
  () =>
    props.ticket.status === 'pending_review' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const isOwnSubmitter = computed(
  () =>
    props.ticket.submitterId === undefined ||
    props.ticket.submitterId === props.currentUser.id,
);

const canConfirm = computed(
  () =>
    isSales.value &&
    props.ticket.status === 'closed' &&
    props.ticket.confirmedAt == null &&
    props.ticket.submitterId === props.currentUser.id,
);

const withinReopenWindow = computed(() => {
  if (!props.ticket.confirmedAt) return true;
  const confirmed = new Date(props.ticket.confirmedAt).getTime();
  if (Number.isNaN(confirmed)) return true;
  return Date.now() - confirmed <= 7 * 24 * 60 * 60 * 1000;
});

const canReopen = computed(
  () =>
    isSales.value &&
    isOwnSubmitter.value &&
    props.ticket.status === 'closed' &&
    withinReopenWindow.value,
);
</script>

<template>
  <div class="support-actions">
    <template v-if="canEvaluate">
      <label class="tier-select">
        <span>档位</span>
        <select v-model="selectedTier" :disabled="loading">
          <option v-for="tier in TIER_OPTIONS" :key="tier" :value="tier">
            {{ tier }}
          </option>
        </select>
      </label>
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="loading"
        :loading="loading"
        @click="emit('evaluate', selectedTier)"
      >
        评估档位
      </BaseButton>
    </template>

    <template v-if="canApprove">
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="loading"
        :loading="loading"
        @click="emit('approve', true)"
      >
        审批通过
      </BaseButton>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="loading"
        @click="emit('approve', false)"
      >
        驳回
      </BaseButton>
    </template>

    <BaseButton
      v-if="canClaim"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
      @click="emit('claim')"
    >
      认领
    </BaseButton>

    <BaseButton
      v-if="canProcess"
      type="button"
      variant="secondary"
      size="sm"
      :disabled="loading"
      @click="emit('process')"
    >
      开始处理
    </BaseButton>

    <template v-if="canSubmitEvidence">
      <div class="evidence-form">
        <label>
          <span>根因</span>
          <textarea v-model="evidence.rootCause" :disabled="loading"></textarea>
        </label>
        <label>
          <span>处理动作</span>
          <textarea v-model="evidence.action" :disabled="loading"></textarea>
        </label>
        <label>
          <span>验证结果</span>
          <textarea v-model="evidence.verification" :disabled="loading"></textarea>
        </label>
      </div>
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="loading || !evidenceComplete"
        :loading="loading"
        @click="
          emit('submitEvidence', {
            rootCause: evidence.rootCause,
            action: evidence.action,
            verification: evidence.verification,
          })
        "
      >
        提交处理证据
      </BaseButton>
      <p v-if="!evidenceComplete" class="support-actions-hint">
        需先填写根因、处理动作、验证结果三项证据
      </p>
    </template>

    <BaseButton
      v-if="canAccept"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
      @click="emit('accept')"
    >
      研发验收
    </BaseButton>

    <BaseButton
      v-if="canClose"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
      @click="emit('close')"
    >
      关闭
    </BaseButton>

    <BaseButton
      v-if="canConfirm"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
      @click="emit('confirm')"
    >
      销售确认
    </BaseButton>

    <BaseButton
      v-if="canReopen"
      type="button"
      variant="secondary"
      size="sm"
      :disabled="loading"
      @click="emit('reopen')"
    >
      重开
    </BaseButton>
  </div>
</template>

<style scoped>
.support-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.support-actions-hint {
  flex-basis: 100%;
  margin: 0;
  font-size: 10.5px;
  color: var(--state-warning);
}

.tier-select {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--muted);
}

.tier-select select {
  padding: 4px 6px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm, 4px);
  background: var(--bg);
  color: var(--fg);
  font: inherit;
  font-size: 11.5px;
}

.evidence-form {
  flex-basis: 100%;
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 2px 0 4px;
}

.evidence-form label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11px;
  color: var(--muted);
}

.evidence-form textarea {
  min-height: 64px;
  resize: vertical;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm, 4px);
  background: var(--bg);
  color: var(--fg);
  font: inherit;
  font-size: 12px;
}

.evidence-form textarea:disabled {
  background: var(--muted-bg, #f5f5f5);
}
</style>

~~~

### apps/web/src/components/support/SupportStatusTag.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseTag from '../base/BaseTag.vue';
import type { SupportTicketStatus } from '../../api/support';

const props = defineProps<{
  status: SupportTicketStatus | string;
}>();

const MAP: Record<string, { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' }> = {
  pending_evaluation: { label: '待评估', color: 'default' },
  claimed: { label: '已领取', color: 'info' },
  processing: { label: '处理中', color: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', color: 'warning' },
  pending_review: { label: '待审核', color: 'info' },
  closed: { label: '已关闭', color: 'success' },
  cancelled: { label: '已作废', color: 'danger' },
};

const meta = computed(
  () => MAP[props.status] ?? { label: props.status, color: 'default' as const },
);
</script>

<template>
  <BaseTag :color="meta.color" size="sm">{{ meta.label }}</BaseTag>
</template>

~~~

### apps/web/src/components/support/SupportPriorityTag.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseTag from '../base/BaseTag.vue';

const props = defineProps<{
  priority: string;
}>();

const COLOR: Record<string, 'danger' | 'warning' | 'primary' | 'default'> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'default',
};

const color = computed(() => COLOR[props.priority] ?? 'default');
</script>

<template>
  <BaseTag :color="color" size="sm">{{ priority }}</BaseTag>
</template>

~~~

### apps/web/src/components/support/SupportTierTag.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseTag from '../base/BaseTag.vue';

const props = defineProps<{
  tier: string;
}>();

const MAP: Record<string, { label: string; color: 'danger' | 'warning' | 'primary' | 'info' }> = {
  S1: { label: 'S1', color: 'danger' },
  S2: { label: 'S2', color: 'warning' },
  S2L: { label: 'S2L', color: 'primary' },
  PROJECT: { label: '项目支持', color: 'info' },
};

const meta = computed(
  () => MAP[props.tier] ?? { label: props.tier, color: 'info' as const },
);
</script>

<template>
  <BaseTag :color="meta.color" size="sm">{{ meta.label }}</BaseTag>
</template>

~~~

### apps/web/src/api/support.ts
~~~
import { get, post } from './client';

export type SupportTicketStatus =
  | 'pending_evaluation'
  | 'claimed'
  | 'processing'
  | 'pending_rd_acceptance'
  | 'pending_review'
  | 'closed'
  | 'cancelled';

export type SupportTicketPriority = 'P0' | 'P1' | 'P2' | 'P3';
export type SupportTicketTier = 'S1' | 'S2' | 'S2L' | 'PROJECT';

export interface SupportTicket {
  id: string;
  ticketNo: string;
  title: string;
  customer: string;
  model: string | null;
  fwVersion: string | null;
  issue: string;
  repro: string | null;
  expectedAt: string | null;
  contact: string | null;
  priority: SupportTicketPriority;
  tier: SupportTicketTier;
  status: SupportTicketStatus;
  tierStatus?: string | null;
  submitterId?: number;
  assigneeId?: number | null;
  rootCause?: string | null;
  action?: string | null;
  verification?: string | null;
  isInternal?: boolean;
  isDuplicate?: boolean;
  confirmedAt?: string | null;
  submitterName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportTicketInput {
  customer: string;
  model: string;
  fw_version: string;
  issue: string;
  repro: string;
  expected_at: string;
  contact: string;
  priority: SupportTicketPriority;
  tier: 'S1' | 'S2' | 'S2L' | 'project';
}

export interface SupportTicketListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  priority?: string;
  tier?: string;
  keyword?: string;
  scope?: 'mine' | 'all';
}

export interface SupportTicketListResponse {
  items: SupportTicket[];
  page: number;
  pageSize: number;
  total: number;
}

interface SupportTicketApiRow {
  id: number;
  ticketNo: string;
  title?: string;
  customer: string;
  model: string | null;
  fwVersion: string | null;
  issue: string;
  repro: string | null;
  expectedAt: string | null;
  contact: string | null;
  priority: string;
  tier: string;
  status: string;
  tierStatus?: string | null;
  submitterId?: number;
  assigneeId?: number | null;
  rootCause?: string | null;
  action?: string | null;
  verification?: string | null;
  isInternal?: boolean;
  isDuplicate?: boolean;
  confirmedAt?: string | null;
  submitterName?: string;
  createdAt: string;
  updatedAt: string;
}

function toTicket(row: SupportTicketApiRow): SupportTicket {
  return {
    id: String(row.id),
    ticketNo: row.ticketNo,
    title: row.title ?? row.issue,
    customer: row.customer,
    model: row.model,
    fwVersion: row.fwVersion,
    issue: row.issue,
    repro: row.repro,
    expectedAt: row.expectedAt,
    contact: row.contact,
    priority: row.priority as SupportTicketPriority,
    tier: (row.tier === 'PROJECT' ? 'PROJECT' : row.tier) as SupportTicketTier,
    status: row.status as SupportTicketStatus,
    ...(row.tierStatus !== undefined ? { tierStatus: row.tierStatus } : {}),
    ...(row.submitterId !== undefined ? { submitterId: row.submitterId } : {}),
    ...(row.assigneeId !== undefined ? { assigneeId: row.assigneeId } : {}),
    ...(row.rootCause !== undefined ? { rootCause: row.rootCause } : {}),
    ...(row.action !== undefined ? { action: row.action } : {}),
    ...(row.verification !== undefined
      ? { verification: row.verification }
      : {}),
    ...(row.isInternal !== undefined ? { isInternal: row.isInternal } : {}),
    ...(row.isDuplicate !== undefined
      ? { isDuplicate: row.isDuplicate }
      : {}),
    ...(row.confirmedAt !== undefined ? { confirmedAt: row.confirmedAt } : {}),
    submitterName: row.submitterName ?? '',
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listSupportTickets(
  params: SupportTicketListParams = {},
): Promise<SupportTicketListResponse> {
  const response = await get<{
    items: SupportTicketApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/support/tickets', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
      ...(params.priority ? { priority: params.priority } : {}),
      ...(params.tier ? { tier: params.tier } : {}),
      ...(params.keyword ? { keyword: params.keyword } : {}),
      scope: params.scope ?? 'mine',
    },
  });
  return {
    items: (response.items ?? []).map(toTicket),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function getSupportTicket(id: string): Promise<SupportTicket> {
  const row = await get<SupportTicketApiRow>(
    `/support/tickets/${encodeURIComponent(id)}`,
  );
  return toTicket(row);
}

export function createSupportTicket(
  input: CreateSupportTicketInput,
): Promise<SupportTicket> {
  return post<SupportTicket>('/support/tickets', { body: input });
}

export interface SupportEvent {
  id: number;
  ticketId: number;
  eventType: string;
  fromStatus: string | null;
  toStatus: string;
  operatorId: number;
  note: string | null;
  createdAt: string;
}

export async function getSupportEvents(id: string): Promise<SupportEvent[]> {
  const rows = await get<
    Array<{
      id: number;
      ticketId: number;
      eventType: string;
      fromStatus: string | null;
      toStatus: string;
      operatorId: number;
      note: string | null;
      createdAt: string;
    }>
  >(`/support/tickets/${encodeURIComponent(id)}/events`);
  return rows;
}

export type SupportTransitionTarget =
  | 'pending_evaluation'
  | 'claimed'
  | 'processing'
  | 'pending_rd_acceptance'
  | 'pending_review'
  | 'closed'
  | 'cancelled';

export function transitionTicket(
  id: string,
  to: SupportTransitionTarget,
  note?: string,
): Promise<unknown> {
  return post(`/support/tickets/${encodeURIComponent(id)}/transition`, {
    body: {
      to,
      ...(note !== undefined ? { note } : {}),
    },
  });
}

export function claimSupportTicket(id: string): Promise<unknown> {
  return transitionTicket(id, 'claimed');
}

export function startSupportTicket(id: string): Promise<unknown> {
  return transitionTicket(id, 'processing');
}

export function submitSupportAcceptance(
  id: string,
  evidence: { rootCause: string; action: string; verification: string },
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/evidence`, {
    body: {
      root_cause: evidence.rootCause,
      action: evidence.action,
      verification: evidence.verification,
    },
  });
}

export function approveTier(
  id: string,
  approve: boolean,
  reason?: string,
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/tier/approve`, {
    body: {
      approve,
      ...(reason !== undefined ? { reason } : {}),
    },
  });
}

export function confirmSupportTicket(id: string): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/confirm`, {
    body: { confirmed: true },
  });
}

export function reopenSupportTicket(id: string, reason: string): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/reopen`, {
    body: { reason },
  });
}

export function evaluateTier(
  id: string,
  tier?: 'S1' | 'S2' | 'S2L',
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/tier/evaluate`, {
    body: { tier },
  });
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

### apps/web/src/stores/session.ts
~~~
import type { RoleCode } from '@rdw/shared';
import { defineStore } from 'pinia';
import {
  getMe as getMeApi,
  login as loginApi,
  logout as logoutApi,
  type LoginPayload,
  type LoginResponse,
  type MeResponse,
} from '../api/auth';

export interface SessionUser {
  id: number;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}

const ROLE_CODES: readonly string[] = ['boss', 'manager', 'group_leader', 'engineer', 'sales_ops'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === 'string' && ROLE_CODES.includes(value);
}

function parseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

function parseScopes(value: unknown): Record<string, string> {
  if (!isRecord(value)) {
    return {};
  }
  const scopes: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string') {
      scopes[key] = item;
    }
  }
  return scopes;
}

function parseSessionUser(value: unknown): SessionUser {
  if (!isRecord(value)) {
    throw new Error('无效的用户响应');
  }

  const id = value.id;
  const username = value.username;
  const displayName = value.displayName;
  const mustChangePassword = value.mustChangePassword;

  if (
    typeof id !== 'number' ||
    typeof username !== 'string' ||
    typeof displayName !== 'string' ||
    typeof mustChangePassword !== 'boolean'
  ) {
    throw new Error('无效的用户字段');
  }

  return { id, username, displayName, mustChangePassword };
}

function parseMeResponse(value: unknown): {
  user: SessionUser;
  roles: RoleCode[];
  permissions: string[];
  scopes: Record<string, string>;
} {
  if (!isRecord(value) || !isRecord(value.user)) {
    throw new Error('无效的 /auth/me 响应');
  }

  return {
    user: parseSessionUser(value.user),
    roles: Array.isArray(value.roles) ? value.roles.filter(isRoleCode) : [],
    permissions: parseStringArray(value.permissions),
    scopes: parseScopes(value.scopes),
  };
}

export const useSessionStore = defineStore('session', {
  state: () => ({
    user: null as SessionUser | null,
    roles: [] as RoleCode[],
    permissions: [] as string[],
    scopes: {} as Record<string, string>,
    loading: false,
  }),
  getters: {
    isLoggedIn: (state) => state.user !== null,
  },
  actions: {
    async fetchMe(): Promise<void> {
      this.loading = true;
      try {
        const data: MeResponse = await getMeApi();
        const parsed = parseMeResponse(data);
        this.user = parsed.user;
        this.roles = parsed.roles;
        this.permissions = parsed.permissions;
        this.scopes = parsed.scopes;
      } catch (error) {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
        throw error;
      } finally {
        this.loading = false;
      }
    },
    async login(payload: LoginPayload): Promise<void> {
      this.loading = true;
      try {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};

        const loginResponse: LoginResponse = await loginApi(payload);
        this.user = parseSessionUser(loginResponse.user);

        if (Array.isArray(loginResponse.roles)) {
          this.roles = loginResponse.roles.filter(isRoleCode);
        }

        const meData: MeResponse = await getMeApi();
        const parsed = parseMeResponse(meData);
        this.user = parsed.user;
        this.roles = parsed.roles;
        this.permissions = parsed.permissions;
        this.scopes = parsed.scopes;
      } catch (error) {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
        throw error;
      } finally {
        this.loading = false;
      }

      const { router } = await import('../router');
      await router.push('/');
    },
    async logout(): Promise<void> {
      try {
        await logoutApi();
      } catch {
        // 即使服务端登出失败也清理本地状态，避免残留登录态。
      } finally {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
      }

      try {
        const { router } = await import('../router');
        await router.push('/login');
      } catch {
        // 路由跳转失败不抛出，避免本地清理后被误判为登出失败。
      }
    },
    hasPermission(code: string): boolean {
      return this.permissions.includes(code) || this.permissions.includes('*');
    },
  },
});

~~~