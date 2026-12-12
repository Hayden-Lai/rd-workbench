-- 迁移 0007：用户免打扰时段
-- 为 app_user 增加 notify_quiet_hours jsonb 字段，格式示例：{"start":"22:00","end":"08:00"}。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。

alter table app_user
  add column if not exists notify_quiet_hours jsonb;
