-- Vá lỗ hổng RLS: policy "projects: pm/admin tạo mới" (0009) chỉ check pm_id = auth.uid(),
-- KHÔNG check role — cho phép một user role 'member' tự tạo project bằng cách tự gán
-- mình làm pm_id. Thêm migration mới thay vì sửa 0009 (có thể đã chạy trên production).
-- Rollback thủ công: xem lại bản policy cũ trong 0009_rls_projects_phases.sql để tạo lại nếu cần revert.

drop policy if exists "projects: pm/admin tạo mới" on public.projects;

create policy "projects: pm/admin tạo mới" on public.projects
  for insert
  with check (
    public.is_admin()
    or (
      pm_id = auth.uid()
      and exists (select 1 from public.profiles where id = auth.uid() and role = 'pm')
    )
  );
