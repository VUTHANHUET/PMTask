-- RLS cho tasks — điểm rủi ro bảo mật cao nhất trong toàn bộ hệ thống.
-- Member CHỈ được đổi status/note trên task được giao cho chính mình; mọi field khác
-- chỉ pm sở hữu project hoặc admin được sửa. RLS `USING`/`WITH CHECK` không so sánh được
-- "field nào thực sự thay đổi" nên phải enforce thêm bằng trigger.
-- Rollback thủ công:
--   drop trigger if exists enforce_member_task_update on public.tasks;
--   drop function if exists public.enforce_member_task_update;
--   drop policy "..." on public.tasks; alter table public.tasks disable row level security;

alter table public.tasks enable row level security;

create policy "tasks: xem nếu thuộc project" on public.tasks
  for select using (public.is_project_member(project_id));

create policy "tasks: pm/admin tạo" on public.tasks
  for insert with check (public.is_admin() or public.is_project_pm(project_id));

create policy "tasks: pm/admin sửa toàn bộ" on public.tasks
  for update using (public.is_admin() or public.is_project_pm(project_id));

create policy "tasks: pm/admin xoá" on public.tasks
  for delete using (public.is_admin() or public.is_project_pm(project_id));

create policy "tasks: member cập nhật task được giao" on public.tasks
  for update
  using (assignee_id = auth.uid())
  with check (assignee_id = auth.uid());

create function public.enforce_member_task_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- pm sở hữu project hoặc admin thì không bị giới hạn field.
  if public.is_admin() or public.is_project_pm(new.project_id) then
    return new;
  end if;

  -- member chỉ được đổi status và note; mọi field khác phải giữ nguyên.
  if new.title is distinct from old.title
    or new.description is distinct from old.description
    or new.assignee_id is distinct from old.assignee_id
    or new.approver_id is distinct from old.approver_id
    or new.department is distinct from old.department
    or new.priority is distinct from old.priority
    or new.deadline is distinct from old.deadline
    or new.phase_id is distinct from old.phase_id
    or new.project_id is distinct from old.project_id
  then
    raise exception 'Bạn chỉ được cập nhật trạng thái/ghi chú của task được giao.';
  end if;

  return new;
end;
$$;

create trigger enforce_member_task_update
  before update on public.tasks
  for each row execute function public.enforce_member_task_update();
