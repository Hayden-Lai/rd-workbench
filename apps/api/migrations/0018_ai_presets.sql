-- AI 预置服务商与模型（DeepSeek），默认关闭，未配置 Key 不可启用。
INSERT INTO ai_provider (name, protocol, base_url, api_key_ciphertext, key_last4, timeout_ms, retries, enabled)
SELECT 'DeepSeek', 'openai', 'https://api.deepseek.com', NULL, NULL, 30000, 1, false
WHERE NOT EXISTS (SELECT 1 FROM ai_provider WHERE name = 'DeepSeek');

INSERT INTO ai_model (provider_id, model_id, capability, context_window, is_default)
SELECT p.id, m.model_id, 'chat', 1000000, m.is_default
FROM ai_provider p
CROSS JOIN (VALUES ('deepseek-flash', true), ('deepseek-v4-pro', false)) AS m(model_id, is_default)
WHERE p.name = 'DeepSeek'
  AND NOT EXISTS (
    SELECT 1 FROM ai_model existing
    WHERE existing.provider_id = p.id AND existing.model_id = m.model_id
  );

INSERT INTO ai_route (feature, primary_model_id, fallback_model_id, enabled)
SELECT 'suggestions', primary_model.id, fallback_model.id, false
FROM ai_model primary_model
JOIN ai_model fallback_model ON fallback_model.model_id = 'deepseek-v4-pro'
JOIN ai_provider p ON p.id = primary_model.provider_id AND p.name = 'DeepSeek'
WHERE primary_model.model_id = 'deepseek-flash'
  AND NOT EXISTS (SELECT 1 FROM ai_route WHERE feature = 'suggestions');

INSERT INTO system_setting (key, value)
VALUES ('ai.enabled', '{"enabled": false}'::jsonb)
ON CONFLICT (key) DO NOTHING;
