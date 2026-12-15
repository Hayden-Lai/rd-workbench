# EP-09b 我的计划页签：去掉虚构内容、修正分类筛选与状态文案

EP-09 第 3 轮版本已作为 WIP 提交（acb1f1c）。总管审阅发现 3 处问题，本任务只改 apps/web/src/components/tasks/MyPlanTab.vue 与 MyPlanTab.spec.ts（必要时 MyWorkView.spec.ts），在现有代码上小改。

## 问题 1：虚构内容（P0，必须删）
MyPlanTab.vue 的计划状态条写死了「版本 v2」和一句「相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。」，这是设计稿里的示意文字，**后端没有这些数据**。
- 状态条只显示计划状态 tag：草稿状态显示「待确认」，否则显示 statusLabel；不要版本号、不要那句说明；整条状态条里没有其他内容时只保留 tag。
- 相应测试里若有断言这些文字，改为断言它们不存在。

## 问题 2：分类筛选失效（原规格有误，以此为准）
任务的 category 字段真实取值是 'A' | 'B' | 'C' | 'D' | 'W4'（见 docs/requirements.md：A=核心专业研发交付；B=客户支持；C=技术文档；D=社区互动；W4=协作运营，非计分只占容量）。当前筛选按钮的文案与 category 不匹配，除「全部」外筛选都是空。改为：
- 按钮（el-radio-group）：全部 / 研发交付(A) / 客户支持(B) / 技术文档(C) / 社区互动(D) / 协作运营(W4)。去掉「支持」「跨月」两个按钮（后端没有对应分类）。
- 每个按钮的 value 用 category 代码（'ALL' 表示全部），按钮显示中文文案；过滤用 task.category === value。
- 表格里「分类」列的 el-tag 显示中文名（研发交付 等），不显示 A/B 代码本身。
- 补测试：tasks 含 A 与 B 两种 category，点击「客户支持」后表格只剩 B 的任务；点「全部」恢复。

## 问题 3：任务状态显示成英文代码
表格里状态显示了 'todo'。statusText 的映射键与真实状态不一致。改为与 components/tasks/TaskList.vue 的 STATUS_LABEL 完全一致：draft 草稿、todo 待开始、active 进行中、blocked 阻塞、pending 待验收、accepted 已验收、rejected 已驳回、cancelled 已取消；statusTone/颜色函数同步加上 todo、rejected。补测试：status 为 todo 时显示「待开始」。

## 不要做
不改 api 目录、TaskList.vue、router、stores、layout；不新建 clock.ts；不删已有测试用例名。

## 验收
lint/typecheck/test/build 全绿；3 个问题各有代码和测试对应。
