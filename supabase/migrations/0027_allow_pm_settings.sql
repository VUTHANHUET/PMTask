-- Cho phép cả PM và Admin xem và cập nhật cấu hình app_settings
DROP POLICY IF EXISTS "app_settings_admin_select" ON public.app_settings;
DROP POLICY IF EXISTS "app_settings_admin_manage" ON public.app_settings;

CREATE POLICY "app_settings_select"
  ON public.app_settings FOR SELECT
  USING (public.is_admin() OR public.has_role('pm'));

CREATE POLICY "app_settings_manage"
  ON public.app_settings FOR ALL
  USING (public.is_admin() OR public.has_role('pm'))
  WITH CHECK (public.is_admin() OR public.has_role('pm'));
