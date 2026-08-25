-- 0030: Bảng project_templates cho phép tạo và quản lý nhiều mẫu quy trình dự án khác nhau

-- 1. Tạo bảng project_templates
create table if not exists public.project_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  is_default boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Thêm cột project_template_id vào phase_templates
alter table public.phase_templates
  add column if not exists project_template_id uuid references public.project_templates(id) on delete cascade;

-- 3. Tạo template mặc định ban đầu và gán các phase_templates hiện tại vào template này
do $$
declare
  v_default_tmpl_id uuid;
begin
  -- Tìm hoặc tạo template mặc định
  select id into v_default_tmpl_id from public.project_templates where is_default = true limit 1;

  if v_default_tmpl_id is null then
    insert into public.project_templates (name, description, is_default)
    values (
      'Quy trình Triển khai Chuẩn (6 giai đoạn)',
      'Quy trình triển khai tích hợp dự án chuẩn Viettel Networks gồm 6 giai đoạn từ Chuẩn bị ĐKĐB đến Đóng dự án',
      true
    )
    returning id into v_default_tmpl_id;
  end if;

  -- Gán toàn bộ phase_templates hiện có chưa có project_template_id vào template mặc định này
  update public.phase_templates
  set project_template_id = v_default_tmpl_id
  where project_template_id is null;
end $$;

-- 4. RLS policies cho project_templates
alter table public.project_templates enable row level security;

drop policy if exists "Tất cả user đăng nhập được xem project_templates" on public.project_templates;
create policy "Tất cả user đăng nhập được xem project_templates"
  on public.project_templates for select
  to authenticated
  using (true);

drop policy if exists "Admin và PM được tạo project_templates" on public.project_templates;
create policy "Admin và PM được tạo project_templates"
  on public.project_templates for insert
  to authenticated
  with check (public.is_admin() or public.has_role('pm'));

drop policy if exists "Admin và PM được sửa project_templates" on public.project_templates;
create policy "Admin và PM được sửa project_templates"
  on public.project_templates for update
  to authenticated
  using (public.is_admin() or public.has_role('pm'))
  with check (public.is_admin() or public.has_role('pm'));

drop policy if exists "Admin và PM được xoá project_templates" on public.project_templates;
create policy "Admin và PM được xoá project_templates"
  on public.project_templates for delete
  to authenticated
  using (public.is_admin() or public.has_role('pm'));

-- RLS policies cho phase_templates & task_templates
alter table public.phase_templates enable row level security;
alter table public.task_templates enable row level security;

drop policy if exists "Tất cả user đăng nhập được xem phase_templates" on public.phase_templates;
create policy "Tất cả user đăng nhập được xem phase_templates"
  on public.phase_templates for select
  to authenticated
  using (true);

drop policy if exists "Admin và PM được quản lý phase_templates" on public.phase_templates;
create policy "Admin và PM được quản lý phase_templates"
  on public.phase_templates for all
  to authenticated
  using (public.is_admin() or public.has_role('pm'))
  with check (public.is_admin() or public.has_role('pm'));

drop policy if exists "Tất cả user đăng nhập được xem task_templates" on public.task_templates;
create policy "Tất cả user đăng nhập được xem task_templates"
  on public.task_templates for select
  to authenticated
  using (true);

drop policy if exists "Admin và PM được quản lý task_templates" on public.task_templates;
create policy "Admin và PM được quản lý task_templates"
  on public.task_templates for all
  to authenticated
  using (public.is_admin() or public.has_role('pm'))
  with check (public.is_admin() or public.has_role('pm'));
