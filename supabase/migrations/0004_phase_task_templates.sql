-- Template 6 giai đoạn chuẩn + task con — dữ liệu seed tại supabase/seed/seed_phase_task_templates.sql.
-- Nguồn nghiệp vụ duy nhất: docs/workflow-nghiep-vu.md.
-- Rollback thủ công: drop table if exists public.task_templates; drop table if exists public.phase_templates;

create table public.phase_templates (
  id uuid primary key default gen_random_uuid(),
  order_index int not null,
  name text not null,
  description text
);

create table public.task_templates (
  id uuid primary key default gen_random_uuid(),
  phase_template_id uuid not null references public.phase_templates (id) on delete cascade,
  order_index int not null,
  title text not null,
  description text,
  default_department text,
  requires_approval boolean not null default false
);
