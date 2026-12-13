-- 支持单档位审批与转项目标记：0007 建表时未包含这些状态列。
alter table support_ticket
  add column tier_status text not null default 'none'
  check (tier_status in ('none', 'pending', 'approved', 'rejected'));
alter table support_ticket
  add column converted_to_project boolean not null default false;
