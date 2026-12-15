# 数据模型（研发工作台）

> 本文件是数据结构的权威说明。**先改本文件，再写迁移**；迁移文件 `apps/api/migrations/NNNN_<说明>.sql` **只新增、不修改旧文件**（执行器校验和，改动即失败）。破坏性变更走「扩展 → 迁移数据 → 收缩」三步；每个迁移文件一个事务；上线迁移需用户批准。

## 1. 数据模型约定

- 表名**单数 snake_case**（`app_user` 避开保留字 `user`），字段 snake_case；主键 `id bigint generated always as identity`；业务编号另设唯一列（如 `task_no`）。
- 时间 `timestamptz`（以 Asia/Shanghai 展示）；日期 `date`，经类型解析器以 `YYYY-MM-DD` 字符串进出，避免时区漂移；月份 `YYYY-MM` 以 `text` 存储并加 CHECK。
- 分值/人天 `numeric(8,2)`，解析为 number；**人天按 0.5 颗粒**（CHECK）；**跨月预分每月四舍五入到 0.1，验收补足月使合计恰好等于任务分 P**（手册未规定舍入，本规则为总管补充）。
- 枚举用 `text` + CHECK（比 PG enum 好迁移）；JSON 快照用 `jsonb`。
- 所有表有 `created_at`、`updated_at`；需乐观并发的表有 `version int`；软删除仅用于有历史引用的主数据（`is_active`），业务数据不物理删除。
- 审计在同一事务内写入（失败则整个业务回滚），敏感字段脱敏；`audit_log` 由触发器禁止 UPDATE/DELETE。
- 迁移规则：`apps/api/migrations/NNNN_<说明>.sql` 只新增、不修改旧文件；先改本文件再写迁移。

## 2. 表清单（初稿，随任务细化；列只列关键项）

### 2.1 身份与权限（迁移 0002）

- `app_user`：username(unique)、display_name、email、phone、password_hash、status(active/disabled)、primary_role_id、kpi_role_id、org_unit_id、wecom_userid(预留)、token_version、failed_login_count、locked_until、must_change_password、assess_adjust(jsonb，新人/请假/免考核)、notification_prefs(jsonb，迁移 0015，免打扰时段与渠道)。
- `role`：code(unique)、name、description、data_scope(self/group/team/related/all)、is_default、is_immutable、is_active。
- `permission`：code(unique)、menu_key、action_key、manual_code(手册权限码别名)、group_name、sensitive。
- `role_permission`：(role_id, permission_id)，unique(role_id, permission_id)。
- `user_role`：(user_id, role_id, is_primary)，unique(user_id, role_id)。
- `user_permission_override`：(user_id, permission_id, effect grant/revoke, reason, granted_by)。
- `user_scope_override`：(user_id, scope self/group/team/related/all, reason, confirmed_by)。
- `org_unit`：type(team/group)、name、parent_id、leader_user_id。
- `kpi_role`：code(unique)、floor/cap(A、B、C、D 各两列)、redeemable_total、band_json、is_active。

外键关系（均 ON DELETE RESTRICT）：

- `app_user.primary_role_id → role.id`
- `app_user.kpi_role_id → kpi_role.id`
- `app_user.org_unit_id → org_unit.id`
- `org_unit.parent_id → org_unit.id`
- `org_unit.leader_user_id → app_user.id`（循环引用，建表后通过 ALTER TABLE 补外键）
- `role_permission.role_id → role.id`
- `role_permission.permission_id → permission.id`
- `user_role.user_id → app_user.id`
- `user_role.role_id → role.id`
- `user_permission_override.user_id → app_user.id`
- `user_permission_override.permission_id → permission.id`
- `user_permission_override.granted_by → app_user.id`
- `user_scope_override.user_id → app_user.id`
- `user_scope_override.confirmed_by → app_user.id`

### 2.2 审计（迁移 0003）

