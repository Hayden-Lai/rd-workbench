# EP-09 第 0 轮 product 提示词（2026-12-15 17:18:09 北京时间）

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

# EP-09 我的计划页签（我的计划与任务页新增「计划」页签）按已确认设计稿 P-03 迁移到 Element Plus
【已确认设计稿（用户 12/15 17:15 确认「很行」，必须照做）】docs/design/P-03-my-plan/index.html（参考资料有原文；整页效果图 docs/design/P-03-my-plan/full.png）。设计稿主画板：页面标题「我的计划」+ 月份选择 + 右侧「更多」下拉 + 唯一主按钮「确认计划」；下方页签「计划 | 任务」；计划状态条（待确认·版本 v2 tag + 说明）；4 张指标卡（A 目标/A 计划分；容量/已排/缓冲余额；负荷% 彩色条；文档最低、社区维护、非计分占比）；计划校验提示（el-alert 琥珀，每条带「去调整」链接）；分类筛选分段按钮（全部/支持/研发交付/客户支持/技术文档/社区互动/跨月）；按周分组的本月计划任务表；另有「提出异议」对话框、「确认计划」二次确认对话框、空状态画板。规格要逐块写出布局、文案、颜色与现有数据字段的对应关系。
范围：MyWorkView.vue 外层改为 el-tabs（「计划」「任务」两个页签）；「计划」页签的全部内容放进新建组件 apps/web/src/components/tasks/MyPlanTab.vue（含 spec）；「任务」页签里先原样保留现有任务列表内容（任务列表的设计稿还没确认，本任务不迁移它，也不改 TaskList.vue、更新进度/阻塞等）。计划数据、确认计划、提异议、变更记录等全部走现有 api/plans.ts、api/tasks.ts 已有函数（规格里原样贴出函数签名与返回类型）；现有页面里已有的计划状态/容量/校验逻辑（PlanActions、LoadBar、WipHint）按设计稿改成 Element Plus 外观，若现有数据没有的字段（如「文档最低」「社区维护」）在 api 里确实没有，则该卡对应行不显示并写进 concerns，不得编造数据。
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

## 批次
- 批次 0：EP-00 接入（main.ts、主题映射、confirm 工具）
- 批次 1：EP-01 首页（含销售首页补内容）、EP-02 我的计划与任务、EP-03 任务详情
- 批次 2：我的计划/团队计划、支持中心三页、验收中心
- 批次 3：结算与积分（默认最近有数据月份）、内容需求、证据
- 批次 4：设置页 8 个、通知、个人资料、新建任务
- 后端单独任务：任务描述字段、负责人与工作类型可编辑（backend 角色，不碰 projects 模块）


