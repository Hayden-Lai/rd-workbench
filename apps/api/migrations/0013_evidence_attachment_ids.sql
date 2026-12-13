-- 证据表补齐附件、创建/更新时间与查询索引；0005 只建了 text/links/is_late。
alter table task_evidence
  add column attachment_ids jsonb not null default '[]'::jsonb;
alter table task_evidence
  add column created_at timestamptz not null default now();
alter table task_evidence
  add column updated_at timestamptz not null default now();

create index task_evidence_task_submitted_idx
  on task_evidence (task_id, submitted_at desc);