- `audit_log`：actor_id、action、target_type、target_id、before jsonb、after jsonb、reason、result、request_id、created_at；**触发器禁止 UPDATE/DELETE**。

### 2.3 配置（迁移 0004）

- `work_type`：code、category、name、fixed_points、default_days、accept_mode(full/sample/…)、is_system、is_active。
- `dod_template`：work_type_code、name、deliverables、criteria、evidence_req、is_default。
- `rule_version`：version_no、effective_month、status、created_by、approved_by、snapshot jsonb。
- `rule_param`：key、value jsonb、effective_month、rule_version_id；unique(key, effective_month)。
- `calendar_day`：day date PK、kind work/rest/adjust_work、note。
- `notification_template`：event、title_tpl、body_tpl、channel、enabled。
- `suggestion_rule`：code、name、priority、scope、condition jsonb、prompt、output_constraint jsonb、enabled、is_preset。
- `system_setting`：key、value jsonb。
- `init_baseline`：kind、payload jsonb、version。

### 2.4 计划、任务、验收（迁移 0005）

- `period`：month 'YYYY-MM' unique、status draft/active/locked/closed、timeline jsonb。
- `monthly_plan`：user_id、period_id、status draft/confirmed/locked、confirmed_at、locked_at、locked_by、auto_locked；unique(user_id, period_id)。
- `plan_objection`：plan_id、scope、reason、resolution、resolved_by。
- `task`：task_no unique、title、owner_id、project_id null（迁移 0021 补外键）、category A/B/C/D/W4、work_type_code、work_type_snapshot jsonb、fixed_points、priority P0–P3、status draft/todo/active/blocked/pending/accepted/rejected/cancelled/closed、start_date、due_date、plan_days、progress、dod_snapshot jsonb、is_cross_month、is_sampled、source_type/source_id、created_by、period_id、predecessor_task_id（迁移 0021）、predecessor_lag_days（迁移 0021）。
- `task_month_alloc`：task_id、month、plan_days D_m、prepaid_points、settled bool；unique(task_id, month)。
- `task_change_log`：task_id、changed_by、type（迁移 0012 增加）、before jsonb、after jsonb、reason、created_at。
- `task_evidence`：task_id、version、text、links jsonb、attachment_ids jsonb（迁移 0013）、submitted_at、is_late、created_at/updated_at（迁移 0013）；unique(task_id, version)。
- `attachment`：owner_type、owner_id、stored_name（相对路径 text，迁移 0010 由 uuid 改为 text）、original_name、mime、size、sha256、uploaded_by、created_at。
- `acceptance`：task_id、reviewer_id、result pass/fail/auto_pass、reason、mode full/sample、decided_at、is_self_review_exception；unique(task_id)。
- `cycle_change_request`：task_id、applicant_id、approver_id、before jsonb、after jsonb、reason、status pending/approved/rejected、count_no、decided_at。
- `notification`：user_id、event、title、body、link、read_at、created_at、updated_at（迁移 0009 补齐 updated_at）。

外键关系（均 ON DELETE RESTRICT）：

- `monthly_plan.user_id → app_user.id`
- `monthly_plan.period_id → period.id`
- `monthly_plan.locked_by → app_user.id`
- `plan_objection.plan_id → monthly_plan.id`
- `plan_objection.resolved_by → app_user.id`
- `task.owner_id → app_user.id`
- `task.created_by → app_user.id`
- `task.period_id → period.id`
- `task.project_id → project.id`（迁移 0021）
- `task.predecessor_task_id → task.id`（迁移 0021）
- `task_month_alloc.task_id → task.id`
- `task_change_log.task_id → task.id`
- `task_change_log.changed_by → app_user.id`
- `task_evidence.task_id → task.id`
- `attachment.uploaded_by → app_user.id`
- `acceptance.task_id → task.id`
- `acceptance.reviewer_id → app_user.id`
- `cycle_change_request.task_id → task.id`
- `cycle_change_request.applicant_id → app_user.id`
- `cycle_change_request.approver_id → app_user.id`
- `notification.user_id → app_user.id`

