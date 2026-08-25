-- Cập nhật RPC list_project_teammates và search_addable_users trả thêm avatar_url và role

drop function if exists public.list_project_teammates(uuid);

create function public.list_project_teammates(p_project_id uuid)
returns table (id uuid, full_name text, department text, avatar_url text, role public.user_role)
language sql stable security definer set search_path = public
as $$
  select p.id, p.full_name, p.department, p.avatar_url, p.role
  from public.profiles p
  where public.is_project_member(p_project_id)
    and (
      p.id in (select user_id from public.project_members where project_id = p_project_id)
      or p.id = (select pm_id from public.projects where id = p_project_id)
    );
$$;

drop function if exists public.search_addable_users(text);

create function public.search_addable_users(p_query text)
returns table (id uuid, full_name text, department text, avatar_url text)
language sql stable security definer set search_path = public
as $$
  select p.id, p.full_name, p.department, p.avatar_url
  from public.profiles p
  where p.is_active
    and length(trim(p_query)) > 0
    and (
      p.full_name ilike '%' || p_query || '%'
      or p.email ilike p_query || '%'
    )
    and (
      public.is_admin()
      or exists (select 1 from public.profiles me where me.id = auth.uid() and me.role = 'pm')
    )
  order by p.full_name nulls last
  limit 8;
$$;
