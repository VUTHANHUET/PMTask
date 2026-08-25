-- RPC tìm user theo TÊN (hoặc email) để gợi ý autocomplete khi PM/Admin thêm thành viên —
-- khác với find_addable_user_by_email (0014, yêu cầu email CHÍNH XÁC). Vẫn giới hạn pm/admin,
-- giới hạn 8 kết quả, chỉ trả field tối thiểu (không có email/phone) để hạn chế lộ thông tin,
-- và bắt buộc query không rỗng để không thể liệt kê toàn bộ user bằng chuỗi rỗng.
-- Rollback thủ công: drop function if exists public.search_addable_users(text);

create function public.search_addable_users(p_query text)
returns table (id uuid, full_name text, department text)
language sql stable security definer set search_path = public
as $$
  select p.id, p.full_name, p.department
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
