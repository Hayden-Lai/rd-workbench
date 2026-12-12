-- 迁移 0006：结算批次、结算行与申诉表。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table settlement_batch (
  id bigint generated always as identity primary key,
  period_id bigint not null references period(id) on delete restrict,
  status text not null check (status in ('draft', 'published')),
  version int not null default 1,
  published_by bigint references app_user(id) on delete restrict,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (period_id, version)
);

create table settlement_row (
  id bigint generated always as identity primary key,
  batch_id bigint not null references settlement_batch(id) on delete restrict,
  user_id bigint not null references app_user(id) on delete restrict,
  a_points numeric(8,2) not null default 0,
  b_points numeric(8,2) not null default 0,
  c_points numeric(8,2) not null default 0,
  d_points numeric(8,2) not null default 0,
  total_points numeric(8,2) not null default 0,
  a_rate numeric(5,2) not null default 0,
  a_share numeric(5,2) not null default 0,
  feedback text not null default '',
  kpi_raw numeric(8,2) not null default 0,
  kpi_capped numeric(8,2) not null default 0,
  kpi_score numeric(8,2) not null default 0,
  rule_version_no text not null,
  detail jsonb not null default '{}'::jsonb,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (batch_id, user_id)
);

create table appeal (
  id bigint generated always as identity primary key,
  type text not null check (type in ('settlement', 'acceptance', 'score_adjust', 'calculation', 'procedure')),
  applicant_id bigint not null references app_user(id) on delete restrict,
  target jsonb not null,
  status text not null check (status in ('open', 'processing', 'resolved', 'escalated', 'closed')),
  handler_id bigint references app_user(id) on delete restrict,
  result text,
  escalated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index settlement_row_user_batch_idx on settlement_row (user_id, batch_id);
create index appeal_applicant_idx on appeal (applicant_id);
create index appeal_status_idx on appeal (status);

create function settlement_row_guard()
returns trigger
language plpgsql
as $$
declare
  batch_status text;
begin
  if TG_OP = 'UPDATE' or TG_OP = 'DELETE' then
    select status into batch_status
    from settlement_batch
    where id = OLD.batch_id;

    if batch_status is not null and batch_status = 'published' then
      raise exception 'settlement_row_immutable';
    end if;
  end if;

  if TG_OP = 'DELETE' then
    return OLD;
  end if;

  return NEW;
end;
$$;

create trigger settlement_row_immutable_trigger
  before update or delete on settlement_row
  for each row
  execute function settlement_row_guard();
