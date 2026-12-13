-- task_change_log 增加 type，用于区分状态流转、取消预分冲销等变更类型。
alter table task_change_log
  add column type text not null default 'status_change';
