-- profiles: mở rộng auth.users với role hệ thống + phòng ban nghiệp vụ.
-- Rollback thủ công:
--   drop trigger if exists on_auth_user_created on auth.users;
--   drop function if exists public.handle_new_user;
--   drop trigger if exists set_updated_at on public.profiles;
--   drop table if exists public.profiles;
--   drop type if exists public.user_role;

create type public.user_role as enum ('admin', 'pm', 'member');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text not null,
  role public.user_role not null default 'member',
  department text,
  phone text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on public.profiles
  for each row execute function extensions.moddatetime (updated_at);

-- Tự động tạo profile khi có user mới đăng ký qua Supabase Auth.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
