-- 迁移 0005：期间、计划、任务、证据、验收、周期变更、通知。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table period (
  id bigint generated always as identity primary key,
  month varchar(7) not null unique,
  status text not null check (status in ('draft', 'active', 'locked', 'closed')),
  timeline jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table monthly_plan (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  status text not null check (status in ('draft', 'confirmed', 'locked')),
  confirmed_at timestamptz,
  locked_at timestamptz,
  locked_by bigint references app_user(id) on delete restrict,
  auto_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period_id)
);

create table plan_objection (
  id bigint generated always as identity primary key,
  plan_id bigint not null references monthly_plan(id) on delete restrict,
  scope text not null,
  reason text not null,
  resolution text,
  resolved_by bigint references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table task (
  id bigint generated always as identity primary key,
  task_no varchar(32) not null unique,
  title text not null,
  owner_id bigint not null references app_user(id) on delete restrict,
  project_id bigint,
  category text not null check (category in ('A', 'B', 'C', 'D', 'W4')),
  work_type_code text not null,
  work_type_snapshot jsonb not null,
  fixed_points numeric(8,2) not null check (fixed_points >= 0),
  priority text not null check (priority in ('P0', 'P1', 'P2', 'P3')),
  status text not null check (status in ('draft', 'todo', 'active', 'blocked', 'pending', 'accepted', 'rejected', 'cancelled', 'closed')),
  start_date date not null,
  due_date date not null,
  plan_days numeric(8,2) not null check (plan_days >= 0 and plan_days = round(plan_days * 2) / 2),
  progress integer not null default 0 check (progress between 0 and 100),
  dod_snapshot jsonb not null,
  is_cross_month boolean not null default false,
  is_sampled boolean not null default false,
  source_type text,
  source_id bigint,
  created_by bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table task_month_alloc (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  month varchar(7) not null,
  plan_days numeric(8,2) not null check (plan_days >= 0),
  prepaid_points numeric(8,2) not null default 0 check (prepaid_points >= 0),
  settled boolean not null default false,
  unique (task_id, month)
);

create table task_change_log (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  changed_by bigint not null references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text,
  created_at timestamptz not null default now()
);

create table task_evidence (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  version integer not null default 1,
  text text not null,
  links jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now(),
  is_late boolean not null default false,
  unique (task_id, version)
);

create table attachment (
  id bigint generated always as identity primary key,
  owner_type text not null,
  owner_id bigint not null,
  stored_name uuid not null,
  original_name text not null,
  mime text not null,
  size bigint not null check (size > 0),
  sha256 text not null,
  uploaded_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table acceptance (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  reviewer_id bigint not null references app_user(id) on delete restrict,
  result text not null check (result in ('pass', 'fail', 'auto_pass')),
  reason text,
  mode text not null check (mode in ('full', 'sample')),
  is_self_review_exception boolean not null default false,
  decided_at timestamptz not null default now(),
  unique (task_id)
);

create table cycle_change_request (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  applicant_id bigint not null references app_user(id) on delete restrict,
  approver_id bigint references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  count_no integer not null default 1,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notification (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  event text not null,
  title text not null,
  body text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index task_owner_period_idx on task (owner_id, period_id);
create index task_status_due_idx on task (status, due_date);
create index task_period_idx on task (period_id);
create index task_owner_idx on task (owner_id);
create index monthly_plan_period_idx on monthly_plan (period_id);
create index monthly_plan_user_idx on monthly_plan (user_id);
create index task_month_alloc_task_idx on task_month_alloc (task_id);
create index task_evidence_task_idx on task_evidence (task_id);
create index acceptance_task_idx on acceptance (task_id);
create index cycle_change_request_task_idx on cycle_change_request (task_id);
create index notification_user_read_idx on notification (user_id, read_at);
