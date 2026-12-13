-- 个人中心通知偏好：免打扰时段与渠道。0002 建 app_user 时未包含该列。
alter table app_user
  add column notification_prefs jsonb not null default '{}'::jsonb;
