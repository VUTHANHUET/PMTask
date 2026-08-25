-- Sửa bug thật: policy "projects: pm/admin tạo mới" (0015) dùng subquery lồng trực tiếp
-- vào bảng `profiles` (bảng có RLS riêng) ngay trong WITH CHECK của bảng `projects`.
-- Khi test bằng SQL mô phỏng đúng auth.uid()/JWT claims, is_admin()/is_pm đều đúng khi
-- tính riêng lẻ, nhưng INSERT thật vẫn bị chặn — Postgres đánh giá subquery lồng vào bảng
-- RLS khác bên trong WITH CHECK của bảng khác không giống hệt khi chạy độc lập.
-- Cách sửa: bọc kiểm tra role vào 1 hàm `security definer` (bypass RLS profiles khi đọc),
-- giống hệt cách is_admin()/is_project_pm() đã làm — tránh hẳn kiểu subquery lồng RLS này.
-- Rollback thủ công: drop policy "projects: pm/admin tạo mới" on public.projects;
--   drop function if exists public.has_role(public.user_role);

create function public.has_role(p_role public.user_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = p_role
  );
$$;

drop policy if exists "projects: pm/admin tạo mới" on public.projects;

create policy "projects: pm/admin tạo mới" on public.projects
  for insert
  with check (
    public.is_admin()
    or (pm_id = auth.uid() and public.has_role('pm'))
  );
