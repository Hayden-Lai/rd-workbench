-- 迁移 0002：身份与权限表。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。
-- 循环引用处理：先建 role、permission、kpi_role、org_unit（leader_user_id 暂不加外键），
-- 再建 app_user，最后 ALTER TABLE org_unit 补 leader_user_id 外键。

create table role (
  id bigint generated always as identity primary key,
  code text not null unique,
  name text not null,
  description text,
  data_scope text not null check (data_scope in ('self', 'group', 'team', 'related', 'all')),
  is_default boolean not null default false,
  is_immutable boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table permission (
  id bigint generated always as identity primary key,
  code text not null unique,
  menu_key text,
  action_key text,
  manual_code text,
  group_name text,
  sensitive boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table kpi_role (
  id bigint generated always as identity primary key,
  code text not null unique,
  floor_a numeric(8,2) not null,
  cap_a numeric(8,2) not null,
  floor_b numeric(8,2) not null,
  cap_b numeric(8,2) not null,
  floor_c numeric(8,2) not null,
  cap_c numeric(8,2) not null,
  floor_d numeric(8,2) not null,
  cap_d numeric(8,2) not null,
  redeemable_total numeric(8,2) not null,
  band_json jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table org_unit (
  id bigint generated always as identity primary key,
  type text not null check (type in ('team', 'group')),
  name text not null,
  parent_id bigint references org_unit(id) on delete restrict,
  leader_user_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app_user (
  id bigint generated always as identity primary key,
  username text not null unique,
  display_name text not null,
  email text,
  phone text,
  password_hash text not null,
  status text not null default 'active' check (status in ('active', 'disabled')),
  primary_role_id bigint references role(id) on delete restrict,
  kpi_role_id bigint references kpi_role(id) on delete restrict,
  org_unit_id bigint references org_unit(id) on delete restrict,
  wecom_userid text,
  token_version integer not null default 0,
  failed_login_count integer not null default 0,
  locked_until timestamptz,
  must_change_password boolean not null default false,
  assess_adjust jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table org_unit
  add constraint fk_org_unit_leader
  foreign key (leader_user_id) references app_user(id) on delete restrict;

create table role_permission (
  id bigint generated always as identity primary key,
  role_id bigint not null references role(id) on delete restrict,
  permission_id bigint not null references permission(id) on delete restrict,
  unique (role_id, permission_id),
  created_at timestamptz not null default now()
);

create table user_role (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  role_id bigint not null references role(id) on delete restrict,
  is_primary boolean not null default false,
  unique (user_id, role_id),
  created_at timestamptz not null default now()
);

create table user_permission_override (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  permission_id bigint not null references permission(id) on delete restrict,
  effect text not null check (effect in ('grant', 'revoke')),
  reason text,
  granted_by bigint references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table user_scope_override (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  scope text not null check (scope in ('self', 'group', 'team', 'related', 'all')),
  reason text,
  confirmed_by bigint references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);
