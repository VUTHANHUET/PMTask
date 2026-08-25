-- phases / tasks — lõi nghiệp vụ theo dõi tiến độ dự án.
-- Rollback thủ công:
--   drop table if exists public.tasks;
--   drop trigger if exists set_updated_at on public.phases;
--   drop table if exists public.phases;
--   drop type if exists public.task_priority;
--   drop type if exists public.task_status;

create type public.task_status as enum (
  'not_started', 'in_progress', 'pending_approval', 'completed', 'overdue'
);
create type public.task_priority as enum ('low', 'medium', 'high');

create table public.phases (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  template_id uuid references public.phase_templates (id),
  name text not null,
  order_index int not null,
  status public.task_status not null default 'not_started',
  planned_start date,
  planned_end date,
  actual_start date,
  actual_end date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on public.phases
  for each row execute function extensions.moddatetime (updated_at);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.phases (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade, -- denormalize để RLS đơn giản
  template_id uuid references public.task_templates (id),
  parent_task_id uuid references public.tasks (id) on delete set null,
  title text not null,
  description text,
  assignee_id uuid references public.profiles (id),
  approver_id uuid references public.profiles (id),
  department text,
  status public.task_status not null default 'not_started',
  priority public.task_priority not null default 'medium',
  deadline timestamptz,
  planned_start date,
  planned_end date,
  actual_start date,
  actual_end date,
  ref_ticket text, -- mã SR/CR/NIAM... nếu có
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on public.tasks
  for each row execute function extensions.moddatetime (updated_at);

create index tasks_phase_id_idx on public.tasks (phase_id);
create index tasks_project_id_idx on public.tasks (project_id);
create index tasks_assignee_id_idx on public.tasks (assignee_id);
