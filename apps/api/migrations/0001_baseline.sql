-- 基线迁移 0001：初始化基础设施。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。
create extension if not exists pgcrypto;
