-- Khôi phục đúng policy sau khi debug: lúc điều tra bug "RETURNING sau INSERT" (xem
-- comment trong src/lib/data/projects.ts), tôi đã tạm thời đổi policy insert của `projects`
-- thành `pm_id = auth.uid()` / `pm_id::text = auth.uid()::text` (KHÔNG check role) để cô lập
-- nguyên nhân — việc này vô tình để lại lỗ hổng cho phép mọi user đã đăng nhập tự tạo project.
-- Migration này áp lại đúng bản có check role (giống 0016) để chắc chắn production đang chạy
-- đúng, không phụ thuộc vào việc migration 0016 có bị lệch do thao tác debug hay không.
-- Rollback thủ công: xem lại 0016 để tạo lại nếu cần revert (không nên revert — đây là bản đúng).

create or replace function public.has_role(p_role public.user_role)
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

-- Dọn các function/RPC tạo tạm thời trong lúc debug (không dùng trong app) — không được sinh
-- lệnh DROP FUNCTION cho debug_check_insert/debug_insert_project/debug_auth_role trong migration
-- này vì chúng chỉ tồn tại tạm trên production do lệnh `supabase db query` trực tiếp, không thuộc
-- migration nào — dọn tay bằng SQL Editor, xem ghi chú trong docs/FEATURES.md.
