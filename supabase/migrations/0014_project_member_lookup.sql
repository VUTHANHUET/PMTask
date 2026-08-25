-- RPC tìm user theo email CHÍNH XÁC để PM/Admin thêm vào project — không cho phép
-- enumerate toàn bộ bảng profiles (chỉ trả kết quả khi biết đúng email, và chỉ khi
-- người gọi là pm/admin), trả về field tối thiểu (không có email/phone).
-- Rollback thủ công: drop function if exists public.find_addable_user_by_email;

create function public.find_addable_user_by_email(p_email text)
returns table (id uuid, full_name text)
language sql stable security definer set search_path = public
as $$
  select p.id, p.full_name
  from public.profiles p
  where p.email = p_email
    and p.is_active
    and (
      public.is_admin()
      or exists (select 1 from public.profiles me where me.id = auth.uid() and me.role = 'pm')
    );
$$;
