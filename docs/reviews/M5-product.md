```json
{"status":"DONE_WITH_CONCERNS","files":["docs/plan/m5-project-module-breakdown.md"],"needs":[],"concerns":["拆分中 PRJ-09 项目附件未展开，需确认是否本期实现；R-PRJ-07 里程碑提醒、R-PRJ-10 项目审核状态、R-PRJ-09 插入任务/跨组指派/变更预览均被列为非目标，需用户确认是否接受；PRJ-06 甘特拖拽对非草稿任务的周期变更申请流程未明确前端交互细节；PRJ-02 中 project.view 权限与 R-PRJ-03 观察者/非成员直属组长经理只读的映射关系需确认"],"self_review":"对照任务卡逐条检查：PRJ-01~PRJ-09 覆盖了 R-PRJ-01~R-PRJ-08 及 R-TASK-01 所属项目、R-CYCLE-14 级联的核心内容；非目标清单明确排除了 R-PRJ-07 里程碑提醒、R-PRJ-09 插入任务/跨组指派/变更预览、R-PRJ-10 项目审核状态，与需求存在范围裁剪，已在 concerns 中标注；PRJ-09 项目附件未展开，需用户确认是否本期实现；各子任务验收标准已按 5 角色权限期望细化"}
<<<FILE path="docs/plan/m5-project-module-breakdown.md">>>
# M5 项目模块与甘特图 - 任务拆分与验收标准

## 一、拆分覆盖检查

### 1.1 需求覆盖情况

| 需求编号 | 需求摘要 | 拆分覆盖 | 说明 |
|---|---|---|---|
| R-PRJ-01 | 项目字段、进度计算 | PRJ-01、PRJ-02 | 字段在迁移中定义，进度在 PRJ-02 列表/详情接口实现 |
| R-PRJ-02 | 权限：project.create / project.manage / PM 自动获得本项目 manage | PRJ-02 | 5 角色 HTTP 测试覆盖 |
| R-PRJ-03 | 成员可见范围、销售不得加入、观察者只读不显示任务分 | PRJ-02、PRJ-05 | 前端菜单隐藏 + 后端权限校验 |
| R-PRJ-04 | 管理权限者可管理成员/任务，≤50 未取消任务，成员移除限制，PM 转交 | PRJ-02、PRJ-04 | 后端校验覆盖 |
| R-PRJ-05 | 项目有效进度公式、完成数、无未取消任务时进度 0 | PRJ-02 | 进度计算在列表/详情接口 |
| R-PRJ-06 | 项目完成/暂停/恢复/取消/重开规则、暂停期间只读、取消冲销、完成后申诉重开 | PRJ-03 | 状态规则用例覆盖 |
| R-PRJ-07 | 里程碑提醒 | ❌ 非目标 | 明确排除，需用户确认 |
| R-PRJ-08 | 项目附件 | PRJ-09（未展开） | 时间不够放最后，需确认是否本期实现 |
| R-PRJ-09 | FS 前置、插入属性、甘特拖动、计划锁定变更预览、跨组指派草稿 | 部分覆盖 | FS 前置存储+校验+甘特连线在 PRJ-01/PRJ-04/PRJ-06；插入属性、变更预览、跨组指派草稿为非目标 |
| R-PRJ-10 | 项目审核状态、已删除项目标签 | ❌ 非目标 | 明确排除，需用户确认 |
| R-TASK-01 | 任务字段含所属项目 | PRJ-01、PRJ-04、PRJ-07 | project_id 外键 + 任务挂项目校验 + 前端选择 |
| R-CYCLE-14 | 系统级联日期重算不走审批 | PRJ-03（恢复顺延） | FS 前置变动后继自动顺延本期不做，记为风险 |

### 1.2 遗漏与冲突

1. **PRJ-09 项目附件未展开**：R-PRJ-08 要求成员可查看/下载，PM/经理/BOSS 可上传/删除，类型/大小限制、鉴权、审计。拆分中仅一行「复用 attachment 表 owner_type='project'」，未拆子任务，需确认是否本期实现。
2. **R-PRJ-07 里程碑提醒**：拆分明确列为非目标，但需求中里程碑是项目模块的一部分。需用户确认是否接受本期不做。
3. **R-PRJ-10 项目审核状态**：拆分明确列为非目标，但原型独有。需用户确认是否接受本期不做。
4. **R-PRJ-09 插入任务**：拆分明确列为非目标，但需求中插入属性与任务验收有关联（宿主有未完成插入任务不能验收）。需用户确认是否接受本期不做。
5. **R-PRJ-03 观察者与非成员直属组长/经理只读**：PRJ-02 权限描述中未明确「观察者」角色如何进入项目、project.view 权限如何授予观察者。需确认观察者的权限模型。
6. **PRJ-06 甘特拖拽对非草稿任务的周期变更申请**：拆分提到「其他任务有 cycle.adjust 走直接调整（填原因），否则提交周期变更申请」，但前端交互细节（弹窗、原因填写、申请提交后的反馈）未展开。

---

## 二、子任务拆分

### PRJ-01：数据库迁移与约束

#### PRJ-01-1：project 表迁移
- **内容**：创建 project 表，字段：id、name（名称）、code（编号）、description（描述）、difficulty（难度 S/M/L/XL）、priority（优先级）、status（状态）、pm_id（PM 用户 ID）、created_at、updated_at、deleted_at（软删除）。
- **验收标准**：
  - Given 空数据库，When 执行迁移，Then project 表创建成功，字段类型正确。
  - Given 插入难度为「XX」的记录，When 校验，Then 数据库报错（难度仅 S/M/L/XL）。
  - Given 插入状态为「XX」的记录，When 校验，Then 数据库报错（状态仅允许：进行中/暂停/已完成/已取消/已重开等枚举值）。

#### PRJ-01-2：project_member 表迁移
- **内容**：创建 project_member 表，字段：id、project_id（外键）、user_id（外键）、role（成员/观察者）、joined_at、created_at。
- **验收标准**：
  - Given 空数据库，When 执行迁移，Then project_member 表创建成功。
  - Given 插入 project_id 不存在的记录，When 校验，Then 数据库报外键错误。
  - Given 插入 role 为「XX」的记录，When 校验，Then 数据库报错（role 仅成员/观察者）。

#### PRJ-01-3：project_status_log 表迁移
- **内容**：创建 project_status_log 表，字段：id、project_id（外键）、from_status、to_status、reason（必填）、operator_id、created_at。
- **验收标准**：
  - Given 空数据库，When 执行迁移，Then project_status_log 表创建成功。
  - Given 插入 reason 为空的记录，When 校验，Then 数据库报错（reason 必填）。

#### PRJ-01-4：task 表加 project_id 外键与前置字段
- **内容**：task 表加 project_id（可空外键）、predecessor_task_id（可空外键，自引用）、predecessor_lag_days（整数，0–5）。
- **验收标准**：
  - Given 空数据库，When 执行迁移，Then task 表新增字段成功。
  - Given 插入 project_id 不存在的任务，When 校验，Then 数据库报外键错误。
  - Given 插入 predecessor_task_id 指向自己的任务，When 校验，Then 数据库报错（不能自前置）。
  - Given 插入 predecessor_lag_days 为 6 的任务，When 校验，Then 数据库报错（滞后仅 0–5 工作日）。
  - Given 插入 predecessor_task_id 指向其他项目任务的任务，When 校验，Then 数据库报错（FS 前置仅同项目）。

#### PRJ-01-5：data-model.md 同步
- **内容**：更新 docs/data-model.md，补充 project、project_member、project_status_log 表结构，task 表新增字段说明。
- **验收标准**：
  - Given 迁移完成，When 查看 data-model.md，Then 表结构与迁移一致，字段说明完整。

---

### PRJ-02：项目增删改查与成员 API

#### PRJ-02-1：项目列表接口
- **内容**：GET /projects，支持分页、筛选（状态、难度、优先级）、排序。权限：有 project.view 才能看；销售 403；工程师只看到自己参与的项目；经理/BOSS 看到全部；PM（工程师）看到自己管理的项目。返回含进度（R-PRJ-05 公式）。
- **验收标准**：
  - Given 销售角色，When 调用 GET /projects，Then 返回 403。
  - Given 工程师角色，When 调用 GET /projects，Then 只返回自己参与的项目（作为成员或 PM）。
  - Given 经理角色，When 调用 GET /projects，Then 返回全部项目。
  - Given BOSS 角色，When 调用 GET /projects，Then 返回全部项目。
  - Given 项目有任务（未验收进度 50%、分 10；验收通过进度 100%、分 20；驳回进度 0%、分 5），When 调用 GET /projects，Then 进度 = (50×10 + 100×20 + 0×5) / (10+20+5) = 71.43%。
  - Given 项目无未取消任务，When 调用 GET /projects，Then 进度为 0。

#### PRJ-02-2：项目详情接口
- **内容**：GET /projects/:id，返回项目全貌（字段、成员、任务列表、交付 DoD、状态日志）。权限：成员可看全貌/任务/任务分/甘特/里程碑/附件，但不能看他人个人总分/结算；观察者与非成员直属组长/经理只读且不显示任务分。
- **验收标准**：
  - Given 项目成员，When 调用 GET /projects/:id，Then 返回项目全貌含任务分。
  - Given 观察者，When 调用 GET /projects/:id，Then 返回项目全貌但不含任务分。
  - Given 非成员直属组长，When 调用 GET /projects/:id，Then 返回项目全貌但不含任务分（只读）。
  - Given 销售，When 调用 GET /projects/:id，Then 返回 403。
  - Given 非成员非直属组长工程师，When 调用 GET /projects/:id，Then 返回 403。

#### PRJ-02-3：新建项目接口
- **内容**：POST /projects，字段：名称、编号、描述、难度、优先级、PM、成员。权限：需 project.create。PM 自动成为成员并自动获得本项目 project.manage。
- **验收标准**：
  - Given 无 project.create 权限的工程师，When 调用 POST /projects，Then 返回 403。
  - Given 有 project.create 权限的经理，When 调用 POST /projects 且 PM 为工程师 A，Then 项目创建成功，A 自动成为成员且自动获得本项目 project.manage。
  - Given 有 project.create 权限的经理，When 调用 POST /projects 且成员含销售，Then 返回 400（销售不得加入项目）。
  - Given 有 project.create 权限的经理，When 调用 POST /projects 且成员无 project.view 权限，Then 返回 400（成员必须有 project.view）。

#### PRJ-02-4：编辑项目接口
- **内容**：PATCH /projects/:id，可编辑名称、描述、难度、优先级、状态（仅管理权限者）。权限：全局 project.manage 或本项目 PM。
- **验收标准**：
  - Given 本项目 PM（工程师），When 调用 PATCH /projects/:id 修改描述，Then 修改成功。
  - Given 非 PM 工程师成员，When 调用 PATCH /projects/:id，Then 返回 403。
  - Given 经理，When 调用 PATCH /projects/:id，Then 修改成功。
  - Given BOSS，When 调用 PATCH /projects/:id，Then 修改成功。

#### PRJ-02-5：删除项目接口
- **内容**：DELETE /projects/:id，权限：需 project.delete 且项目无未取消任务。软删除。
- **验收标准**：
  - Given 有 project.delete 权限的经理，When 调用 DELETE /projects/:id 且项目无未取消任务，Then 删除成功（软删除）。
  - Given 有 project.delete 权限的经理，When 调用 DELETE /projects/:id 且项目有未取消任务，Then 返回 400（有未取消任务不能删除）。
  - Given 无 project.delete 权限的 PM，When 调用 DELETE /projects/:id，Then 返回 403。

#### PRJ-02-6：成员管理接口
- **内容**：POST /projects/:id/members（添加成员）、DELETE /projects/:id/members/:userId（移除成员）。权限：本项目 PM 或全局 project.manage。成员必须有 project.view（销售不能加入）；有未取消任务的成员不能移除。
- **验收标准**：
  - Given 本项目 PM，When 调用 POST /projects/:id/members 添加工程师 B，Then 添加成功。
  - Given 本项目 PM，When 调用 POST /projects/:id/members 添加销售，Then 返回 400（销售不得加入项目）。
  - Given 本项目 PM，When 调用 DELETE /projects/:id/members/:userId 移除有未取消任务的成员，Then 返回 400（有未取消任务的成员不能移除）。
  - Given 非 PM 工程师成员，When 调用 POST /projects/:id/members，Then 返回 403。

#### PRJ-02-7：PM 转交接口
- **内容**：PATCH /projects/:id/pm，字段：new_pm_id。权限：本项目 PM 或全局 project.manage。新 PM 必须是成员或自动入组；旧 PM 降为成员。
- **验收标准**：
  - Given 本项目 PM，When 调用 PATCH /projects/:id/pm 且新 PM 已是成员，Then 转交成功，旧 PM 降为成员。
  - Given 本项目 PM，When 调用 PATCH /projects/:id/pm 且新 PM 不是成员，Then 转交成功，新 PM 自动入组，旧 PM 降为成员。
  - Given 非 PM 工程师成员，When 调用 PATCH /projects/:id/pm，Then 返回 403。

---

### PRJ-03：项目状态规则

#### PRJ-03-1：项目完成接口
- **内容**：POST /projects/:id/complete，字段：dod_checks（逐项勾选交付 DoD）。权限：本项目 PM 或全局 project.manage。条件：全部未取消任务已验收 + 交付 DoD 全勾。
- **验收标准**：
  - Given 项目全部未取消任务已验收且 DoD 全勾，When PM 调用 complete，Then 项目状态变为已完成，写 project_status_log。
  - Given 项目有未验收任务，When PM 调用 complete，Then 返回 400（有未验收任务不能完成）。
  - Given 项目 DoD 未全勾，When PM 调用 complete，Then 返回 400（DoD 未全勾不能完成）。
  - Given 非管理者，When 调用 complete，Then 返回 403。

#### PRJ-03-2：项目暂停接口
- **内容**：POST /projects/:id/pause，字段：reason（必填）。权限：本项目 PM 或全局 project.manage。暂停期间项目与未完成任务只读。
- **验收标准**：
  - Given 进行中项目，When PM 调用 pause 且 reason 非空，Then 项目状态变为暂停，写 project_status_log 和审计。
  - Given 进行中项目，When PM 调用 pause 且 reason 为空，Then 返回 400（原因必填）。
  - Given 暂停期间，When 尝试新建项目任务，Then 返回 400（暂停期间不能新建任务）。
  - Given 非管理者，When 调用 pause，Then 返回 403。

#### PRJ-03-3：项目恢复接口
- **内容**：POST /projects/:id/resume，字段：reason（必填）。权限：本项目 PM 或全局 project.manage。恢复时未完成任务按暂停工作日顺延（系统级联，不走审批，写 task_change_log）。
- **验收标准**：
  - Given 暂停项目，When PM 调用 resume 且 reason 非空，Then 项目状态变为进行中，未完成任务截止日期按暂停工作日顺延，写 task_change_log。
  - Given 暂停项目，When PM 调用 resume 且 reason 为空，Then 返回 400（原因必填）。
  - Given 非管理者，When 调用 resume，Then 返回 403。

#### PRJ-03-4：项目取消接口
- **内容**：POST /projects/:id/cancel，字段：reason（必填）。权限：本项目 PM 或全局 project.manage。取消时未验收任务置为已取消（0 分，预分冲销），已验收保留。
- **验收标准**：
  - Given 进行中项目有未验收任务，When PM 调用 cancel 且 reason 非空，Then 项目状态变为已取消，未验收任务置为已取消且 0 分，已验收任务保留。
  - Given 进行中项目，When PM 调用 cancel 且 reason 为空，Then 返回 400（原因必填）。
  - Given 非管理者，When 调用 cancel，Then 返回 403。

#### PRJ-03-5：项目重开接口
- **内容**：POST /projects/:id/reopen，字段：reason（必填）。权限：本项目 PM 或全局 project.manage。完成后任务被申诉推翻则项目重开。
- **验收标准**：
  - Given 已完成项目，When PM 调用 reopen 且 reason 非空，Then 项目状态变为进行中，写 project_status_log。
  - Given 已完成项目，When PM 调用 reopen 且 reason 为空，Then 返回 400（原因必填）。
  - Given 非管理者，When 调用 reopen，Then 返回 403。

#### PRJ-03-6：无未取消任务项目特批取消接口
- **内容**：POST /projects/:id/cancel-special，字段：reason（必填）。权限：仅 BOSS。无未取消任务的项目不能完成只能取消，BOSS 特批需原因+审计。
- **验收标准**：
  - Given 无未取消任务的项目，When BOSS 调用 cancel-special 且 reason 非空，Then 项目状态变为已取消，写审计。
  - Given 无未取消任务的项目，When PM 调用 cancel-special，Then 返回 403（仅 BOSS 可特批）。
  - Given 无未取消任务的项目，When BOSS 调用 cancel-special 且 reason 为空，Then 返回 400（原因必填）。

---

### PRJ-04：任务挂项目与 FS 前置

#### PRJ-04-1：新建任务挂项目校验
- **内容**：POST /tasks 带 project_id 时校验：项目存在、未删除、进行中、负责人是项目成员、操作人可管理项目或就是负责人本人、仅 A 类、单项目未取消任务 ≤50。
- **验收标准**：
  - Given 项目存在且进行中，When 项目 PM 创建任务挂该项目且负责人是项目成员，Then 创建成功。
  - Given 项目不存在，When 创建任务挂该项目，Then 返回 400（项目不存在）。
  - Given 项目已删除，When 创建任务挂该项目，Then 返回 400（项目已删除）。
  - Given 项目已暂停，When 创建任务挂该项目，Then 返回 400（项目暂停期间不能新建任务）。
  - Given 负责人不是项目成员，When 创建任务挂该项目，Then 返回 400（负责人必须是项目成员）。
  - Given 操作人不是项目管理者也不是负责人本人，When 创建任务挂该项目，Then 返回 403。
  - Given 任务不是 A 类，When 创建任务挂该项目，Then 返回 400（仅 A 类任务可挂项目）。
  - Given 项目已有 50 个未取消任务，When 创建任务挂该项目，Then 返回 400（单项目未取消任务 ≤50）。

#### PRJ-04-2：编辑任务挂项目校验
- **内容**：PATCH /tasks/:id 带 project_id 时校验同上。
- **验收标准**：
  - Given 任务已挂项目，When 项目 PM 编辑任务且 project_id 不变，Then 编辑成功。
  - Given 任务已挂项目，When 非项目管理者编辑任务且不是负责人本人，Then 返回 403。
  - Given 任务已挂项目，When 编辑任务改挂其他项目且负责人不是新项目成员，Then 返回 400。

#### PRJ-04-3：FS 前置接口
- **内容**：POST /tasks 或 PATCH /tasks/:id 带 predecessor_task_id 时校验：同项目、最多 1 个、0–5 工作日滞后、不成环。
- **验收标准**：
  - Given 同项目任务 A 和 B，When 创建任务 B 且 predecessor_task_id=A、lag=2，Then 创建成功。
  - Given 不同项目任务 A 和 B，When 创建任务 B 且 predecessor_task_id=A，Then 返回 400（FS 前置仅同项目）。
  - Given 任务 B 已有前置任务，When 再设置 predecessor_task_id=A，Then 返回 400（最多 1 个前置）。
  - Given 任务 A 前置 B、B 前置 A，When 设置成环，Then 返回 400（不成环）。
  - Given lag=6，When 设置前置，Then 返回 400（滞后仅 0–5 工作日）。

#### PRJ-04-4：甘特数据接口
- **内容**：GET /projects/:id/gantt，返回项目任务列表（含开始/截止、前置关系、进度、负责人）。权限：项目成员可看。
- **验收标准**：
  - Given 项目成员，When 调用 GET /projects/:id/gantt，Then 返回任务列表含前置关系。
  - Given 非项目成员，When 调用 GET /projects/:id/gantt，Then 返回 403。

---

### PRJ-05：前端项目列表与详情页

#### PRJ-05-1：引入 Element Plus
- **内容**：前端项目引入 Element Plus（按需引入），主色 indigo，风格见 docs/design/ui-guidelines.md。
- **验收标准**：
  - Given 前端项目，When 启动，Then Element Plus 组件可用，主色为 indigo。
  - Given 前端项目，When 构建，Then 无报错。

#### PRJ-05-2：项目列表页 /projects
- **内容**：项目列表页，显示项目名称、编号、状态、难度、优先级、进度、PM、成员数。支持筛选（状态、难度、优先级）和排序。菜单加「项目」。
- **验收标准**：
  - Given 销售角色，When 登录，Then 看不到「项目」菜单。
  - Given 工程师角色，When 打开 /projects，Then 只看到自己参与的项目。
  - Given 经理角色，When 打开 /projects，Then 看到全部项目。
  - Given BOSS 角色，When 打开 /projects，Then 看到全部项目。
  - Given 项目列表，When 点击筛选状态，Then 列表按状态过滤。
  - Given 项目列表，When 点击排序，Then 列表按难度/优先级排序。

#### PRJ-05-3：项目详情页 /projects/:id（概览）
- **内容**：项目详情页概览 Tab，显示项目字段（名称、编号、描述、难度、优先级、状态、PM、成员、进度、完成数）。
- **验收标准**：
  - Given 项目成员，When 打开 /projects/:id，Then 看到项目全貌含任务分。
  - Given 观察者，When 打开 /projects/:id，Then 看到项目全貌但不含任务分。
  - Given 销售，When 打开 /projects/:id，Then 看不到页面（403 或无权限提示）。

#### PRJ-05-4：项目详情页（任务 Tab）
- **内容**：项目详情页任务 Tab，显示项目任务列表（编号、标题、负责人、状态、进度、任务分）。管理权限者可新建/编辑/删除/复制项目任务并指派。
- **验收标准**：
  - Given 项目成员，When 打开任务 Tab，Then 看到任务列表含任务分。
  - Given 观察者，When 打开任务 Tab，Then 看到任务列表但不含任务分。
  - Given 项目 PM，When 打开任务 Tab，Then 看到新建/编辑/删除/复制按钮。
  - Given 非 PM 工程师成员，When 打开任务 Tab，Then 看不到新建/编辑/删除/复制按钮。

#### PRJ-05-5：项目详情页（成员 Tab）
- **内容**：项目详情页成员 Tab，显示成员列表（姓名、角色）。管理权限者可添加/移除成员、转交 PM。
- **验收标准**：
  - Given 项目 PM，When 打开成员 Tab，Then 看到添加/移除成员、转交 PM 按钮。
  - Given 非 PM 工程师成员，When 打开成员 Tab，Then 看不到添加/移除成员、转交 PM 按钮。
  - Given 项目 PM，When 添加销售为成员，Then 提示「销售不得加入项目」。

#### PRJ-05-6：项目详情页（交付 DoD Tab）
- **内容**：项目详情页交付 DoD Tab，显示 DoD 列表（每行一条），管理权限者可勾选。
- **验收标准**：
  - Given 项目 PM，When 打开交付 DoD Tab，Then 看到 DoD 列表和勾选框。
  - Given 非 PM 工程师成员，When 打开交付 DoD Tab，Then 看到 DoD 列表但不可勾选。

#### PRJ-05-7：新建/编辑项目弹窗
- **内容**：新建/编辑项目弹窗，字段：名称、编号、描述、难度、优先级、PM、成员。权限：新建需 project.create，编辑需本项目 PM 或全局 project.manage。
- **验收标准**：
  - Given 有 project.create 权限的经理，When 打开新建项目弹窗，Then 可填写字段并提交。
  - Given 无 project.create 权限的工程师，When 打开新建项目弹窗，Then 看不到新建按钮或提示无权限。
  - Given 本项目 PM，When 打开编辑项目弹窗，Then 可编辑字段并提交。

#### PRJ-05-8：状态操作弹窗
- **内容**：状态操作弹窗（完成/暂停/恢复/取消/重开），必填原因。权限：本项目 PM 或全局 project.manage；无未取消任务项目特批取消仅 BOSS。
- **验收标准**：
  - Given 项目 PM，When 点击暂停，Then 弹窗要求填写原因，提交后项目状态变为暂停。
  - Given 项目 PM，When 点击暂停且原因为空，Then 提示「原因必填」。
  - Given 非 PM 工程师成员，When 打开状态操作弹窗，Then 看不到操作按钮或提示无权限。

---

### PRJ-06：甘特图

#### PRJ-06-1：甘特图展示
- **内容**：项目详情页甘特图 Tab，使用 frappe-gantt，按项目显示任务条、FS 连线。
- **验收标准**：
  - Given 项目成员，When 打开甘特图 Tab，Then 看到任务条和 FS 连线。
  - Given 项目有前置任务 A 和后继任务 B，When 打开甘特图，Then 看到 A 到 B 的连线。

#### PRJ-06-2：甘特拖拽改日期（草稿任务）
- **内容**：拖拽草稿任务条形改日期，直接 PATCH 任务。
- **验收标准**：
  - Given 草稿任务，When 拖拽条形改日期，Then 直接 PATCH 任务成功，条形更新。
  - Given 草稿任务，When 拖拽失败，Then 条形回滚。

#### PRJ-06-3：甘特拖拽改日期（非草稿任务）
- **内容**：拖拽非草稿任务条形改日期，有 cycle.adjust 权限走直接调整（填原因），否则提交周期变更申请。
- **验收标准**：
  - Given 非草稿任务且有 cycle.adjust 权限，When 拖拽条形改日期，Then 弹窗要求填写原因，提交后直接调整成功。
  - Given 非草稿任务且无 cycle.adjust 权限，When 拖拽条形改日期，Then 弹窗提示提交周期变更申请，提交后等待审批。
  - Given 拖拽失败，When 请求失败，Then 条形回滚。

---

### PRJ-07：新建任务页可选所属项目

#### PRJ-07-1：新建任务页项目选择
- **内容**：新建任务页可选所属项目（只列可挂的项目：进行中、操作人可管理或负责人本人、A 类）。
- **验收标准**：
  - Given 工程师，When 打开新建任务页，Then 看到所属项目下拉框，只列可挂的项目。
  - Given 工程师，When 选择项目后提交，Then 任务创建成功且关联项目。

#### PRJ-07-2：任务详情显示所属项目链接
- **内容**：任务详情页显示所属项目链接。
- **验收标准**：
  - Given 任务已挂项目，When 打开任务详情，Then 看到所属项目链接，点击跳转到项目详情页。
  - Given 任务未挂项目，When 打开任务详情，Then 不显示所属项目链接。

---

### PRJ-08：演示数据

#### PRJ-08-1：演示数据更新
- **内容**：4 个前缀（RK3588 BSP升级、工控主板定制、Wiki文档重构、边缘网关驱动适配）建成项目并关联现有任务；更新 rd-diag/demo_seed.mjs。
- **验收标准**：
  - Given 演示库，When 执行种子脚本，Then 4 个项目创建成功，关联现有任务，进度计算正确。

---

### PRJ-09：项目附件（待确认是否本期实现）

#### PRJ-09-1：项目附件上传/下载/删除
- **内容**：复用 attachment 表 owner_type='project'。成员可查看/下载，PM/经理/BOSS 可上传/删除。类型/大小限制、鉴权、审计。
- **验收标准**：
  - Given 项目成员，When 查看附件列表，Then 看到附件并可下载。
  - Given 项目 PM，When 上传附件，Then 上传成功。
  - Given 非 PM 工程师成员，When 上传附件，Then 返回 403。
  - Given 项目 PM，When 删除附件，Then 删除成功并写审计。
  - Given 上传超大小限制附件，When 上传，Then 返回 400（超大小限制）。

---

## 三、待确认口径（不超过 5 条）

1. **PRJ-09 项目附件是否本期实现？** 拆分中仅一行「时间不够放最后」，未展开子任务。若本期实现，需明确类型/大小限制数值（Q07）。
2. **R-PRJ-07 里程碑提醒、R-PRJ-10 项目审核状态、R-PRJ-09 插入任务/跨组指派/变更预览是否确认本期不做？** 拆分明确列为非目标，但需求中有描述，需用户确认接受范围裁剪。
3. **观察者与非成员直属组长/经理的权限模型**：R-PRJ-03 提到「观察者与非成员的直属组长/经理只读且不显示任务分」，但 PRJ-02 权限描述中未明确观察者如何进入项目、project.view 权限如何授予观察者。需确认观察者是否通过 project_member 表 role='观察者' 管理，以及非成员直属组长/经理如何获得只读权限。
4. **FS 前置变动后后继自动顺延（R-CYCLE-14 级联）本期不做**：拆分记为风险，但需求中明确要求系统级联日期重算不走审批。需确认是否接受本期不做，还是需要至少实现前置变动后后继自动顺延。
5. **甘特拖拽对非草稿任务的周期变更申请前端交互**：拆分提到「提交周期变更申请」，但未明确前端交互细节（弹窗、原因填写、申请提交后的反馈）。需确认是否复用现有周期变更申请流程，还是需要新建前端组件。
<<<END>>>