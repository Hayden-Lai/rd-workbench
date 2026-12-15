# EP-01 第 0 轮 product 提示词（2026-12-15 16:26:27 北京时间）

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

# EP-01 工作台首页（含销售首页补内容）迁移到 Element Plus
页面：apps/web/src/views/DashboardView.vue（路由 /，按角色显示：boss/manager/group_leader/engineer/sales_ops）及 components/dashboard/*（RealtimeScoreCard、RoleMetrics、TaskListCard、TodoCard）。
要做：
1. 顶部一排指标卡（el-card shadow=never 或自写卡片样式用 CSS 变量，大数字 + 小标题 + 可点击跳转），待办「我待处理」用 el-card + 紧凑列表（行：小圆点状态 + 标题 + 右侧日期/标签，整行可点跳详情）；本月任务列表用 el-table 紧凑样式；加载用 el-skeleton，空状态用 el-empty 写明原因和下一步按钮，错误用 el-alert + 「重试」按钮。
2. 销售（sales_ops，何晓琳）首页目前为空：补内容——「我提交的支持单」最近 5 条（走现有 api/support.ts 已有的列表函数，scope=mine，不新增接口）、「内容需求」最近 5 条（走 api/content.ts 已有函数）、两个快捷按钮「提交支持单」（跳 /support/new）「新建内容需求」（跳现有内容需求页）。销售首页任何位置不得出现个人分数、验收、结算、积分相关数据或入口。具体用哪个函数名以 context 里 api 文件原文为准，规格里必须原样贴出这些函数签名与返回类型。
3. 按钮规则同公共约定；首页上不放危险操作。无权限入口 v-if 隐藏。
4. 测试：更新 DashboardView.spec.ts 与 dashboard-api.spec.ts（如需）；新增：销售首页渲染两个列表与两个快捷按钮、销售首页不含「积分」「验收」「结算」字样；空状态；错误态点击重试再次请求。
不准动：AppShell、router、stores、api 目录文件、其他 views。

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

### apps/web/src/views/DashboardView.vue
~~~
<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseSkeleton from '../components/base/BaseSkeleton.vue';
import PageHeader from '../components/base/PageHeader.vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import type { DashboardData } from '../api/dashboard';
import type { MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';

const StructureChart = defineAsyncComponent(
  () => import('../components/charts/StructureChart.vue'),
);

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
const showRealtime = computed(() => role.value !== 'sales_ops');
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);

const structureData = computed(() => {
  const current = points.value;
  if (!current) return [];
  return [
    { category: 'A' as const, actual: current.a, planned: current.planCaps?.a ?? 0 },
    { category: 'B' as const, actual: current.b, planned: current.planCaps?.b ?? 0 },
    { category: 'C' as const, actual: current.c, planned: current.planCaps?.c ?? 0 },
    { category: 'D' as const, actual: current.d, planned: current.planCaps?.d ?? 0 },
  ];
});

const hasStructureData = computed(() =>
  structureData.value.some((item) => item.actual > 0 || item.planned > 0),
);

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
    const dashboardPromise = import('../api/dashboard').then((module) =>
      module.getDashboard(),
    );
    const myPointsPromise = canViewPoints.value
      ? import('../api/points')
          .then((module) => module.getMyPoints())
          .catch((cause: unknown) => {
            if (cause instanceof ApiError && cause.status === 403) {
              return null;
            }
            throw cause;
          })
      : Promise.resolve(null);
    const [dashboard, myPoints] = await Promise.all([
      dashboardPromise,
      myPointsPromise,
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

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <PageHeader title="工作台" description="本月概览与待办" />

    <div v-if="loading" class="dashboard-skeleton" aria-busy="true">
      <BaseSkeleton :lines="8" />
    </div>

    <BaseEmpty v-else-if="forbidden" description="没有查看工作台的权限" />

    <BaseError
      v-else-if="error"
      retryable
      :description="error"
      @retry="load"
    />

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" />

      <div class="dashboard-grid">
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="loading"
          />
          <TaskListCard :tasks="data.tasks" :role="role" />
        </div>

        <div class="dashboard-right">
          <RealtimeScoreCard
            v-if="showRealtime"
            :realtime="points?.realtime ?? null"
          />

          <section v-if="showRealtime && points" class="dashboard-chart">
            <h2>积分结构（A/B/C/D 实得 vs 计划）</h2>
            <StructureChart v-if="hasStructureData" :data="structureData" />
            <BaseEmpty
              v-else
              class="dashboard-chart-empty"
              description="暂无积分数据"
            />
          </section>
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
}

.dashboard-skeleton {
  padding: 4px 0;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(240px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.dashboard-chart {
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.dashboard-chart h2 {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 6px;
}

.dashboard-chart-empty {
  min-height: 150px;
  padding: 12px 0;
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>

~~~

### apps/web/src/views/DashboardView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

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
  return mount(DashboardView, { global: { plugins: [pinia] } });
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
    const roles: RoleCode[] = ['engineer', 'group_leader', 'manager', 'boss'];
    for (const role of roles) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(true);
      wrapper.unmount();
    }

    mockedDashboard.mockResolvedValue(SALES_DATA);
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
    expect(sales.text()).toContain('我的支持单');
    expect(sales.text()).not.toContain('本月积分');
  });
});

describe('realtime card', () => {
  it('显示四层、预计上限与过程参考文案', () => {
    const wrapper = mount(RealtimeScoreCard, {
      props: { realtime: POINTS_DATA.realtime },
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
});

~~~

### apps/web/src/components/dashboard/RealtimeScoreCard.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from '../base/BaseCard.vue';
import BaseSkeleton from '../base/BaseSkeleton.vue';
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
  <BaseCard title="实时积分" data-testid="realtime-score">
    <BaseSkeleton v-if="loading" :lines="4" />
    <template v-else>
      <div class="realtime-layers">
        <div v-for="layer in layers" :key="layer.key" class="realtime-layer">
          <span class="realtime-label">{{ layer.label }}</span>
          <span class="realtime-value">{{ layer.value }}</span>
        </div>
      </div>
      <div class="realtime-total">
        <span>预计上限</span>
        <strong>{{ estimatedTotal }}</strong>
      </div>
      <p class="realtime-note">过程参考，以结算为准</p>
    </template>
  </BaseCard>
</template>

<style scoped>
.realtime-layers {
  display: flex;
  flex-direction: column;
  gap: 8px;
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

~~~

### apps/web/src/components/dashboard/RoleMetrics.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import type { DashboardMetric } from '../../api/dashboard';

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <article v-for="metric in visibleMetrics" :key="metric.key" class="metric-card">
      <div class="metric-label">{{ metric.label }}</div>
      <div v-if="loading" class="metric-skeleton" aria-label="加载中"></div>
      <div v-else class="metric-value">
        {{ metric.value }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
      </div>
    </article>
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 15px 17px;
  min-width: 0;
}

.metric-label {
  font-size: 10.5px;
  color: var(--muted);
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1.15;
  font-weight: 550;
  margin-top: 8px;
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

.metric-skeleton {
  height: 32px;
  margin-top: 8px;
  border-radius: 6px;
  background: var(--surface-3);
  animation: metric-pulse 1.4s ease-in-out infinite;
}

@keyframes metric-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

~~~

### apps/web/src/components/dashboard/TaskListCard.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from '../base/BaseCard.vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseSkeleton from '../base/BaseSkeleton.vue';
import type { TaskSummary } from '../../api/dashboard';

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const emptyDescription = computed(() =>
  props.role === 'sales_ops' ? '暂无支持单或内容需求' : '暂无本月任务',
);

const emptyActionHref = computed(() =>
  props.role === 'sales_ops' ? '/support' : '/my-work',
);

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
</script>

<template>
  <BaseCard title="本月任务" data-testid="task-list-card">
    <BaseSkeleton v-if="loading" :lines="3" />
    <BaseEmpty v-else-if="tasks.length === 0" :description="emptyDescription">
      <template #actions>
        <a class="task-empty-action" :href="emptyActionHref">{{ emptyActionText }}</a>
      </template>
    </BaseEmpty>
    <ul v-else class="task-list">
      <li v-for="task in tasks" :key="task.id" class="task-item">
        <div class="task-main">
          <span class="task-title">{{ task.title }}</span>
          <span class="task-meta">
            {{ task.ownerName }} · 截止 {{ task.dueDate }}
          </span>
        </div>
        <div class="task-tags">
          <span class="tag tag-priority">{{ PRIORITY_LABEL[task.priority] ?? task.priority }}</span>
          <span class="tag">{{ STATUS_LABEL[task.status] ?? task.status }}</span>
        </div>
      </li>
    </ul>
  </BaseCard>
</template>

<style scoped>
.task-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.task-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.task-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-meta {
  font-size: 10.5px;
  color: var(--muted);
}

.task-tags {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.tag {
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  padding: 1px 6px;
  font-size: 10px;
  color: var(--muted);
}

.tag-priority {
  color: var(--accent);
  border-color: var(--accent-border);
}

.task-empty-action {
  font-size: 12px;
  color: var(--accent);
  font-weight: 550;
  text-decoration: none;
}

.task-empty-action:hover {
  text-decoration: underline;
}

.task-empty-action:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  text-decoration: none;
}
</style>

~~~

### apps/web/src/components/dashboard/TodoCard.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseSkeleton from '../base/BaseSkeleton.vue';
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

const moreHref = computed(() => {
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

const emptyActionHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16).replace('T', ' ');
  // 后端返回 UTC 时间，统一按北京时间显示
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total) ? result.total : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <section class="todo-card" data-testid="todo-card">
    <header class="todo-header">
      <div class="todo-header-left">
        <h2 class="todo-title">我待处理</h2>
        <span v-if="acceptanceReview" class="todo-total">共 {{ queueTotal }} 条</span>
      </div>
      <a :href="moreHref" class="todo-more">查看全部</a>
    </header>

    <div v-if="acceptanceReview">
      <BaseSkeleton v-if="loading || queueLoading" :lines="3" />
      <div v-else-if="queueError" class="todo-error" role="alert">
        <span>待验收列表加载失败</span>
        <button type="button" class="todo-retry" @click="loadQueue">重试</button>
      </div>
      <BaseEmpty v-else-if="queueItems.length === 0" :description="emptyDescription">
        <template #actions>
          <a class="todo-action" :href="emptyActionHref">{{ emptyActionText }}</a>
        </template>
      </BaseEmpty>
      <ul v-else class="todo-list">
        <li v-for="item in queueItems" :key="item.taskId" class="todo-item">
          <div class="todo-item-main">
            <span class="todo-item-title">{{ item.title }}</span>
            <span class="todo-item-meta">
              {{ item.taskNo }} · {{ item.ownerName }} · 提交
              {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <a
            class="todo-item-link"
            :href="`/acceptance?taskId=${encodeURIComponent(item.taskId)}`"
          >
            去验收
          </a>
        </li>
      </ul>
    </div>

    <template v-else>
      <BaseSkeleton v-if="loading" :lines="3" />
      <BaseEmpty v-else-if="todoTasks.length === 0" :description="emptyDescription">
        <template #actions>
          <a class="todo-action" :href="emptyActionHref">{{ emptyActionText }}</a>
        </template>
      </BaseEmpty>
      <ul v-else class="todo-list">
        <li v-for="task in todoTasks" :key="task.id" class="todo-item">
          <a
            class="todo-item-main todo-item-main--link"
            :href="role === 'sales_ops' ? '/support' : `/tasks/${task.id}`"
          >
            <span class="todo-item-title">{{ task.title }}</span>
            <span class="todo-item-meta">
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </a>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.todo-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 14px 16px;
  min-width: 0;
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 14px;
  font-weight: 650;
}

.todo-total {
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  padding: 2px 8px;
  border-radius: 999px;
}

.todo-more {
  font-size: 11.5px;
  color: var(--accent);
  font-weight: 550;
  flex-shrink: 0;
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
  justify-content: space-between;
  gap: 12px;
  padding: 9px 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.todo-item-main--link:hover {
  color: var(--accent);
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
  font-size: 11px;
  color: var(--accent);
  font-weight: 550;
  flex-shrink: 0;
  text-decoration: none;
}

.todo-action {
  font-size: 12px;
  color: var(--accent);
  font-weight: 550;
  text-decoration: none;
}

.todo-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--state-danger);
  font-size: 12px;
  padding: 9px 11px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.todo-retry {
  border: 0;
  background: none;
  color: var(--accent);
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.todo-card a:hover,
.todo-more:hover,
.todo-item-link:hover {
  text-decoration: underline;
}

.todo-card a:focus-visible,
.todo-retry:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  text-decoration: none;
}
</style>

~~~

### apps/web/src/components/dashboard/dashboard-api.spec.ts
~~~
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../api/client', () => ({
  get: vi.fn(),
}));

import { get } from '../../api/client';
import { getDashboard } from '../../api/dashboard';
import { getMyPoints } from '../../api/points';

const mockedGet = vi.mocked(get);

describe('dashboard api', () => {
  it('请求后端实际工作台与积分路径', async () => {
    mockedGet.mockImplementation(async (path: string) => {
      if (path === '/dashboard/metrics') {
        return { role: 'engineer', cards: { monthTasks: 1 } };
      }
      if (path === '/dashboard/tasks') {
        return {
          items: [
            {
              id: 1,
              task_no: 'T-1',
              title: '任务',
              status: 'active',
              priority: 'P1',
              due_date: '2026-12-20',
              owner_name: '张三',
            },
          ],
          page: 1,
          pageSize: 8,
          total: 1,
        };
      }
      if (path === '/points/summary') {
        return {
          aPoints: 1,
          bPoints: 2,
          cPoints: 3,
          dPoints: 4,
          totalPoints: 10,
          aCompletionRate: 100,
          aShare: 10,
          feedback: 'normal',
          realtime: {
            settled: 0,
            confirmed: 5,
            pending: 5,
            estimatedMax: 0,
          },
        };
      }
      throw new Error(`unexpected path ${path}`);
    });

    const dashboard = await getDashboard('2026-12');
    expect(dashboard.metrics[0]).toMatchObject({ key: 'monthTasks', value: 1 });
    expect(dashboard.tasks[0]).toMatchObject({ taskNo: 'T-1', ownerName: '张三' });

    const points = await getMyPoints('2026-12');
    expect(points).toMatchObject({ total: 10, a: 1 });
    expect(points.realtime.estimatedTotal).toBe(10);

    const paths = mockedGet.mock.calls.map((call) => call[0]);
    expect(paths).toContain('/dashboard/metrics');
    expect(paths).toContain('/dashboard/tasks');
    expect(paths).toContain('/points/summary');
  });
});

~~~

### apps/web/src/api/dashboard.ts
~~~
import { get } from './client';

export interface DashboardMetric {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
  trend?: 'up' | 'down' | 'flat';
}

export interface TaskSummary {
  id: number;
  taskNo: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  ownerName: string;
}

export interface DashboardData {
  metrics: DashboardMetric[];
  tasks: TaskSummary[];
}

const METRIC_LABELS: Record<string, string> = {
  monthTasks: '本月任务',
  completed: '本月完成',
  points: '本月积分',
  pendingAcceptance: '待验收',
  teamTasks: '团队任务',
  completionRate: '完成率',
  teamPoints: '团队积分',
  companyTasks: '全公司任务',
  companyPoints: '全公司积分',
  supportTickets: '我的支持单',
  pendingConfirm: '待确认',
  contentDemands: '我的内容需求',
  pendingProcess: '待处理',
};

const UNITS: Record<string, string> = {
  points: '分',
  teamPoints: '分',
  companyPoints: '分',
  completionRate: '%',
};

interface MetricsResponse {
  role: string;
  cards: Record<string, number | string>;
}

interface TasksResponse {
  items: Array<{
    id: number;
    task_no: string;
    title: string;
    status: string;
    priority: string;
    due_date: string;
    owner_name: string;
  }>;
  page: number;
  pageSize: number;
  total: number;
}

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export async function getDashboard(month?: string): Promise<DashboardData> {
  const targetMonth = month ?? currentMonth();
  const [metrics, tasks] = await Promise.all([
    get<MetricsResponse>('/dashboard/metrics', { query: { month: targetMonth } }),
    get<TasksResponse>('/dashboard/tasks', {
      query: { month: targetMonth, page: 1, pageSize: 8 },
    }),
  ]);

  return {
    metrics: Object.entries(metrics.cards).map(([key, value]) => ({
      key,
      label: METRIC_LABELS[key] ?? key,
      value,
      ...(UNITS[key] ? { unit: UNITS[key] } : {}),
    })),
    tasks: tasks.items.map((item) => ({
      id: item.id,
      taskNo: item.task_no,
      title: item.title,
      status: item.status,
      priority: item.priority,
      dueDate: item.due_date,
      ownerName: item.owner_name,
    })),
  };
}

export interface TeamLoad {
  userId: number;
  userName: string;
  orgUnit: string;
  capacity: number;
  plannedDays: number;
  loadRate: number;
  wipCount: number;
  overdueCount: number;
}

interface TeamLoadApiRow {
  user_id: number;
  user_name: string;
  org_unit: string;
  capacity: number;
  planned_days: number;
  load_rate: number;
  wip_count: number;
  overdue_count: number;
}

export async function getTeamLoad(month?: string): Promise<TeamLoad[]> {
  const rows = await get<TeamLoadApiRow[]>('/dashboard/team-load', {
    query: { month: month ?? currentMonth() },
  });
  return rows.map((row) => ({
    userId: row.user_id,
    userName: row.user_name,
    orgUnit: row.org_unit,
    capacity: row.capacity,
    plannedDays: row.planned_days,
    loadRate: row.load_rate,
    wipCount: row.wip_count,
    overdueCount: row.overdue_count,
  }));
}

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

### apps/web/src/api/content.ts
~~~
import { del, get, patch, post } from './client';

export type ContentDemandStatus =
  | 'draft'
  | 'submitted'
  | 'pooled'
  | 'rejected'
  | 'withdrawn'
  | 'claimed'
  | 'executing'
  | 'pending_review'
  | 'published'
  | 'confirmed';

export type ContentDemandKind =
  | 'ARTICLE'
  | 'VIDEO'
  | 'TUTORIAL'
  | 'CASE_STUDY'
  | 'WHITEPAPER'
  | 'OTHER';

export interface ContentDemand {
  id: number;
  demandNo: string;
  title: string;
  audience: string | null;
  expectedAt: string | null;
  kind: ContentDemandKind;
  refs: string[];
  format: string | null;
  submitterId: number;
  status: ContentDemandStatus;
  reviewerId: number | null;
  claimerId: number | null;
  taskId: number | null;
  reviewResult: string | null;
  reviewReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentDemandListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  keyword?: string;
}

export interface ContentDemandListResponse {
  items: ContentDemand[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ContentDemandInput {
  title: string;
  audience: string;
  expectedAt: string;
  kind: ContentDemandKind;
  refs: string[];
  format: string;
}

export interface ContentReviewInput {
  result: 'approve' | 'reject';
  reason: string;
}

export async function listContentDemands(
  params: ContentDemandListParams = {},
): Promise<ContentDemandListResponse> {
  const response = await get<ContentDemandListResponse>('/content', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
    },
  });
  const keyword = params.keyword?.trim().toLowerCase();
  const items = keyword
    ? (response.items ?? []).filter(
        (item) =>
          item.demandNo.toLowerCase().includes(keyword) ||
          item.title.toLowerCase().includes(keyword),
      )
    : (response.items ?? []);
  return {
    items,
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export function getContentDemand(id: number): Promise<ContentDemand> {
  return get(`/content/${id}`);
}

export function createContentDemand(
  data: ContentDemandInput,
): Promise<ContentDemand> {
  return post('/content', { body: data });
}

export function updateContentDemand(
  id: number,
  data: Partial<ContentDemandInput>,
): Promise<ContentDemand> {
  return patch(`/content/${id}`, { body: data });
}

export function withdrawContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/withdraw`);
}

export function reviewContentDemand(
  id: number,
  data: ContentReviewInput,
): Promise<ContentDemand> {
  return post(`/content/${id}/review`, { body: data });
}

export function assignContentDemand(
  id: number,
  assigneeId: number,
): Promise<ContentDemand> {
  return post(`/content/${id}/assign`, { body: { assigneeId } });
}

export function claimContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/claim`);
}

export function confirmPublishContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/confirm`);
}

export function deleteContentDemand(id: number): Promise<void> {
  return del(`/content/${id}`);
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