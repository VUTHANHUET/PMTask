-- Ghi tự động task_status_history khi status đổi; tính "trễ hạn" động tại thời điểm đọc
-- thay vì lưu cứng (deadline trôi qua không tự sinh sự kiện ghi vào DB) — xem docs/architecture.md.
-- Rollback thủ công:
--   drop view if exists public.tasks_with_computed_status;
--   drop function if exists public.task_is_overdue;
--   drop trigger if exists log_task_status_change on public.tasks;
--   drop function if exists public.log_task_status_change;

create function public.log_task_status_change()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.task_status_history (task_id, old_status, new_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger log_task_status_change
  after update on public.tasks
  for each row execute function public.log_task_status_change();

-- 'overdue' vẫn là giá trị enum hợp lệ (set thủ công/lịch sử), nhưng ứng dụng nên đọc
-- effective_status qua view bên dưới thay vì tin cột `status` thô cho việc hiển thị/lọc trễ hạn.
create function public.task_is_overdue(p_deadline timestamptz, p_status public.task_status)
returns boolean
language sql stable
as $$
  select p_deadline is not null and p_deadline < now() and p_status <> 'completed';
$$;

create view public.tasks_with_computed_status
with (security_invoker = true)
as
select
  t.*,
  case
    when public.task_is_overdue(t.deadline, t.status) then 'overdue'::public.task_status
    else t.status
  end as effective_status
from public.tasks t;
