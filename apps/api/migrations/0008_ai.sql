-- 迁移 0008：AI 服务商、模型、路由与建议运行记录。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table ai_provider (
  id bigint generated always as identity primary key,
  name text not null,
  protocol text not null,
  base_url text not null,
  api_key_ciphertext text,
  key_last4 text,
  timeout_ms integer not null default 30000,
  retries integer not null default 1,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_ai_provider_timeout check (timeout_ms > 0),
  constraint chk_ai_provider_retries check (retries >= 0),
  constraint chk_ai_provider_enabled_key check (enabled = false or api_key_ciphertext is not null)
);

create table ai_model (
  id bigint generated always as identity primary key,
  provider_id bigint not null references ai_provider(id) on delete restrict,
  model_id text not null,
  capability text not null,
  context_window integer not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_ai_model_context_window check (context_window > 0),
  constraint uq_ai_model_provider_model unique (provider_id, model_id)
);

create index idx_ai_model_provider_id on ai_model(provider_id);

create table ai_route (
  id bigint generated always as identity primary key,
  feature text not null,
  primary_model_id bigint not null references ai_model(id) on delete restrict,
  fallback_model_id bigint references ai_model(id) on delete restrict,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_ai_route_feature unique (feature),
  constraint chk_ai_route_models check (primary_model_id <> fallback_model_id)
);

create table suggestion_run (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  rule_ids jsonb not null,
  source text not null,
  prompt_version text,
  input_hash text,
  output jsonb,
  fallback_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_suggestion_run_source check (source in ('rule', 'ai'))
);

create index idx_suggestion_run_user_created on suggestion_run(user_id, created_at desc);
