-- 迁移 0020：申诉理由改为正式列。
-- 只新增列与回填数据，不修改旧字段；不删除 target 中的旧 reason 键，
-- 不加 NOT NULL，保持旧数据兼容。新建申诉在应用层必须写入 reason 列。

alter table appeal add column reason text;
alter table appeal add column decided_at timestamptz;

update appeal
   set reason = target->>'reason'
 where reason is null
   and target ? 'reason';

update appeal
   set decided_at = updated_at
 where status in ('resolved', 'closed')
   and decided_at is null;
