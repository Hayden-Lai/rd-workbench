-- 附件落盘名实际是「年/月/uuid.ext」相对路径，0005 建表时把 stored_name 定义成了 uuid。
-- 改为 text 保存相对路径，下载时再拼 UPLOAD_DIR，避免路径与列类型冲突。
alter table attachment
  alter column stored_name type text using stored_name::text;
