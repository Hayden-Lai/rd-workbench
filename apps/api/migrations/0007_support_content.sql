-- 迁移 0007：支持单与内容需求表。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table support_ticket (
  id bigint generated always as identity primary key,
  ticket_no text not null unique,
  customer text not null,
  model text,
  fw_version text,
  issue text not null,
  repro text,
  expected_at date,
  contact text,
  submitter_id bigint not null references app_user(id) on delete restrict,
  priority text not null check (priority in ('P0', 'P1', 'P2', 'P3')),
  tier text not null check (tier in ('S1', 'S2', 'S2L', 'PROJECT')),
  status text not null check (status in ('PENDING_EVAL', 'CLAIMED', 'IN_PROGRESS', 'PENDING_DEV_ACCEPT', 'PENDING_REVIEW', 'CLOSED', 'VOID')),
  assignee_id bigint references app_user(id) on delete restrict,
  root_cause text,
  action text,
  verification text,
  confirmed_at timestamptz,
  task_id bigint references task(id) on delete restrict,
  is_internal boolean not null default false,
  is_duplicate boolean not null default false,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table support_ticket_event (
  id bigint generated always as identity primary key,
  ticket_id bigint not null references support_ticket(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  comment text,
  created_at timestamptz not null default now()
);

create table content_demand (
  id bigint generated always as identity primary key,
  demand_no text not null unique,
  title text not null,
  audience text,
  expected_at date,
  kind text not null check (kind in ('ARTICLE', 'VIDEO', 'TUTORIAL', 'CASE_STUDY', 'WHITEPAPER', 'OTHER')),
  refs text,
  format text,
  submitter_id bigint not null references app_user(id) on delete restrict,
  status text not null check (status in ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'POOLED', 'ASSIGNED', 'CLAIMED', 'IN_PROGRESS', 'PUBLISHED', 'WITHDRAWN', 'REJECTED')),
  reviewer_id bigint references app_user(id) on delete restrict,
  claimer_id bigint references app_user(id) on delete restrict,
  task_id bigint references task(id) on delete restrict,
  review_result text,
  review_reason text,
  published_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table content_demand_event (
  id bigint generated always as identity primary key,
  demand_id bigint not null references content_demand(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  comment text,
  created_at timestamptz not null default now()
);

create table content_topic (
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  kind text not null check (kind in ('ARTICLE', 'VIDEO', 'TUTORIAL', 'CASE_STUDY', 'WHITEPAPER', 'OTHER')),
  status text not null default 'OPEN' check (status in ('OPEN', 'ASSIGNED', 'DONE', 'ARCHIVED')),
  created_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index support_ticket_submitter_created_idx on support_ticket (submitter_id, created_at desc);
create index support_ticket_assignee_status_idx on support_ticket (assignee_id, status);
create index support_ticket_status_expected_idx on support_ticket (status, expected_at);
create index support_ticket_event_ticket_created_idx on support_ticket_event (ticket_id, created_at);
create index content_demand_submitter_created_idx on content_demand (submitter_id, created_at desc);
create index content_demand_status_expected_idx on content_demand (status, expected_at);
create index content_demand_claimer_status_idx on content_demand (claimer_id, status);
create index content_demand_event_demand_created_idx on content_demand_event (demand_id, created_at);
