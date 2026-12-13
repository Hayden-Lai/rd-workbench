-- 自动通过没有人工审核人：允许 reviewer_id 为空，但仅限 result='auto_pass'。
alter table acceptance
  alter column reviewer_id drop not null;
alter table acceptance
  add constraint acceptance_reviewer_required
  check (result = 'auto_pass' or reviewer_id is not null);
