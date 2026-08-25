-- organizations / projects / project_members.
-- Rollback thủ công:
--   drop table if exists public.project_members;
--   drop trigger if exists set_updated_at on public.projects;
--   drop table if exists public.projects;
--   drop table if exists public.organizations;
--   drop type if exists public.project_status;

create type public.project_status as enum ('planning', 'in_progress', 'completed', 'on_hold');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

insert into public.organizations (name) values ('Viettel Networks');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  code text unique,
  name text not null,
  partner_name text,
  contract_no text,
  pm_id uuid not null references public.profiles (id) on delete restrict,
  status public.project_status not null default 'planning',
  planned_start date,
  planned_end date,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on public.projects
  for each row execute function extensions.moddatetime (updated_at);

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
