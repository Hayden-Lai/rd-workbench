# EP-06 第 0 轮 product 提示词（2026-12-15 16:34:01 北京时间）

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

# EP-06 验收中心与证据详情迁移到 Element Plus
页面：apps/web/src/views/AcceptanceView.vue 与 components/acceptance/AcceptanceQueueTable.vue、RejectDialog.vue、EvidenceDialog.vue（acceptanceApi.ts 与 acceptance.spec.ts 里的 spec 需更新；acceptanceApi.ts 本身不改）。
要做：
1. 队列 el-table（紧凑行，复选框批量，状态小圆点，逾期标红）；筛选条；分页。主按钮：行内「查看证据」，批量区「批量通过」（主按钮，需确认）；其余放「更多」。
2. 证据详情用 el-drawer（右侧抽屉）或 el-dialog：顶部任务信息、证据说明、附件列表；底部固定「通过」（主按钮，必须二次确认 confirmAction）和「打回」（红色，打回必须填意见，el-dialog + el-form，意见 ≥ 现有规则最少字数）。「通过」「批量通过」点击后先确认才请求（现有规则保持）。
3. 无权限（非经理/组长/BOSS）看不到验收中心入口按钮（路由守卫不改）；页面内无权限按钮 v-if 隐藏。无 window.prompt/confirm，不用 BaseModal。
4. 测试：更新 acceptance.spec.ts 中受影响的用例（保留用例名）；新增：通过需确认、打回意见为空禁用、批量通过确认后调用一次。
不准动：api 目录、acceptanceApi.ts、router、stores、其他 views。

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

### apps/web/src/views/AcceptanceView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseModal from '../components/base/BaseModal.vue';
import AcceptanceQueueTable from '../components/acceptance/AcceptanceQueueTable.vue';
import RejectDialog from '../components/acceptance/RejectDialog.vue';
import EvidenceDialog from '../components/acceptance/EvidenceDialog.vue';
import {
  batchPass,
  getEvidence,
  getQueue,
  passTask,
  rejectTask,
  type AcceptanceAttachment,
  type AcceptanceQueueItem,
} from '../components/acceptance/acceptanceApi';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';

const { hasPermission } = usePermission();
const canReview = computed(() => hasPermission('acceptance.review'));

const items = ref<AcceptanceQueueItem[]>([]);
const selectedIds = ref<string[]>([]);
const loading = ref(false);
const error = ref('');
const status = ref('pending');
const search = ref('');
const notice = ref('');
const actionError = ref('');

const rejectVisible = ref(false);
const rejectTarget = ref<AcceptanceQueueItem | null>(null);
const evidenceVisible = ref(false);
const evidenceTaskId = ref('');
const evidenceData = ref<{
  text: string;
  version: number;
  attachments: AcceptanceAttachment[];
} | null>(null);

const passConfirmVisible = ref(false);
const passConfirmTarget = ref<AcceptanceQueueItem | null>(null);
const batchConfirmVisible = ref(false);
const pendingBatchIds = ref<string[]>([]);

const visibleItems = computed(() => {
  const keyword = search.value.trim().toLowerCase();
  if (!keyword) return items.value;
  return items.value.filter(
    (item) =>
      item.taskNo.toLowerCase().includes(keyword) ||
      item.title.toLowerCase().includes(keyword),
  );
});

