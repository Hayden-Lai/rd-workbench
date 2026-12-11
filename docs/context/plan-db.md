# 数据库与权限（plan §6.2 / §7 节选）

### 6.2 表清单（初稿，随任务细化；列只列关键项）

**身份与权限（TK 迁移 0002）**
- `app_user`：username(unique)、display_name、email、phone、password_hash、status(active/disabled)、primary_role_id、kpi_role_id、org_unit_id、wecom_userid(预留)、token_version、failed_login_count、locked_until、must_change_password、assess_adjust(jsonb, 新人/请假/免考核)。
- `role`：code(unique)、name、description、data_scope、is_default、is_immutable、is_active。 `permission`：code(unique)、menu_key、action_key、manual_code(手册权限码别名)、group_name、sensitive。 `role_permission`(role_id, permission_id)。
- `user_role`(user_id, role_id, is_primary)。 `user_permission_override`(user_id, permission_id, effect grant/revoke, reason, granted_by)。 `user_scope_override`(user_id, scope, reason, confirmed_by)。
- `org_unit`：type(team/group)、name、parent_id、leader_user_id。 `kpi_role`：code、floor/cap(A,B,C,D 各两列)、redeemable_total、band_json、is_active。

**审计（0003）**：`audit_log`(actor_id, action, target_type, target_id, before jsonb, after jsonb, reason, result, request_id, created_at；**触发器禁止 UPDATE/DELETE**)。

**配置（0004）**：`work_type`(code, category, name, fixed_points, default_days, accept_mode full/sample/…, is_system, is_active)；`dod_template`(work_type_code, name, deliverables, criteria, evidence_req, is_default)；`rule_version`(version_no, effective_month, status, created_by, approved_by, snapshot jsonb)；`rule_param`(key, value jsonb, effective_month, rule_version_id；unique(key,effective_month))；`calendar_day`(day date PK, kind work/rest/adjust_work, note)；`notification_template`(event, title_tpl, body_tpl, channel, enabled)；`suggestion_rule`(code, name, priority, scope, condition jsonb, prompt, output_constraint jsonb, enabled, is_preset)；`system_setting`(key, value jsonb)；`init_baseline`(kind, payload jsonb, version)。

**计划、任务、验收（0005）**：`period`(month 'YYYY-MM' unique, status, timeline jsonb)；`monthly_plan`(user_id, period_id, status draft/confirmed/locked, confirmed_at, locked_at, locked_by, auto_locked)；`plan_objection`(plan_id, scope, reason, resolution, resolved_by)；`task`(task_no unique, title, owner_id, project_id null, category A/B/C/D/W4, work_type_code, work_type_snapshot jsonb, fixed_points, priority P0–P3, status, start_date, due_date, plan_days, progress, dod_snapshot jsonb, is_cross_month, is_sampled, source_type/source_id, created_by, period_id)；`task_month_alloc`(task_id, month, plan_days D_m, prepaid_points, settled bool)；`task_change_log`；`task_evidence`(task_id, version, text, links jsonb, submitted_at, is_late)；`attachment`(owner_type, owner_id, stored_name uuid, original_name, mime, size, sha256, uploaded_by)；`acceptance`(task_id, reviewer_id, result pass/fail/auto_pass, reason, mode full/sample, decided_at, is_self_review_exception)；`cycle_change_request`(task_id, applicant_id, approver_id, before jsonb, after jsonb, reason, status, count_no, decided_at)；`notification`(user_id, event, title, body, link, read_at)。

**结算（0006）**：`settlement_batch`(period_id, status draft/published, version, published_by, published_at)；`settlement_row`(batch_id, user_id, a/b/c/d points, total, a_rate, a_share, feedback, kpi_raw/capped/score, rule_version_no, detail jsonb；已发布行不可更新)；`appeal`(type 结算/验收/调分/计算/程序, applicant_id, target jsonb, status, handler_id, result, escalated)。

**销售侧（0007）**：`support_ticket`(ticket_no, customer, model, fw_version, issue, repro, expected_at, contact, submitter_id, priority, tier S1/S2/S2L/project, status, assignee_id, root_cause, action, verification, confirmed_at, task_id)；`support_ticket_event`；`content_demand`(demand_no, title, audience, expected_at, kind, refs, format, submitter_id, status, reviewer_id, claimer_id, task_id)；`content_demand_event`；`content_topic`(团队池选题，P1 页面)。

**AI（0008，P0b）**：`ai_provider`(name, protocol, base_url, api_key_ciphertext, key_last4, timeout_ms, retries, enabled)；`ai_model`(provider_id, model_id, capability, context_window, is_default)；`ai_route`(feature, primary_model_id, fallback_model_id, enabled default false)；`suggestion_run`(user_id, rule_ids, source rule/ai, prompt_version, input_hash, output jsonb, fallback_reason)。

**P1 预留（不在本轮迁移）**：project、project_member、milestone、project_risk、community_log、exception_record。pg-boss 自建 `pgboss` schema。

---

## 7. 权限模型实现

1. **目录**：`permission` 表存全部权限（原型 key 体系：菜单 key + 动作 key + 9 个字段权限，每条带手册权限码别名 `manual_code`，Q19）。
2. **有效权限** = 主角色 ∪ 附加角色权限 + 个人授予 − 个人移除（**个人移除优先**）；硬规则：`role.manage`/`config.admin`/`score.view.*` 不可个人授予；`score.adjust` 个人授予仅限组长/经理/BOSS；BOSS 不可变（`is_immutable`）。解析是 `packages/shared/permissions` 的**纯函数**（TK-13 先测后码，T-19）。
3. **数据范围**：`self/group/team/related/all`，取各角色最大值，可被用户覆盖（覆盖到 team/all 要二次确认+原因+审计）。`buildScopeClause(ctx, cols)` 返回 `{sql, params}`，所有列表/详情 repository 方法必须调用它。`related`（销售）= 自己提交的支持单/内容需求。
4. **守卫**：Nest 全局守卫**默认拒绝**；`@Public()` 仅登录/健康检查；`@RequirePerm('perm.code')` 声明所需权限；测试遍历所有路由断言「要么 @RequirePerm 要么 @Public」。
5. **自审禁止**：`assertNotSelfReview(actor, task)`；批量操作自动排除自己的任务并返回排除数；BOSS 例外自审必须带标记并写审计。验收人映射在引擎里（组长→经理、经理→BOSS…）。
6. **会话**：JWT（HS256）放 httpOnly Cookie `rdw_session`，载荷含 `sub`、`tv`（token_version）；每请求校验用户状态与 `tv`，改密/停用/重置即失效；非 GET 请求需带 `X-Requested-With: rdw` 且 SameSite=Lax（轻量 CSRF 防护）；登录 5 次错锁 15 分钟；有效期 8 小时，「保持登录」7 天。
7. **前端**：`/api/auth/me` 返回 `{user, roles, permissions[], scopes}`；菜单和按钮据此显示；无权限路由进 P-45；**后端独立鉴权，不信任前端**。
8. **测试**：权限解析纯函数表驱动；`authz-matrix`（TK-97）遍历 OpenAPI 全路由 × 五角色，断言 200/403。

---
