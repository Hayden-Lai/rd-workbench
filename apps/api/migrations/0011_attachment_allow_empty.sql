-- text/plain 允许空文件（规格：空内容不做魔数校验），附件大小下限放宽到 0。
alter table attachment
  drop constraint attachment_size_check;
alter table attachment
  add constraint attachment_size_check check (size >= 0);
