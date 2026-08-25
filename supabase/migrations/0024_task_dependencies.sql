-- Liên kết phụ thuộc giữa các task — cho phép gộp/nhóm task liên quan.
-- Rollback thủ công:
--   drop policy "..." on public.task_dependencies;
--   alter table public.task_dependencies disable row level security;
--   drop table if exists public.task_dependencies;

create table public.task_dependencies (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  depends_on_task_id uuid not null references public.tasks (id) on delete cascade,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (task_id, depends_on_task_id),
  check (task_id <> depends_on_task_id)
);

create index task_dependencies_task_id_idx on public.task_dependencies (task_id);
create index task_dependencies_depends_on_idx on public.task_dependencies (depends_on_task_id);

alter table public.task_dependencies enable row level security;

-- Xem nếu user là thành viên project chứa task_id.
create policy "task_dependencies: xem nếu thuộc project" on public.task_dependencies
  for select using (
    exists (
      select 1 from public.tasks t
      where t.id = task_id and public.is_project_member(t.project_id)
    )
  );

-- PM/Admin tạo liên kết.
create policy "task_dependencies: pm/admin tạo" on public.task_dependencies
  for insert with check (
    exists (
      select 1 from public.tasks t
      where t.id = task_id
        and (public.is_admin() or public.is_project_pm(t.project_id))
    )
  );

-- PM/Admin xoá liên kết.
create policy "task_dependencies: pm/admin xoá" on public.task_dependencies
  for delete using (
    exists (
      select 1 from public.tasks t
      where t.id = task_id
        and (public.is_admin() or public.is_project_pm(t.project_id))
    )
  );
