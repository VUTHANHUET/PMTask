-- Lịch sử đổi trạng thái task — ghi tự động qua trigger (xem 0012_functions_triggers.sql).
-- Rollback thủ công: drop table if exists public.task_status_history;

create table public.task_status_history (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  old_status public.task_status,
  new_status public.task_status not null,
  changed_by uuid references public.profiles (id),
  changed_at timestamptz not null default now(),
  note text
);

create index task_status_history_task_id_idx on public.task_status_history (task_id);
