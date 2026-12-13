-- 建议处理状态：稍后提醒 / 本周不再提示 / 忽略。
CREATE TABLE suggestion_dismissal (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete cascade,
  suggestion_id text not null,
  action text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_suggestion_dismissal_action check (action in ('later', 'week', 'ignore')),
  constraint uq_suggestion_dismissal_user_suggestion unique (user_id, suggestion_id)
);

CREATE INDEX idx_suggestion_dismissal_user ON suggestion_dismissal(user_id);
