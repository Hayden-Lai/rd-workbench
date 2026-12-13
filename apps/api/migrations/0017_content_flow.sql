-- 内容需求执行/发布/确认状态与协作分成字段（0007 建表时未包含）。
alter table content_demand
  drop constraint content_demand_status_check;
alter table content_demand
  add constraint content_demand_status_check
  check (status in (
    'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'POOLED',
    'ASSIGNED', 'CLAIMED', 'IN_PROGRESS', 'EXECUTING', 'PENDING_REVIEW', 'DONE',
    'PUBLISHED', 'CONFIRMED', 'WITHDRAWN', 'REJECTED'
  ));

alter table content_demand
  add column collaborator_id bigint references app_user(id) on delete restrict;
alter table content_demand
  add column collaborator_share integer
  check (collaborator_share is null or collaborator_share in (0, 40, 100));
