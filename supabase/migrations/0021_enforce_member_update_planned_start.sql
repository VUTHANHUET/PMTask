-- Bổ sung planned_start vào danh sách field Member KHÔNG được tự sửa — cột này thêm ở 0018
-- (trước khi có tính năng Gantt/lịch trình) nhưng chưa được thêm vào trigger chặn ở 0019.
-- Rollback thủ công: xem lại định nghĩa function trong 0019 để tạo lại nếu cần revert.

create or replace function public.enforce_member_task_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if public.is_admin() or public.is_project_pm(new.project_id) then
    return new;
  end if;

  if new.title is distinct from old.title
    or new.description is distinct from old.description
    or new.assignee_id is distinct from old.assignee_id
    or new.approver_id is distinct from old.approver_id
    or new.department is distinct from old.department
    or new.priority is distinct from old.priority
    or new.planned_start is distinct from old.planned_start
    or new.deadline is distinct from old.deadline
    or new.phase_id is distinct from old.phase_id
    or new.project_id is distinct from old.project_id
    or new.contact_name is distinct from old.contact_name
    or new.contact_info is distinct from old.contact_info
  then
    raise exception 'Bạn chỉ được cập nhật trạng thái/ghi chú của task được giao.';
  end if;

  return new;
end;
$$;