const passConfirmText = computed(() => {
  const target = passConfirmTarget.value;
  return target ? `确认通过任务 ${target.taskNo} ${target.title} 的验收？` : '';
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canReview.value) return;
  loading.value = true;
  error.value = '';
  try {
    const response = await getQueue({ status: status.value, page: 1, pageSize: 100 });
    items.value = response.items;
    selectedIds.value = [];
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openPassConfirm(taskId: string): void {
  actionError.value = '';
  const target = visibleItems.value.find((item) => item.taskId === taskId) ?? null;
  if (!target) return;
  passConfirmTarget.value = target;
  passConfirmVisible.value = true;
}

async function executePass(taskId: string): Promise<void> {
  actionError.value = '';
  try {
    await passTask(taskId);
    notice.value = '已通过 1 项';
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function confirmPass(): Promise<void> {
  const target = passConfirmTarget.value;
  if (!target) return;
  passConfirmVisible.value = false;
  passConfirmTarget.value = null;
  await executePass(target.taskId);
}

function openBatchConfirm(): void {
  if (selectedIds.value.length === 0) return;
  actionError.value = '';
  pendingBatchIds.value = [...selectedIds.value];
  batchConfirmVisible.value = true;
}

async function executeBatchPass(taskIds: string[]): Promise<void> {
  actionError.value = '';
  try {
    const result = await batchPass(taskIds);
    notice.value = `已通过 ${result.accepted} 项，已排除 ${result.excludedSelf} 项自己的任务`;
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function confirmBatchPass(): Promise<void> {
  const taskIds = [...pendingBatchIds.value];
  pendingBatchIds.value = [];
  batchConfirmVisible.value = false;
  if (taskIds.length === 0) return;
  await executeBatchPass(taskIds);
}

function openReject(taskId: string): void {
  rejectTarget.value = visibleItems.value.find((item) => item.taskId === taskId) ?? null;
  rejectVisible.value = true;
}

async function confirmReject(reason: string): Promise<void> {
  if (!rejectTarget.value) return;
  actionError.value = '';
  try {
    await rejectTask(rejectTarget.value.taskId, reason);
    rejectVisible.value = false;
    notice.value = '已驳回 1 项';
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}


// 证据详情里固定显示「通过 / 打回」：仅待验收且有验收权限时
const canReviewEvidence = computed(
  () =>
    canReview.value &&
    status.value === 'pending' &&
    visibleItems.value.some((item) => item.taskId === evidenceTaskId.value),
);
function passFromEvidence(): void {
  evidenceVisible.value = false;
  openPassConfirm(evidenceTaskId.value);
}
function rejectFromEvidence(): void {
  evidenceVisible.value = false;
  openReject(evidenceTaskId.value);
}
async function openEvidence(taskId: string): Promise<void> {
  actionError.value = '';
  try {
    evidenceData.value = await getEvidence(taskId);
    evidenceTaskId.value = taskId;
    evidenceVisible.value = true;
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

onMounted(load);
</script>

<template>
  <section class="acceptance-view">
    <header class="acceptance-head">
      <div>
        <h1>验收中心</h1>
        <p class="acceptance-subtitle">审核待验收任务，查看证据并通过或驳回</p>
      </div>
    </header>

    <BaseEmpty
      v-if="!canReview"
      description="没有验收权限，无法访问验收中心"
    />

    <template v-else>
      <div class="acceptance-toolbar">
        <label class="acceptance-filter">
          <span>状态</span>
          <select v-model="status" @change="load">
            <option value="pending">待验收</option>
            <option value="accepted">已通过</option>
            <option value="rejected">已驳回</option>
          </select>
        </label>
        <input
          v-model="search"
          class="acceptance-search"
          type="search"
          placeholder="按任务编号或标题搜索"
        />
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :disabled="selectedIds.length === 0"
          @click="openBatchConfirm"
        >
          批量通过{{ selectedIds.length > 0 ? `（${selectedIds.length}）` : '' }}
        </BaseButton>
      </div>

      <p v-if="notice" class="acceptance-notice">{{ notice }}</p>
      <p v-if="actionError" class="acceptance-error" role="alert">{{ actionError }}</p>

      <BaseLoading v-if="loading" size="lg" text="验收队列加载中..." />
      <BaseError v-else-if="error" retryable :description="error" @retry="load" />
      <AcceptanceQueueTable
        v-else
        :items="visibleItems"
        :selected-ids="selectedIds"
        @pass="openPassConfirm"
        @reject="openReject"
        @view-evidence="openEvidence"
        @selection-change="selectedIds = $event"
      />
    </template>

    <BaseModal
      v-model:visible="passConfirmVisible"
      title="通过验收"
    >
      <p class="confirm-text">{{ passConfirmText }}</p>
      <template #footer>
        <BaseButton
          type="button"
          variant="secondary"
          size="sm"
          @click="passConfirmVisible = false"
        >
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          @click="confirmPass"
        >
          确认通过
        </BaseButton>
      </template>
    </BaseModal>

    <BaseModal
      v-model:visible="batchConfirmVisible"
      title="批量通过验收"
    >
      <p class="confirm-text">确认批量通过已选的 {{ pendingBatchIds.length }} 项任务？</p>
      <template #footer>
        <BaseButton
          type="button"
          variant="secondary"
          size="sm"
          @click="batchConfirmVisible = false"
        >
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          @click="confirmBatchPass"
        >
          确认通过
        </BaseButton>
      </template>
    </BaseModal>

    <RejectDialog
      :visible="rejectVisible"
      :task-title="rejectTarget?.title ?? ''"
      @confirm="confirmReject"
      @cancel="rejectVisible = false"
    />
    <EvidenceDialog
      v-model:visible="evidenceVisible"
      :evidence="evidenceData"
      :can-review="canReviewEvidence"
      @pass="passFromEvidence"
      @reject="rejectFromEvidence"
    />
  </section>
</template>

<style scoped>
.acceptance-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.acceptance-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.acceptance-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.acceptance-toolbar {
  display: flex;
  align-items: flex-end;
  gap: 9px;
  flex-wrap: wrap;
}

.acceptance-filter {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.acceptance-filter select,
.acceptance-search {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.acceptance-search {
  min-width: 220px;
}

.acceptance-notice {
  padding: 7px 10px;
  border: 1px solid var(--success-border);
  border-radius: var(--r-md);
  background: var(--success-soft);
  color: var(--state-success);
  font-size: 11px;
}

.acceptance-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.confirm-text {
  font-size: 12.5px;
  line-height: 1.6;
}
</style>

~~~

### apps/web/src/components/acceptance/AcceptanceQueueTable.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseLoading from '../base/BaseLoading.vue';
import BaseTag from '../base/BaseTag.vue';
import type { AcceptanceQueueItem } from './acceptanceApi';

const props = withDefaults(
  defineProps<{
    items: AcceptanceQueueItem[];
    loading?: boolean;
    selectedIds?: string[];
  }>(),
  { loading: false, selectedIds: () => [] },
);

const emit = defineEmits<{
  pass: [taskId: string];
  reject: [taskId: string];
  viewEvidence: [taskId: string];
  selectionChange: [ids: string[]];
}>();

const selected = computed(() => new Set(props.selectedIds));
const allSelected = computed(
  () => props.items.length > 0 && props.items.every((item) => selected.value.has(item.taskId)),
);

function toggleAll(event: Event): void {
  const checked = (event.target as HTMLInputElement).checked;
  emit(
    'selectionChange',
    checked ? props.items.map((item) => item.taskId) : [],
  );
}

function toggleOne(taskId: string, event: Event): void {
  const checked = (event.target as HTMLInputElement).checked;
  const next = new Set(props.selectedIds);
  if (checked) {
    next.add(taskId);
  } else {
    next.delete(taskId);
  }
  emit('selectionChange', [...next]);
}
</script>

<template>
  <BaseLoading v-if="loading" text="验收队列加载中..." />
  <BaseEmpty v-else-if="items.length === 0" description="暂无待验收任务" />
  <div v-else class="acceptance-table-wrap">
    <table class="acceptance-table">
      <thead>
        <tr>
          <th class="check-cell">
            <input
              type="checkbox"
              aria-label="全选"
              :checked="allSelected"
              @change="toggleAll"
            />
          </th>
          <th>任务编号</th>
          <th>标题</th>
          <th>负责人</th>
          <th>类别</th>
          <th>提交时间</th>
          <th>证据字数</th>
          <th>抽检</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.taskId">
          <td class="check-cell">
            <input
              type="checkbox"
              :aria-label="`选择 ${item.taskNo}`"
              :checked="selected.has(item.taskId)"
              @change="toggleOne(item.taskId, $event)"
            />
          </td>
          <td class="task-no">{{ item.taskNo }}</td>
          <td>{{ item.title }}</td>
          <td>{{ item.ownerName }}</td>
          <td>{{ item.category }}</td>
          <td>{{ item.submittedAt?.slice(0, 10) ?? '—' }}</td>
          <td>{{ [...item.evidenceText].length }}</td>
          <td>
            <BaseTag :color="item.sampled ? 'warning' : 'default'" size="sm">
              {{ item.sampled ? '抽中' : '未抽中' }}
            </BaseTag>
          </td>
          <td class="row-actions">
            <button type="button" class="mini-btn" @click="emit('viewEvidence', item.taskId)">
              查看证据
            </button>
            <button type="button" class="mini-btn mini-btn--primary" @click="emit('pass', item.taskId)">
              通过
            </button>
            <button type="button" class="mini-btn mini-btn--danger" @click="emit('reject', item.taskId)">
              驳回
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.acceptance-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.acceptance-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.acceptance-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.acceptance-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.acceptance-table tr:last-child td {
  border-bottom: 0;
}

.check-cell {
  width: 30px;
  text-align: center;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.row-actions {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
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

.mini-btn--primary {
  border-color: var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent);
}

.mini-btn--danger {
  border-color: var(--danger-border);
  background: var(--danger-soft);
  color: var(--state-danger);
}
</style>

~~~

### apps/web/src/components/acceptance/RejectDialog.vue
~~~
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import FormTextarea from '../form/FormTextarea.vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    taskTitle?: string;
  }>(),
  { visible: false, taskTitle: '' },
);

const emit = defineEmits<{
  confirm: [reason: string];
  cancel: [];
}>();

const reason = ref('');

const trimmed = computed(() => reason.value.trim());
const invalid = computed(() => trimmed.value.length === 0);

watch(
  () => props.visible,
  (value) => {
    if (value) {
      reason.value = '';
    }
  },
);

function confirm(): void {
  if (invalid.value) return;
  emit('confirm', trimmed.value);
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="驳回验收"
    :footer="false"
    @update:visible="!$event && emit('cancel')"
  >
    <div class="reject-dialog">
      <p v-if="taskTitle" class="reject-task">任务：{{ taskTitle }}</p>
      <FormTextarea v-model="reason" label="驳回原因" :rows="4" required />
      <p v-if="invalid" class="reject-error">驳回原因不能为空</p>
      <div class="reject-actions">
        <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="danger"
          size="sm"
          :disabled="invalid"
          @click="confirm"
        >
          确认驳回
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.reject-dialog {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.reject-task {
  font-size: 11px;
  color: var(--muted);
}

.reject-error {
  font-size: 10.5px;
  color: var(--state-danger);
}

.reject-actions {
  display: flex;
  justify-content: flex-end;
  gap: 7px;
}
</style>

~~~

### apps/web/src/components/acceptance/EvidenceDialog.vue
~~~
<script setup lang="ts">
import BaseButton from '../base/BaseButton.vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseModal from '../base/BaseModal.vue';
import {
  downloadAttachment,
  type AcceptanceAttachment,
} from './acceptanceApi';

withDefaults(
  defineProps<{
    canReview?: boolean;
    visible?: boolean;
    evidence?: {
      text: string;
      version: number;
      attachments: AcceptanceAttachment[];
    } | null;
  }>(),
  { visible: false, evidence: null, canReview: false },
);

const emit = defineEmits<{
  'update:visible': [value: boolean];
  pass: [];
  reject: [];
}>();

function formatSize(size: number): string {
  if (size <= 0) return '—';
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="证据详情"
    :footer="false"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="evidence-dialog">
      <template v-if="evidence">
        <div class="evidence-meta">版本 V{{ evidence.version }}</div>
        <p class="evidence-body">{{ evidence.text || '暂无证据文本' }}</p>

        <BaseEmpty
          v-if="evidence.attachments.length === 0"
          description="暂无附件"
        />
        <ul v-else class="attachment-list">
          <li v-for="attachment in evidence.attachments" :key="attachment.id">
            <span class="attachment-name">{{ attachment.originalName }}</span>
            <span class="attachment-size">{{ formatSize(attachment.size) }}</span>
            <BaseButton
              type="button"
              variant="secondary"
              size="sm"
              @click="downloadAttachment(attachment.id)"
            >
              下载
            </BaseButton>
          </li>
        </ul>
      </template>
      <BaseEmpty v-else description="暂无证据" />
      <div v-if="canReview" class="evidence-actions">
        <BaseButton type="button" variant="danger" size="sm" @click="emit('reject')">打回</BaseButton>
        <BaseButton type="button" variant="primary" size="sm" @click="emit('pass')">通过</BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.evidence-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}
.evidence-dialog {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.evidence-meta {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-body {
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  font-size: 11.5px;
  white-space: pre-wrap;
  max-height: 260px;
  overflow-y: auto;
}

.attachment-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.attachment-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  font-size: 11px;
}

.attachment-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment-size {
  color: var(--muted);
}
</style>

~~~

### apps/web/src/components/acceptance/acceptanceApi.ts
~~~
import { get, post } from '../../api/client';

export interface AcceptanceAttachment {
  id: string;
  originalName: string;
  mime: string;
  size: number;
  downloadUrl: string;
}

export interface AcceptanceQueueItem {
  taskId: string;
  taskNo: string;
  title: string;
  ownerId: string;
  ownerName: string;
  category: string;
  workTypeCode: string;
  submittedAt: string | null;
  evidenceText: string;
  evidenceVersion: number;
  attachments: AcceptanceAttachment[];
  isSelfReview: boolean;
  sampled: boolean;
  dueAt: string;
}

interface QueueApiRow {
  task_id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  category: string;
  work_type_code: string;
  submitted_at: string | null;
  evidence_summary: string | null;
  is_sampled: boolean;
  due_date: string;
}

export async function getQueue(params: {
  page?: number;
  pageSize?: number;
  status?: string;
}): Promise<{
  items: AcceptanceQueueItem[];
  page: number;
  pageSize: number;
  total: number;
}> {
  const response = await get<{
    items: QueueApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/acceptance/queue', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      status: params.status ?? 'pending',
    },
  });
  return {
    items: (response.items ?? []).map((row) => ({
      taskId: String(row.task_id),
      taskNo: row.task_no,
      title: row.title,
      ownerId: String(row.owner_id),
      ownerName: row.owner_name,
      category: row.category,
      workTypeCode: row.work_type_code,
      submittedAt: row.submitted_at,
      evidenceText: row.evidence_summary ?? '',
      evidenceVersion: 0,
      attachments: [],
      isSelfReview: false,
      sampled: row.is_sampled,
      dueAt: row.due_date,
    })),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function batchPass(taskIds: string[]): Promise<{
  accepted: number;
  excludedSelf: number;
  excludedSelfTaskIds: string[];
}> {
  const response = await post<{ processed: number; excluded: number }>(
    '/acceptance/batch-accept',
    { body: { taskIds } },
  );
  return {
    accepted: response.processed,
    excludedSelf: response.excluded,
    excludedSelfTaskIds: [],
  };
}

export function passTask(taskId: string): Promise<unknown> {
  return post<unknown>(`/acceptance/${encodeURIComponent(taskId)}/accept`, {
    body: {},
  });
}

export function rejectTask(taskId: string, reason: string): Promise<unknown> {
  return post<unknown>(`/acceptance/${encodeURIComponent(taskId)}/reject`, {
    body: { reason },
  });
}

interface EvidenceApiRow {
  id: number;
  version: number;
  text: string;
  attachment_ids: string[];
}

export async function getEvidence(taskId: string): Promise<{
  text: string;
  version: number;
  attachments: AcceptanceAttachment[];
}> {
  const response = await get<{ items: EvidenceApiRow[] }>(
    `/tasks/${encodeURIComponent(taskId)}/evidence`,
  );
  const latest = response.items?.[0];
  return {
    text: latest?.text ?? '',
    version: latest?.version ?? 0,
    attachments: (latest?.attachment_ids ?? []).map((id) => ({
      id,
      originalName: `附件 ${id}`,
      mime: '',
      size: 0,
      downloadUrl: `/api/files/${encodeURIComponent(id)}/download`,
    })),
  };
}

export function downloadAttachment(attachmentId: string): void {
  window.open(`/api/files/${encodeURIComponent(attachmentId)}/download`, '_blank');
}

~~~

### apps/web/src/components/acceptance/acceptance.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    get: vi.fn(),
    post: vi.fn(),
  };
});

vi.mock('./acceptanceApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./acceptanceApi')>();
  return {
    ...actual,
    getQueue: vi.fn(),
    batchPass: vi.fn(),
    rejectTask: vi.fn(),
    getEvidence: vi.fn(),
    downloadAttachment: vi.fn(),
  };
});

import AcceptanceView from '../../views/AcceptanceView.vue';
import {
  batchPass,
  getQueue,
  passTask,
  rejectTask,
} from './acceptanceApi';
import { post } from '../../api/client';
import type { AcceptanceQueueItem } from './acceptanceApi';
import { useSessionStore } from '../../stores/session';

const mockedQueue = vi.mocked(getQueue);
const mockedBatch = vi.mocked(batchPass);
const mockedReject = vi.mocked(rejectTask);
const mockedPost = vi.mocked(post);

const ITEMS: AcceptanceQueueItem[] = [
  {
    taskId: '1',
    taskNo: 'T-1',
    title: '任务一',
    ownerId: '10',
    ownerName: '张三',
    category: 'A',
    workTypeCode: 'A_S',
    submittedAt: '2026-12-12T10:00:00Z',
    evidenceText: '证'.repeat(60),
    evidenceVersion: 1,
    attachments: [],
    isSelfReview: false,
    sampled: false,
    dueAt: '2026-12-20',
  },
  {
    taskId: '2',
    taskNo: 'T-2',
    title: '任务二',
    ownerId: '11',
    ownerName: '李四',
    category: 'B',
    workTypeCode: 'B_S',
    submittedAt: '2026-12-12T11:00:00Z',
    evidenceText: '证'.repeat(55),
    evidenceVersion: 1,
    attachments: [],
    isSelfReview: false,
    sampled: true,
    dueAt: '2026-12-21',
  },
];

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const global = { stubs: { Teleport: TeleportStub } };

function mountView() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions: ['acceptance.review'] });
  return mount(AcceptanceView, { global: { ...global, plugins: [pinia] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedQueue.mockResolvedValue({ items: ITEMS, page: 1, pageSize: 20, total: 2 });
  mockedBatch.mockResolvedValue({
    accepted: 3,
    excludedSelf: 2,
    excludedSelfTaskIds: [],
  });
  mockedReject.mockResolvedValue(undefined);
  mockedPost.mockResolvedValue(undefined);
});

describe('batch exclude notice', () => {
  it('批量通过后提示已排除自己的任务数', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    const batchButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('批量通过'));
    await batchButton?.trigger('click');
    await flushPromises();

    expect(mockedBatch).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('确认批量通过已选的 2 项任务？');

    const confirm = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认通过');
    await confirm?.trigger('click');
    await flushPromises();

    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
    expect(wrapper.text()).toContain('已排除 2 项自己的任务');
  });

  it('点击批量通过未确认不调用 batchPass，确认后调用一次', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    const batchButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('批量通过'));
    await batchButton?.trigger('click');
    await flushPromises();

    expect(mockedBatch).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('确认批量通过已选的 2 项任务？');

    const confirm = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认通过');
    await confirm?.trigger('click');
    await flushPromises();

    expect(mockedBatch).toHaveBeenCalledTimes(1);
    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
  });
});

describe('pass confirmation', () => {
  it('点击行内通过未确认不调用 passTask，确认后调用一次', async () => {
    const wrapper = mountView();
    await flushPromises();

    const passButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '通过');
    expect(passButton).toBeDefined();
    await passButton?.trigger('click');
    await flushPromises();

    expect(mockedPost).not.toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
    expect(wrapper.text()).toContain('确认通过任务 T-1 任务一 的验收？');

    const confirm = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认通过');
    expect(confirm).toBeDefined();
    await confirm?.trigger('click');
    await flushPromises();

    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });
});

describe('reject reason', () => {
  it('驳回原因为空时禁用，填写后调用 rejectTask', async () => {
    const wrapper = mountView();
    await flushPromises();

    const rejectButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '驳回');
    await rejectButton?.trigger('click');

    expect(wrapper.text()).toContain('驳回原因不能为空');
    const confirm = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认驳回');
    expect(confirm?.attributes('disabled')).toBeDefined();

    await wrapper.find('textarea').setValue('证据不足，请补充');
    expect(confirm?.attributes('disabled')).toBeUndefined();

    await confirm?.trigger('click');
    await flushPromises();
    expect(mockedReject).toHaveBeenCalledWith('1', '证据不足，请补充');
  });
});

describe('acceptance api request body', () => {
  it('accept 请求体为 {}', async () => {
    await passTask('1');
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });
});

~~~

### apps/web/src/api/evidence.ts
~~~
import { get, post, put } from './client';

export interface Evidence {
  id: string;
  taskId: string;
  version: number;
  text: string;
  links: string[];
  attachmentIds: string[];
  submittedAt: string;
  isLate: boolean;
}

interface EvidenceApiRow {
  id: number;
  task_id: number;
  version: number;
  text: string;
  links: string[];
  attachment_ids: string[];
  submitted_at: string;
  is_late: boolean;
}

function toEvidence(row: EvidenceApiRow): Evidence {
  return {
    id: String(row.id),
    taskId: String(row.task_id),
    version: row.version,
    text: row.text,
    links: row.links ?? [],
    attachmentIds: (row.attachment_ids ?? []).map(String),
    submittedAt: row.submitted_at,
    isLate: row.is_late,
  };
}

export function submitEvidence(
  taskId: string,
  payload: { text: string; links?: string[]; attachmentIds?: string[] },
): Promise<Evidence> {
  return post<EvidenceApiRow>(`/tasks/${encodeURIComponent(taskId)}/evidence`, {
    body: payload,
  }).then(toEvidence);
}

export async function getEvidence(taskId: string): Promise<Evidence[]> {
  const response = await get<{ items: EvidenceApiRow[] }>(
    `/tasks/${encodeURIComponent(taskId)}/evidence`,
  );
  return (response.items ?? []).map(toEvidence);
}

export function updateEvidence(
  taskId: string,
  evidenceId: string,
  payload: { text: string; links?: string[]; attachmentIds?: string[] },
): Promise<Evidence> {
  return put<EvidenceApiRow>(
    `/tasks/${encodeURIComponent(taskId)}/evidence/${encodeURIComponent(evidenceId)}`,
    { body: payload },
  ).then(toEvidence);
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