索引：

- `task_owner_period_idx`：(owner_id, period_id)
- `task_status_due_idx`：(status, due_date)
- `task_period_idx`：(period_id)
- `task_owner_idx`：(owner_id)
- `task_project_idx`：(project_id)（迁移 0021）
- `task_predecessor_idx`：(predecessor_task_id)（迁移 0021）
- `monthly_plan_period_idx`：(period_id)
- `monthly_plan_user_idx`：(user_id)
- `task_month_alloc_task_idx`：(task_id)
- `task_evidence_task_idx`：(task_id)
- `acceptance_task_idx`：(task_id)
- `cycle_change_request_task_idx`：(task_id)
- `notification_user_read_idx`：(user_id, read_at)

### 2.5 结算（迁移 0006）

- `settlement_batch`：period_id、status draft/published、version、published_by、published_at。
- `settlement_row`：batch_id、user_id、a/b/c/d points、total、a_rate、a_share、feedback、kpi_raw/capped/score、rule_version_no、detail jsonb；已发布行不可更新。
- `appeal`：type(结算/验收/调分/计算/程序)、applicant_id、target jsonb、reason text（迁移 0020，新建必须写入，旧数据兼容 target.reason）、status、handler_id、result、escalated、decided_at timestamptz（迁移 0020，处理/覆盖时写入）。

### 2.6 销售侧（迁移 0007）

- `support_ticket`：ticket_no、customer、model、fw_version、issue、repro、expected_at、contact、submitter_id、priority、tier S1/S2/S2L/project、status、assignee_id、root_cause、action、verification、confirmed_at、task_id；档位审批 `tier_status` 与转项目 `converted_to_project`（迁移 0016）。
- `support_ticket_event`：支持单事件。
- `content_demand`：demand_no、title、audience、expected_at、kind、refs、format、submitter_id、status、reviewer_id、claimer_id、task_id；迁移 0017 补充 `EXECUTING/PENDING_REVIEW/CONFIRMED/DONE` 状态与 `collaborator_id/collaborator_share` 协作分成字段。
- `content_demand_event`：内容需求事件。
- `content_topic`：团队池选题（P1 页面）。

### 2.7 AI（迁移 0008，P0b）

- `ai_provider`：name、protocol、base_url、api_key_ciphertext、key_last4、timeout_ms、retries、enabled。
- `ai_model`：provider_id、model_id、capability、context_window、is_default。
- `ai_route`：feature、primary_model_id、fallback_model_id、enabled default false。
- `suggestion_run`：user_id、rule_ids、source rule/ai、prompt_version、input_hash、output jsonb、fallback_reason。

### 2.8 项目与 P1 预留（项目核心表由迁移 0021 落表）

- `project`（迁移 0021）：id、code(unique)、name、description、difficulty(S/M/L/XL)、priority(P0–P3)、status(active/paused/completed/cancelled)、pm_id、deliverables jsonb、paused_at、created_by、created_at、updated_at、deleted_at。
- `project_member`（迁移 0021）：(project_id, user_id) 主键、member_role(member/observer)、joined_at。
- `project_status_log`（迁移 0021）：id、project_id、from_status、to_status、reason、actor_id、created_at。
- `milestone`、`project_risk`、`community_log`、`exception_record`（P1 预留，不在本轮迁移）。
- pg-boss 自建 `pgboss` schema。

外键关系（均 ON DELETE RESTRICT）：

- `project.pm_id → app_user.id`
- `project.created_by → app_user.id`
- `project_member.project_id → project.id`
- `project_member.user_id → app_user.id`
- `project_status_log.project_id → project.id`
- `project_status_log.actor_id → app_user.id`

索引：

- `project_member_user_idx`：(user_id)
- `project_status_log_project_idx`：(project_id)
