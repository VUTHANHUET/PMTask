-- Bổ sung contact_name/contact_info vào danh sách field Member KHÔNG được tự sửa
-- (chỉ pm/admin quản lý đầu mối phối hợp) — mở rộng trigger từ 0010_rls_tasks.sql.
-- Rollback thủ công: xem lại định nghĩa function trong 0010_rls_tasks.sql để tạo lại nếu cần revert.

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
