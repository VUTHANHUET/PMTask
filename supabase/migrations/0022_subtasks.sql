-- Task con (subtask): người phụ trách 1 task được tự tạo task con dưới nó để theo dõi tiến độ
-- chi tiết công việc của mình — không cần là PM/Admin. Cột `parent_task_id` đã có sẵn từ
-- 0005_phases_tasks.sql, đây là RLS cho phép insert/delete loại quan hệ này.
--
-- Dùng hàm security definer để kiểm tra (thay vì subquery lồng trực tiếp `tasks` trong chính
-- policy của `tasks`) — tránh lặp lại kiểu lỗi RLS tự tham chiếu đã gặp ở migration 0015/0020,
-- đồng thời chặn luôn việc set project_id/phase_id khác với task cha (an toàn hơn subquery rời rạc).
--
-- Rollback thủ công:
--   drop policy "tasks: assignee xoá task con của mình" on public.tasks;
--   drop policy "tasks: assignee tạo task con" on public.tasks;
--   drop function if exists public.can_create_subtask(uuid, uuid, uuid);

create function public.can_create_subtask(p_parent_id uuid, p_project_id uuid, p_phase_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.tasks pt
    where pt.id = p_parent_id
      and pt.assignee_id = auth.uid()
      and pt.project_id = p_project_id
      and pt.phase_id = p_phase_id
  );
$$;

create policy "tasks: assignee tạo task con" on public.tasks
  for insert
  with check (
    parent_task_id is not null
    and public.can_create_subtask(parent_task_id, project_id, phase_id)
  );

create policy "tasks: assignee xoá task con của mình" on public.tasks
  for delete
  using (parent_task_id is not null and assignee_id = auth.uid());
