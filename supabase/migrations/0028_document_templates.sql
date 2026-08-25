-- Bảng lưu trữ mẫu biểu và phụ lục chuẩn của tổ chức
-- Member có thể xem/tải về; Admin và PM có thể upload, cập nhật và xoá

CREATE TABLE public.document_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  file_type TEXT NOT NULL,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_document_templates_updated_at
  BEFORE UPDATE ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION extensions.moddatetime (updated_at);

-- RLS: Mọi user đã đăng nhập được xem/tải; chỉ PM và Admin được thêm/sửa/xoá
ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "document_templates_select"
  ON public.document_templates FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "document_templates_manage"
  ON public.document_templates FOR ALL
  USING (public.is_admin() OR public.has_role('pm'))
  WITH CHECK (public.is_admin() OR public.has_role('pm'));

-- Storage bucket cho mẫu biểu
INSERT INTO storage.buckets (id, name, public)
VALUES ('document_templates', 'document_templates', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "document_templates storage: authenticated xem và tải"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'document_templates'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "document_templates storage: admin và pm upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'document_templates'
    AND (public.is_admin() OR public.has_role('pm'))
  );

CREATE POLICY "document_templates storage: admin và pm xoá"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'document_templates'
    AND (public.is_admin() OR public.has_role('pm'))
  );