## 参考资料（原文）
### docs/design/P-03-my-plan/index.html
~~~
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>我的计划 · 研发工作台</title>
<style>
  :root {
    --bg: #f8fafc;
    --surface: #ffffff;
    --text: #18181b;
    --text-2: #71717a;
    --text-3: #3f3f46;
    --line: #e4e4e7;
    --line-soft: #f4f4f5;
    --head: #f1f5f9;
    --accent: #4f46e5;
    --accent-hover: #4338ca;
    --accent-soft: #eef2ff;
    --accent-on: #ffffff;
    --danger: #dc2626;
    --danger-hover: #b91c1c;
    --danger-soft: #fef2f2;
    --ok: #16a34a;
    --ok-soft: #f0fdf4;
    --warn: #d97706;
    --warn-soft: #fffbeb;
    --warn-line: #fde68a;
    --warn-text: #92400e;
    --info: #2563eb;
    --draft: #71717a;
    --idle: #64748b;
    --radius: 8px;
    --radius-lg: 12px;
    --sidebar: 216px;
    --topbar: 56px;
    --font: Inter, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
    --fast: 160ms;
    --ease: cubic-bezier(0.2, 0, 0, 1);
    --shadow-pop: 0 8px 24px rgba(24, 24, 27, 0.08);
    --shadow-dlg: 0 16px 40px rgba(24, 24, 27, 0.16);
  }

  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }
  html { color-scheme: light; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #e4e4e7;
    color: var(--text);
    font-family: var(--font);
    font-size: 14px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  button, input, select, textarea { font-family: inherit; font-size: 14px; color: inherit; }
  button { cursor: pointer; }
  :focus { outline: none; }
  :focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  .skip {
    position: absolute;
    left: 12px;
    top: -40px;
    z-index: 80;
    background: #fff;
    color: var(--text);
    padding: 8px 12px;
    border-radius: var(--radius);
  }
  .skip:focus { top: 8px; }

  .ico { width: 16px; height: 16px; flex: 0 0 16px; display: block; }
  .ico use { pointer-events: none; }

  .board-kicker {
    max-width: 1440px;
    margin: 28px auto 8px;
    padding: 0 16px;
    color: #3f3f46;
    font-size: 13px;
    line-height: 1.5;
  }
  .board-kicker strong { font-weight: 600; color: #18181b; }

  .app {
    display: flex;
    min-height: 100vh;
    background: var(--bg);
    color: var(--text);
  }
  .sidebar {
    width: var(--sidebar);
    flex: 0 0 var(--sidebar);
    background: var(--surface);
    border-right: 1px solid var(--line);
    position: sticky;
    top: 0;
    height: 100vh;
    overflow: auto;
    padding: 0 8px 24px;
  }
  .brand {
    height: var(--topbar);
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 8px;
  }
  .brand-mark {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: var(--accent);
    color: var(--accent-on);
    display: grid;
    place-items: center;
    font-size: 13px;
    font-weight: 600;
    flex: 0 0 28px;
  }
  .brand-text { display: flex; flex-direction: column; min-width: 0; }
  .brand-name { font-size: 14px; font-weight: 600; line-height: 1.3; color: var(--text); }
  .brand-sub { font-size: 12px; line-height: 1.3; color: var(--text-2); }
  .nav-group {
    margin: 16px 8px 4px;
    font-size: 12px;
    line-height: 1.4;
    color: var(--text-2);
  }
  .nav-item {
    width: 100%;
    min-height: 36px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    margin: 2px 0;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: var(--text-3);
    text-align: left;
    line-height: 1.4;
  }
  .nav-item:hover { background: var(--head); color: var(--text); }
  .nav-item.is-active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
  .nav-label { min-width: 0; }

  .main-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .topbar {
    height: var(--topbar);
    flex: 0 0 var(--topbar);
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 16px 0 8px;
    position: sticky;
    top: 0;
    z-index: 20;
  }
  .topbar-left, .topbar-right { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .crumb { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--text-2); font-size: 14px; }
  .crumb-current { color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .icon-btn {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: var(--text-3);
    position: relative;
  }
  .icon-btn:hover { background: var(--head); color: var(--text); }
  .dot-badge {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--danger);
    box-shadow: 0 0 0 2px #fff;
  }
  .user-chip { display: flex; align-items: center; gap: 8px; padding-left: 8px; }
  .avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--accent);
    color: #fff;
    display: grid;
    place-items: center;
    font-size: 12px;
    font-weight: 600;
    flex: 0 0 28px;
  }
  .user-lines { display: flex; flex-direction: column; line-height: 1.25; }
  .user-name { font-size: 14px; font-weight: 600; }
  .user-role { font-size: 12px; color: var(--text-2); }

  .popover {
    position: absolute;
    top: calc(100% + 6px);
    right: 16px;
    width: min(320px, calc(100vw - 32px));
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-pop);
    z-index: 30;
    padding: 8px;
  }
  .popover h2 { margin: 4px 8px 8px; font-size: 14px; font-weight: 600; }
  .msg {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
    text-align: left;
    border: 0;
    background: transparent;
    border-radius: var(--radius);
    padding: 8px;
  }
  .msg:hover { background: var(--head); }
  .msg.is-read .msg-title { color: var(--text-2); font-weight: 400; }
  .msg-title { font-size: 14px; font-weight: 600; color: var(--text); }
  .msg-meta { font-size: 12px; color: var(--text-2); }

  .content { padding: 24px; }
  .page-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
  }
  .page-title-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  h1 {
    margin: 0;
    font-size: 20px;
    line-height: 1.3;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .lede {
    margin: 6px 0 0;
    max-width: 68ch;
    color: var(--text-2);
    font-size: 14px;
    line-height: 1.6;
  }
  .head-actions { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; position: relative; }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 6px 14px;
    border-radius: var(--radius);
    border: 1px solid transparent;
    background: transparent;
    line-height: 1.3;
    white-space: nowrap;
    transition: background-color var(--fast) var(--ease), border-color var(--fast) var(--ease), color var(--fast) var(--ease);
  }
  .btn-primary { background: var(--accent); color: var(--accent-on); border-color: var(--accent); }
  .btn-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
  .btn-default { background: #fff; color: var(--text); border-color: var(--line); }
  .btn-default:hover { border-color: var(--accent); color: var(--accent); }
  .btn-text { color: var(--accent); padding-inline: 8px; }
  .btn-text:hover { background: var(--accent-soft); }
  .btn-danger { background: var(--danger); color: #fff; border-color: var(--danger); }
  .btn-danger:hover { background: var(--danger-hover); border-color: var(--danger-hover); }
  .btn-danger-text { color: var(--danger); padding-inline: 8px; }
  .btn-danger-text:hover { background: var(--danger-soft); }

  .month-btn { min-width: 128px; justify-content: space-between; }
  .menu {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    min-width: 180px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-pop);
    padding: 4px;
    z-index: 40;
  }
  .menu.is-fixed { position: fixed; top: auto; right: auto; }
  .menu button {
    display: flex;
    width: 100%;
    text-align: left;
    background: none;
    border: 0;
    border-radius: 6px;
    padding: 8px 10px;
    min-height: 32px;
    color: var(--text);
  }
  .menu button:hover { background: var(--head); }
  .menu button.danger { color: var(--danger); }
  .menu button.danger:hover { background: var(--danger-soft); color: var(--danger); }
  .menu button[aria-selected="true"] { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

  .tabs {
    display: flex;
    gap: 4px;
    margin-top: 16px;
    border-bottom: 1px solid var(--line);
  }
  .tab {
    appearance: none;
    background: none;
    border: 0;
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    padding: 8px 12px;
    min-height: 36px;
    color: var(--text-2);
    border-radius: 0;
  }
  .tab:hover { color: var(--text); }
  .tab[aria-selected="true"] { color: var(--accent); border-bottom-color: var(--accent); font-weight: 600; }

  .status-line {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-top: 16px;
    padding: 12px 14px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
  }
  .status-line p { margin: 0; color: var(--text-3); }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 0 0 auto;
    min-height: 24px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--warn-soft);
    color: var(--warn-text);
    border: 1px solid var(--warn-line);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
  }
  .pill.is-lock { background: var(--ok-soft); color: #166534; border-color: #bbf7d0; }
  .pill-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

  .metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    margin-top: 12px;
  }
  .metric {
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 14px 16px;
    min-width: 0;
  }
  .metric-label { display: block; font-size: 12px; color: var(--text-2); margin-bottom: 8px; }
  .pair { display: flex; gap: 16px; }
  .stat { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .stat-k { font-size: 12px; color: var(--text-2); }
  .stat-v {
    font-size: clamp(20px, 2vw, 26px);
    line-height: 1.2;
    font-weight: 600;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .unit { font-size: 12px; font-weight: 500; color: var(--text-2); letter-spacing: 0; margin-left: 2px; }
  .metric-note { display: block; margin-top: 8px; font-size: 12px; color: var(--text-2); }
  .bar {
    margin-top: 10px;
    height: 8px;
    border-radius: 999px;
    background: var(--head);
    overflow: hidden;
  }
  .bar-fill { display: block; height: 100%; border-radius: inherit; width: 0; }
  .bar-fill.is-ok { background: var(--ok); }
  .bar-fill.is-warn { background: var(--warn); }
  .bar-fill.is-over { background: var(--danger); }
  .load-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .load-flag { font-size: 12px; font-weight: 600; }
  .load-flag.is-ok { color: #166534; }
  .load-flag.is-warn { color: var(--warn-text); }
  .load-flag.is-over { color: var(--danger); }
  .mini-rows { display: flex; flex-direction: column; gap: 6px; }
  .mini-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .mini-row b { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .flag-bad { color: var(--warn-text); font-weight: 600; font-size: 12px; }
  .flag-ok { color: #166534; font-weight: 600; font-size: 12px; }

  .alert {
    margin-top: 12px;
    background: var(--warn-soft);
    border: 1px solid var(--warn-line);
    border-radius: var(--radius);
    padding: 10px 14px;
    color: var(--warn-text);
  }
  .alert-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    margin-bottom: 4px;
  }
  .alert-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 0;
  }
  .alert-item span { min-width: 0; }
  .linkish {
    background: none;
    border: 0;
    padding: 0;
    color: var(--accent);
    font-weight: 600;
    white-space: nowrap;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .linkish:hover { color: var(--accent-hover); }

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 16px;
    flex-wrap: wrap;
  }
  .seg {
    display: inline-flex;
    flex-wrap: wrap;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: #fff;
    overflow: hidden;
  }
  .seg button {
    appearance: none;
    background: #fff;
    border: 0;
    border-right: 1px solid var(--line);
    min-height: 32px;
    padding: 4px 10px;
    color: var(--text-3);
  }
  .seg button:last-child { border-right: 0; }
  .seg button:hover { color: var(--text); background: var(--head); }
  .seg button[aria-pressed="true"] { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

  .table-card {
    margin-top: 8px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    overflow: hidden;
  }
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; min-width: 880px; }
  th, td { text-align: left; padding: 8px 12px; vertical-align: middle; }
  th {
    background: var(--head);
    color: #3f3f46;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
    white-space: nowrap;
  }
  td { border-top: 1px solid var(--line-soft); min-height: 40px; }
  tbody tr:hover td { background: #f8fafc; }
  tr.week th {
    background: #f8fafc;
    color: var(--text-3);
    font-size: 12px;
    border-top: 1px solid var(--line);
    text-align: left;
  }
  tr.week:hover th { background: #f8fafc; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .task-name { display: block; font-weight: 600; line-height: 1.4; }
  .task-sub { display: block; margin-top: 2px; color: var(--text-2); font-size: 12px; line-height: 1.4; }
  tr.is-cancelled .task-name { text-decoration: line-through; color: var(--text-2); font-weight: 500; }
  .tag {
    display: inline-flex;
    align-items: center;
    min-height: 22px;
    padding: 0 6px;
    border-radius: 4px;
    background: #f4f4f5;
    color: var(--text-3);
    font-size: 12px;
    line-height: 1.4;
    white-space: nowrap;
  }
  .tag-p0 { background: #fef2f2; color: #991b1b; }
  .tag-p1 { background: #fff7ed; color: #9a3412; }
  .tag-p2 { background: #f4f4f5; color: #3f3f46; }
  .tag-type { background: var(--accent-soft); color: #3730a3; }
  .status { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .status i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex: 0 0 8px;
    display: block;
  }
  .s-draft { background: #a1a1aa; }
  .s-idle { background: #64748b; }
  .s-run { background: var(--info); }
  .s-block { background: var(--danger); }
  .s-review { background: var(--warn); }
  .s-done { background: var(--ok); }
  .s-cancel { background: #a1a1aa; }
  .ops { position: relative; text-align: right; width: 72px; }
  .table-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 12px;
    border-top: 1px solid var(--line);
    color: var(--text-2);
    font-size: 13px;
  }
  .inline-empty { padding: 28px 16px; text-align: center; color: var(--text-2); }

  .empty {
    min-height: 420px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    padding: 32px 16px;
  }
  .empty-icon {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--head);
    color: var(--text-2);
    display: grid;
    place-items: center;
    margin-bottom: 4px;
  }
  .empty-icon .ico { width: 28px; height: 28px; }
  .empty p { margin: 0; color: var(--text-2); max-width: 36ch; }
  .empty .btn { margin-top: 8px; }

  .skel { margin-top: 16px; display: flex; flex-direction: column; gap: 12px; }
  .skel-bar, .skel-card {
    background: linear-gradient(90deg, #eee 0%, #f8f8f8 50%, #eee 100%);
    background-size: 200% 100%;
    animation: sk 1.1s linear infinite;
    border-radius: var(--radius);
  }
  .skel-bar { height: 16px; }
  .skel-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .skel-card { height: 92px; border-radius: var(--radius-lg); }
  @keyframes sk { to { background-position: -200% 0; } }

  .toast {
    margin-bottom: 12px;
    padding: 10px 12px;
    background: #fff;
    border: 1px solid var(--line);
    border-left: 3px solid var(--accent);
    border-radius: var(--radius);
    box-shadow: var(--shadow-pop);
  }

  .placeholder {
    margin-top: 24px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 28px;
    max-width: 640px;
  }
  .placeholder h2 { margin: 0 0 8px; font-size: 18px; }
  .placeholder p { margin: 0 0 16px; color: var(--text-2); }

  dialog {
    padding: 0;
    border: none;
    border-radius: var(--radius-lg);
    background: #fff;
    color: var(--text);
    width: min(480px, calc(100vw - 32px));
    box-shadow: var(--shadow-dlg);
  }
  dialog:not([open]) { display: none !important; }
  dialog::backdrop { background: rgba(24, 24, 27, 0.45); }
  .dlg-wide { width: min(560px, calc(100vw - 32px)); }
  .dlg-hd, .dlg-ft {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
  }
  .dlg-hd { border-bottom: 1px solid var(--line); }
  .dlg-hd h2 { margin: 0; font-size: 16px; line-height: 1.4; font-weight: 600; }
  .dlg-bd { padding: 16px; display: flex; flex-direction: column; gap: 8px; }
  .dlg-bd p { margin: 0; }
  .dlg-ft { border-top: 1px solid var(--line); justify-content: flex-end; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  label .req { color: var(--danger); }
  textarea, input[type="text"], input[type="number"], input[type="date"], select {
    width: 100%;
    min-height: 32px;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: #fff;
    line-height: 1.4;
  }
  textarea { min-height: 120px; resize: vertical; line-height: 1.5; }
  textarea:hover, input:hover, select:hover { border-color: #c4c4cc; }
  textarea:focus, input:focus, select:focus { border-color: var(--accent); outline: 2px solid transparent; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15); }
  .field-error { margin: 0; color: var(--danger); font-size: 13px; }
  .hint { margin: 0; color: var(--text-2); font-size: 13px; }
  pre.export {
    margin: 0;
    padding: 12px;
    background: var(--head);
    border-radius: var(--radius);
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.5;
    white-space: pre-wrap;
    max-height: 320px;
    overflow: auto;
  }
  .log { margin: 0; padding-left: 18px; }
  .log li { margin: 6px 0; }
  .log small { display: block; color: var(--text-2); }

  .shot {
    max-width: 1440px;
    margin: 0 auto;
    background: var(--bg);
    border: 1px solid #d4d4d8;
    position: relative;
    overflow: hidden;
    height: 780px;
  }
  .shot.is-empty { height: auto; min-height: 760px; }
  .shot .app { min-height: 780px; height: 100%; }
  .shot.is-empty .app { min-height: 760px; height: auto; }
  .shot .sidebar { position: relative; height: auto; align-self: stretch; }
  .shot-mask {
    position: absolute;
    inset: 0;
    background: rgba(24, 24, 27, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    z-index: 5;
  }
  .fake-dlg {
    width: min(480px, 100%);
    background: #fff;
    color: var(--text);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-dlg);
  }

  .design-notes {
    max-width: 1440px;
    margin: 8px auto 40px;
    padding: 8px 16px 0;
    color: #52525b;
    font-size: 13px;
    line-height: 1.6;
  }
  .design-notes ol { margin: 4px 0 0; padding-left: 18px; }
  .design-notes li { margin: 2px 0; }

  .app.is-collapsed { --sidebar: 64px; }
  .app.is-collapsed .brand-text,
  .app.is-collapsed .nav-group,
  .app.is-collapsed .nav-label { display: none; }
  .app.is-collapsed .brand, .app.is-collapsed .nav-item { justify-content: center; }
  .scrim { display: none; }

  @media (max-width: 1200px) {
    .metrics, .skel-grid { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 1023px) {
    .sidebar {
      position: fixed;
      z-index: 40;
      transform: translateX(-105%);
      transition: transform var(--fast) var(--ease);
      height: 100vh;
    }
    .app.nav-open .sidebar { transform: none; }
    .app.nav-open .scrim { display: block; position: fixed; inset: 0; background: rgba(24, 24, 27, 0.45); z-index: 35; border: 0; }
    .content { padding: 16px; }
    .shot { height: auto; }
    .shot .sidebar { display: none; }
  }
  @media (max-width: 720px) {
    .metrics, .skel-grid, .field-row { grid-template-columns: 1fr; }
    .page-head { flex-direction: column; }
    .content { padding: 12px; }
    .user-lines { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation: none !important;
      transition: none !important;
    }
  }
</style>
</head>
<body>
<a class="skip" href="#content">跳到计划内容</a>
<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0" aria-hidden="true">
  <symbol id="i-grid" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></symbol>
  <symbol id="i-cal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></symbol>
  <symbol id="i-users" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></symbol>
  <symbol id="i-receipt" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-2-1.2L14 21l-2-1.2L10 21l-2-1.2L6 21V3z"/><path d="M9 8h6M9 12h6"/></symbol>
  <symbol id="i-award" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5L7 21l5-2 5 2-1.5-7.5"/></symbol>
  <symbol id="i-life" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/></symbol>
  <symbol id="i-file" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M8 13h8M8 17h5"/></symbol>
  <symbol id="i-msg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6h14v10H8l-3 3V6z"/></symbol>
  <symbol id="i-bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 19a2 2 0 0 0 4 0"/></symbol>
  <symbol id="i-panel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></symbol>
  <symbol id="i-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></symbol>
  <symbol id="i-more" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></symbol>
</svg>

<p class="board-kicker"><strong>画板 1 · 主界面</strong>　郑雅琴 · 工程师 · 2026 年 11 月计划待确认。这一屏可以操作。</p>
<div class="app" id="app">
  <aside class="sidebar" aria-label="主导航">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">研</span>
      <span class="brand-text">
        <span class="brand-name">研发工作台</span>
        <span class="brand-sub">月度工作与积分</span>
      </span>
    </div>
    <div class="nav-group">工作</div>
    <button class="nav-item" type="button" data-nav="工作台" title="工作台"><svg class="ico" aria-hidden="true"><use href="#i-grid"></use></svg><span class="nav-label">工作台</span></button>
    <button class="nav-item is-active" type="button" data-nav="我的计划与任务" title="我的计划与任务"><svg class="ico" aria-hidden="true"><use href="#i-cal"></use></svg><span class="nav-label">我的计划与任务</span></button>
    <button class="nav-item" type="button" data-nav="团队计划" title="团队计划"><svg class="ico" aria-hidden="true"><use href="#i-users"></use></svg><span class="nav-label">团队计划</span></button>
    <button class="nav-item" type="button" data-action="create" title="新建任务"><svg class="ico" aria-hidden="true"><use href="#i-plus"></use></svg><span class="nav-label">新建任务</span></button>
    <div class="nav-group">审批与结算</div>
    <button class="nav-item" type="button" data-nav="验收中心" title="验收中心"><svg class="ico" aria-hidden="true"><use href="#i-check"></use></svg><span class="nav-label">验收中心</span></button>
    <button class="nav-item" type="button" data-nav="结算中心" title="结算中心"><svg class="ico" aria-hidden="true"><use href="#i-receipt"></use></svg><span class="nav-label">结算中心</span></button>
    <button class="nav-item" type="button" data-nav="我的积分与结算" title="我的积分与结算"><svg class="ico" aria-hidden="true"><use href="#i-award"></use></svg><span class="nav-label">我的积分与结算</span></button>
    <div class="nav-group">协作</div>
    <button class="nav-item" type="button" data-nav="支持中心" title="支持中心"><svg class="ico" aria-hidden="true"><use href="#i-life"></use></svg><span class="nav-label">支持中心</span></button>
    <button class="nav-item" type="button" data-nav="内容需求" title="内容需求"><svg class="ico" aria-hidden="true"><use href="#i-file"></use></svg><span class="nav-label">内容需求</span></button>
    <button class="nav-item" type="button" data-nav="工作建议" title="工作建议"><svg class="ico" aria-hidden="true"><use href="#i-msg"></use></svg><span class="nav-label">工作建议</span></button>
    <div class="nav-group">设置</div>
    <button class="nav-item" type="button" data-nav="消息中心" title="消息中心"><svg class="ico" aria-hidden="true"><use href="#i-bell"></use></svg><span class="nav-label">消息中心</span></button>
  </aside>
  <button class="scrim" type="button" data-action="close-nav" aria-label="关闭导航"></button>
  <div class="main-col">
    <header class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" type="button" id="fold-btn" aria-expanded="true" aria-controls="app" title="折叠侧栏">
          <svg class="ico" aria-hidden="true"><use href="#i-panel"></use></svg>
          <span class="sr-only">折叠侧栏</span>
        </button>
        <nav class="crumb" aria-label="面包屑">
          <span>工作台</span>
          <span aria-hidden="true">/</span>
          <span>我的计划与任务</span>
          <span aria-hidden="true">/</span>
          <span class="crumb-current" id="crumb-current">我的计划</span>
        </nav>
      </div>
      <div class="topbar-right">
        <button class="icon-btn" type="button" id="bell-btn" aria-expanded="false" aria-controls="bell-panel">
          <svg class="ico" aria-hidden="true"><use href="#i-bell"></use></svg>
          <span class="dot-badge" id="bell-dot"></span>
          <span class="sr-only" id="bell-label">消息，有未读</span>
        </button>
        <div class="user-chip">
          <span class="avatar" aria-hidden="true">郑</span>
          <span class="user-lines">
            <span class="user-name">郑雅琴</span>
            <span class="user-role">工程师</span>
          </span>
        </div>
      </div>
    </header>
    <div class="popover" id="bell-panel" hidden>
      <h2>消息</h2>
      <div id="bell-list"></div>
    </div>
    <main class="content" id="content" tabindex="-1"></main>
  </div>
</div>

<p class="board-kicker"><strong>画板 2 · 确认计划</strong>　对话框保持打开，不需要点击。</p>
<section class="shot" inert aria-hidden="true">
  <div class="app">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark">研</span><span class="brand-text"><span class="brand-name">研发工作台</span><span class="brand-sub">月度工作与积分</span></span></div>
      <div class="nav-group">工作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-grid"></use></svg><span class="nav-label">工作台</span></div>
      <div class="nav-item is-active"><svg class="ico"><use href="#i-cal"></use></svg><span class="nav-label">我的计划与任务</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-users"></use></svg><span class="nav-label">团队计划</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-plus"></use></svg><span class="nav-label">新建任务</span></div>
      <div class="nav-group">审批与结算</div>
      <div class="nav-item"><svg class="ico"><use href="#i-check"></use></svg><span class="nav-label">验收中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-receipt"></use></svg><span class="nav-label">结算中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-award"></use></svg><span class="nav-label">我的积分与结算</span></div>
      <div class="nav-group">协作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-life"></use></svg><span class="nav-label">支持中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-file"></use></svg><span class="nav-label">内容需求</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-msg"></use></svg><span class="nav-label">工作建议</span></div>
      <div class="nav-group">设置</div>
      <div class="nav-item"><svg class="ico"><use href="#i-bell"></use></svg><span class="nav-label">消息中心</span></div>
    </aside>
    <div class="main-col">
      <header class="topbar">
        <div class="topbar-left">
          <span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-panel"></use></svg></span>
          <nav class="crumb"><span>工作台</span><span>/</span><span>我的计划与任务</span><span>/</span><span class="crumb-current">我的计划</span></nav>
        </div>
        <div class="topbar-right">
          <span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-bell"></use></svg><span class="dot-badge"></span></span>
          <span class="user-chip"><span class="avatar">郑</span><span class="user-lines"><span class="user-name">郑雅琴</span><span class="user-role">工程师</span></span></span>
        </div>
      </header>
      <div class="content">
        <div class="page-head">
          <div>
            <div class="page-title-row"><h1>我的计划</h1><span class="btn btn-default month-btn">2026-11 <svg class="ico"><use href="#i-chevron"></use></svg></span></div>
            <p class="lede">核对本月容量、校验和计划分。确认后即锁定。</p>
          </div>
          <div class="head-actions"><span class="btn btn-default">更多</span><span class="btn btn-primary">确认计划</span></div>
        </div>
        <div class="status-line"><span class="pill"><i class="pill-dot"></i>待确认 · 版本 v2</span><p>相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。</p></div>
      </div>
    </div>
  </div>
  <div class="shot-mask">
    <div class="fake-dlg" role="document">
      <div class="dlg-hd"><h2>确认计划</h2><span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-x"></use></svg></span></div>
      <div class="dlg-bd">
        <p>确认后计划锁定，之后调整需走周期变更。</p>
        <p>将锁定郑雅琴 2026 年 11 月计划 v2，已排 18.5 人天。当前还有 2 条校验提示（负荷偏高、技术文档少 1 项），锁定后不能在本页直接改。</p>
      </div>
      <div class="dlg-ft"><span class="btn btn-default">取消</span><span class="btn btn-primary">确认锁定</span></div>
    </div>
  </div>
</section>

<p class="board-kicker"><strong>画板 3 · 提出异议</strong>　异议内容为必填，对话框保持打开。</p>
<section class="shot" inert aria-hidden="true">
  <div class="app">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark">研</span><span class="brand-text"><span class="brand-name">研发工作台</span><span class="brand-sub">月度工作与积分</span></span></div>
      <div class="nav-group">工作</div>
      <div class="nav-item is-active"><svg class="ico"><use href="#i-cal"></use></svg><span class="nav-label">我的计划与任务</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-plus"></use></svg><span class="nav-label">新建任务</span></div>
      <div class="nav-group">审批与结算</div>
      <div class="nav-item"><svg class="ico"><use href="#i-check"></use></svg><span class="nav-label">验收中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-receipt"></use></svg><span class="nav-label">结算中心</span></div>
      <div class="nav-group">协作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-life"></use></svg><span class="nav-label">支持中心</span></div>
      <div class="nav-group">设置</div>
      <div class="nav-item"><svg class="ico"><use href="#i-bell"></use></svg><span class="nav-label">消息中心</span></div>
    </aside>
    <div class="main-col">
      <header class="topbar">
        <div class="topbar-left"><nav class="crumb"><span>工作台</span><span>/</span><span>我的计划与任务</span><span>/</span><span class="crumb-current">我的计划</span></nav></div>
        <div class="topbar-right"><span class="user-chip"><span class="avatar">郑</span><span class="user-lines"><span class="user-name">郑雅琴</span><span class="user-role">工程师</span></span></span></div>
      </header>
      <div class="content">
        <div class="page-head">
          <div><h1>我的计划</h1><p class="lede">异议提交给组长林建华，处理前计划仍是待确认。</p></div>
        </div>
      </div>
    </div>
  </div>
  <div class="shot-mask">
    <div class="fake-dlg" role="document">
      <div class="dlg-hd"><h2>提出异议</h2><span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-x"></use></svg></span></div>
      <div class="dlg-bd">
        <p class="hint">异议会交给组长林建华。计划在被处理前保持待确认，不会因此锁定。</p>
        <div class="field">
          <label>异议内容 <span class="req">*</span></label>
          <textarea readonly>第 2 周「订单中心幂等键补齐」和产线值班叠在一起，建议把值班挪到第 4 周，并补 1 项技术文档。</textarea>
        </div>
      </div>
      <div class="dlg-ft"><span class="btn btn-default">取消</span><span class="btn btn-primary">提交</span></div>
    </div>
  </div>
</section>

<p class="board-kicker"><strong>画板 4 · 空状态</strong>　2026-12 还没有计划。主按钮只出现在空状态里。</p>
<section class="shot is-empty" inert aria-hidden="true">
  <div class="app">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark">研</span><span class="brand-text"><span class="brand-name">研发工作台</span><span class="brand-sub">月度工作与积分</span></span></div>
      <div class="nav-group">工作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-grid"></use></svg><span class="nav-label">工作台</span></div>
      <div class="nav-item is-active"><svg class="ico"><use href="#i-cal"></use></svg><span class="nav-label">我的计划与任务</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-users"></use></svg><span class="nav-label">团队计划</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-plus"></use></svg><span class="nav-label">新建任务</span></div>
      <div class="nav-group">审批与结算</div>
      <div class="nav-item"><svg class="ico"><use href="#i-check"></use></svg><span class="nav-label">验收中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-receipt"></use></svg><span class="nav-label">结算中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-award"></use></svg><span class="nav-label">我的积分与结算</span></div>
      <div class="nav-group">协作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-life"></use></svg><span class="nav-label">支持中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-file"></use></svg><span class="nav-label">内容需求</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-msg"></use></svg><span class="nav-label">工作建议</span></div>
      <div class="nav-group">设置</div>
      <div class="nav-item"><svg class="ico"><use href="#i-bell"></use></svg><span class="nav-label">消息中心</span></div>
    </aside>
    <div class="main-col">
      <header class="topbar">
        <div class="topbar-left">
          <span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-panel"></use></svg></span>
          <nav class="crumb"><span>工作台</span><span>/</span><span>我的计划与任务</span><span>/</span><span class="crumb-current">我的计划</span></nav>
        </div>
        <div class="topbar-right">
          <span class="user-chip"><span class="avatar">郑</span><span class="user-lines"><span class="user-name">郑雅琴</span><span class="user-role">工程师</span></span></span>
        </div>
      </header>
      <div class="content">
        <div class="page-head">
          <div>
            <div class="page-title-row"><h1>我的计划</h1><span class="btn btn-default month-btn">2026-12 <svg class="ico"><use href="#i-chevron"></use></svg></span></div>
            <p class="lede">这个月还没有可确认的计划。</p>
          </div>
        </div>
        <div class="tabs"><span class="tab" style="color:var(--accent);border-bottom:2px solid var(--accent);font-weight:600">计划</span><span class="tab">任务</span></div>
        <div class="empty">
          <div class="empty-icon"><svg class="ico"><use href="#i-cal"></use></svg></div>
          <p>本月还没有计划，先新建一个任务吧</p>
          <span class="btn btn-primary">新建任务</span>
        </div>
      </div>
    </div>
  </div>
</section>

<footer class="design-notes">
  <div>设计说明（不属于产品界面）</div>
  <ol>
    <li>待确认时，页头只有一个主按钮「确认计划」；导出和版本差异收进「更多」，「提异议」是表格下的文字按钮。</li>
    <li>确认锁定后，主按钮撤下，改为文字按钮「变更记录」。锁定后不能在本页改日期或取消任务。</li>
    <li>取消计划项用红色字，并再经一次对话框确认。不使用浏览器自带的提示框。</li>
    <li>工程师视角不放驳回、代确认。没有权限的操作直接不出现，不用灰色禁用按钮占位。</li>
    <li>负荷按已排 ÷ 容量着色：低于 80% 为绿（正常），80%–100% 为琥珀（偏高），超过 100% 为红（超载）。11 月初始为 18.5 / 20，即 92.5%，偏高。</li>
  </ol>
</footer>

<dialog id="dlg-confirm" aria-labelledby="dlg-confirm-title">
  <div class="dlg-hd">
    <h2 id="dlg-confirm-title">确认计划</h2>
    <button class="icon-btn" type="button" data-action="close-dialog" data-dialog="dlg-confirm" aria-label="关闭"><svg class="ico" aria-hidden="true"><use href="#i-x"></use></svg></button>
  </div>
  <div class="dlg-bd">
    <p>确认后计划锁定，之后调整需走周期变更。</p>
    <p id="dlg-confirm-body"></p>
  </div>
  <div class="dlg-ft">
    <button class="btn btn-default" type="button" data-action="close-dialog" data-dialog="dlg-confirm" data-initial-focus>取消</button>
    <button class="btn btn-primary" type="button" id="btn-lock" data-action="lock">确认锁定</button>
  </div>
</dialog>

<dialog id="dlg-object" aria-labelledby="dlg-object-title">
  <form id="form-object" novalidate>
    <div class="dlg-hd">
      <h2 id="dlg-object-title">提出异议</h2>
      <button class="icon-btn" type="button" data-action="close-dialog" data-dialog="dlg-object" aria-label="关闭"><svg class="ico" aria-hidden="true"><use href="#i-x"></use></svg></button>
    </div>
    <div class="dlg-bd">
      <p class="hint">异议会交给组长林建华。计划在被处理前保持待确认，不会因此锁定。</p>
      <div class="field">
        <label for="objection-text">异议内容 <span class="req" aria-hidden="true">*</span><span class="sr-only">必填</span></label>
        <textarea id="objection-text" aria-required="true" aria-describedby="objection-error" placeholder="例如：第 2 周订单中心幂等键与产线值班重叠，建议把值班挪到第 4 周。"></textarea>
        <p class="field-error" id="objection-error" hidden>请填写异议内容。</p>
      </div>
    </div>
    <div class="dlg-ft">
      <button class="btn btn-default" type="button" data-action="close-dialog" data-dialog="dlg-object">取消</button>
      <button class="btn btn-primary" type="button" id="btn-object-submit" data-action="submit-object">提交</button>
    </div>
  </form>
</dialog>

<dialog id="dlg-cancel" aria-labelledby="dlg-cancel-title">
  <div class="dlg-hd">
    <h2 id="dlg-cancel-title">取消这项计划</h2>
    <button class="icon-btn" type="button" data-action="close-dialog" data-dialog="dlg-cancel" aria-label="关闭"><svg class="ico" aria-hidden="true"><use href="#i-x"></use></svg></button>
  </div>
  <div class="dlg-bd"><p id="dlg-cancel-body"></p></div>
  <div class="dlg-ft">
    <button class="btn btn-default" type="button" data-action="close-dialog" data-dialog="dlg-cancel" data-initial-focus>返回</button>
    <button class="btn btn-danger" type="button" data-action="confirm-cancel">确认取消</button>
  </div>
</dialog>

<dialog id="dlg-edit" aria-labelledby="dlg-edit-title">
  <form id="form-edit" novalidate>
    <div class="dlg-hd">
      <h2 id="dlg-edit-title">调整起止日期</h2>
      <button class="icon-btn" type="button" data-action="close-dialog" data-dialog="dlg-edit" aria-label="关闭"><svg class="ico" aria-hidden="true"><use href="#i-x"></use></svg></button>
    </div>
    <div class="dlg-bd">
      <p class="hint" id="dlg-edit-name"></p>
      <div class="field-row">
        <div class="field">
          <label for="edit-start">开始日期</label>
          <input id="edit-start" type="date" aria-describedby="edit-error">
        </div>
        <div class="field">
          <label for="edit-end">结束日期</label>
          <input id="edit-end" type="date" aria-describedby="edit-error">
        </div>
      </div>
      <p class="field-error" id="edit-error" hidden>请填写起止日期，且开始不晚于结束。</p>
    </div>
    <div class="dlg-ft">
      <button class="btn btn-default" type="button" data-action="close-dialog" data-dialog="dlg-edit">取消</button>
      <button class="btn btn-primary" type="button" data-action="save-edit">保存</button>
    </div>
  </form>
</dialog>

<dialog id="dlg-create" aria-labelledby="dlg-create-title">
  <form id="form-create" novalidate>
    <div class="dlg-hd">
      <h2 id="dlg-create-title">新建任务</h2>
      <button class="icon-btn" type="button" data-action="close-dialog" data-dialog="dlg-create" aria-label="关闭"><svg class="ico" aria-hidden="true"><use href="#i-x"></use></svg></button>
    </div>
    <div class="dlg-bd">
      <div class="field">
        <label for="create-name">任务名称 <span class="req" aria-hidden="true">*</span><span class="sr-only">必填</span></label>
        <input id="create-name" type="text" aria-required="true" aria-describedby="create-error" placeholder="例如：对账接口超时日志补齐">
      </div>
      <div class="field-row">
        <div class="field">
          <label for="create-type">类型</label>
          <select id="create-type">
            <option>研发交付</option>
            <option>支持</option>
            <option>客户支持</option>
            <option>技术文档</option>
            <option>社区互动</option>
            <option>跨月</option>
          </select>
        </div>
        <div class="field">
          <label for="create-pri">优先级</label>
          <select id="create-pri"><option>P1</option><option>P0</option><option selected>P2</option></select>
        </div>
      </div>
      <div class="field
…（截断）
~~~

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

### apps/web/src/api/period.ts
~~~
import { ApiError, get, post } from './client';

export interface PeriodInfo {
  id: number;
  month: string;
  status: string;
}

export interface PeriodCreateResult extends PeriodInfo {
  created: boolean;
}

export async function getPeriodByMonth(
  month: string,
): Promise<PeriodInfo | null> {
  try {
    return await get<PeriodInfo>(`/periods/${encodeURIComponent(month)}`);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) {
      return null;
    }
    throw cause;
  }
}

export function ensurePeriod(month: string): Promise<PeriodCreateResult> {
  return post('/periods', { body: { month } });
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