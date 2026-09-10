-- Chặn user tự thay đổi role của chính mình (bao gồm admin).
-- Nếu cột role thay đổi và người thực hiện là chính user đó, hủy thao tác.

create or replace function public.prevent_self_role_change()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Chỉ kiểm tra khi cột role thực sự thay đổi
  if old.role is distinct from new.role then
    -- auth.uid() trả về id của user đang thao tác
    if old.id = auth.uid() then
      raise exception 'Bạn không thể thay đổi quyền (role) của chính mình.';
    end if;
  end if;
  return new;
end;
$$;

create trigger prevent_self_role_change
  before update on public.profiles
  for each row execute function public.prevent_self_role_change();
