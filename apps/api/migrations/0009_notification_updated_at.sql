-- 通知表补齐 updated_at：迁移 0005 建表时漏了该列，
-- 而 notification.repository 的 INSERT 会写 created_at/updated_at（按项目约定所有表都有两列）。
alter table notification
  add column updated_at timestamptz not null default now();
