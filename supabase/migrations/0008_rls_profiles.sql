-- RLS cho profiles + các hàm helper dùng chung cho MỌI policy phân quyền trong dự án.
-- Rollback thủ công:
--   drop policy trên public.profiles; alter table public.profiles disable row level security;
--   drop function if exists public.list_project_teammates;
--   drop function if exists public.is_project_member;
--   drop function if exists public.is_project_pm;
--   drop function if exists public.is_admin;

create function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create function public.is_project_pm(p_project_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.projects where id = p_project_id and pm_id = auth.uid()
  );
$$;

create function public.is_project_member(p_project_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_project_id and user_id = auth.uid()
  ) or public.is_project_pm(p_project_id) or public.is_admin();
$$;

alter table public.profiles enable row level security;

create policy "profiles: xem chính mình" on public.profiles
  for select using (id = auth.uid());

create policy "profiles: admin xem tất cả" on public.profiles
  for select using (public.is_admin());

create policy "profiles: tự sửa hồ sơ của mình" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "profiles: admin sửa tất cả" on public.profiles
  for update using (public.is_admin());

-- Không mở rộng RLS trực tiếp trên `profiles` để member xem tên đồng đội (dễ lộ email/thông tin
-- nhạy cảm qua policy phức tạp). Thay vào đó, dùng function trả về view rút gọn.
create function public.list_project_teammates(p_project_id uuid)
returns table (id uuid, full_name text, department text)
language sql stable security definer set search_path = public
as $$
  select p.id, p.full_name, p.department
  from public.profiles p
  where public.is_project_member(p_project_id)
    and (
      p.id in (select user_id from public.project_members where project_id = p_project_id)
      or p.id = (select pm_id from public.projects where id = p_project_id)
    );
$$;
