-- 审计日志表与防篡改触发器。
-- 审计日志只允许追加，禁止修改或删除。
BEGIN;

CREATE TABLE audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id bigint,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  before jsonb,
  after jsonb,
  reason text,
  result text,
  request_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_log_actor_created
  ON audit_log (actor_id, created_at DESC);

CREATE INDEX idx_audit_log_target
  ON audit_log (target_type, target_id);

CREATE INDEX idx_audit_log_action_created
  ON audit_log (action, created_at DESC);

CREATE FUNCTION audit_log_append_only()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION '审计日志只允许追加，禁止修改或删除';
END;
$$;

CREATE TRIGGER audit_log_append_only_trigger
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW
  EXECUTE FUNCTION audit_log_append_only();

COMMIT;
