-- Bảng lưu cấu hình hệ thống (API key AI, v.v.)
-- Chỉ admin đọc/ghi. Key ví dụ: 'gemini_api_key', 'openai_api_key'
-- Rollback: DROP TABLE IF EXISTS public.app_settings;

CREATE TABLE public.app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION extensions.moddatetime (updated_at);

-- RLS: chỉ admin
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app_settings_admin_select"
  ON public.app_settings FOR SELECT
  USING (public.is_admin());

CREATE POLICY "app_settings_admin_manage"
  ON public.app_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
