-- Đính kèm file & bình luận trong task (Giai đoạn 3, tạo trước để schema ổn định từ đầu).
-- Rollback thủ công: drop table if exists public.comments; drop table if exists public.attachments;

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.tasks (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  file_size bigint,
  mime_type text,
  uploaded_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  content text not null,
  parent_comment_id uuid references public.comments (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on public.comments
  for each row execute function extensions.moddatetime (updated_at);

create index attachments_task_id_idx on public.attachments (task_id);
create index comments_task_id_idx on public.comments (task_id);
