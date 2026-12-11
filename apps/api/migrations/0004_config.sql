-- 迁移 0004：配置表（工作类型、DoD 模板、规则版本、规则参数、日历、通知模板、建议规则、系统设置、初始化基线）。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。

create table work_type (
  id bigint generated always as identity primary key,
  code text not null unique,
  category text not null,
  name text not null,
  fixed_points numeric(8,2) not null,
  default_days numeric(8,2) not null check (default_days >= 0.5 and default_days = round(default_days * 2) / 2),
  accept_mode text not null check (accept_mode in ('full','sample')),
  is_system boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table dod_template (
  id bigint generated always as identity primary key,
  work_type_code text not null references work_type(code) on delete restrict,
  name text not null,
  deliverables jsonb not null default '[]'::jsonb,
  criteria jsonb not null default '[]'::jsonb,
  evidence_req jsonb not null default '[]'::jsonb,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(work_type_code, name)
);

create table rule_version (
  id bigint generated always as identity primary key,
  version_no integer not null,
  effective_month text not null check (effective_month ~ '^\d{4}-\d{2}$'),
  status text not null check (status in ('draft','active','archived')),
  created_by bigint,
  approved_by bigint,
  snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(version_no, effective_month)
);

create table rule_param (
  id bigint generated always as identity primary key,
  key text not null,
  value jsonb not null,
  effective_month text not null check (effective_month ~ '^\d{4}-\d{2}$'),
  rule_version_id bigint references rule_version(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(key, effective_month)
);

create table calendar_day (
  day date primary key,
  kind text not null check (kind in ('work','rest','adjust_work')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notification_template (
  id bigint generated always as identity primary key,
  event text not null unique,
  title_tpl text not null,
  body_tpl text not null,
  channel text not null check (channel in ('in_app','wecom')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table suggestion_rule (
  id bigint generated always as identity primary key,
  code text not null unique,
  name text not null,
  priority integer not null check (priority between 1 and 100),
  scope text not null,
  condition jsonb not null default '{}'::jsonb,
  prompt text not null default '',
  output_constraint jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  is_preset boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table system_setting (
  key text primary key,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table init_baseline (
  id bigint generated always as identity primary key,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  unique(kind, version)
);
