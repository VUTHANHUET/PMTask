-- Bucket lưu trữ avatar của người dùng.
-- Public bucket để load avatar nhanh và mượt mà trong toàn ứng dụng.

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

-- Policy: Mọi người dùng đã đăng nhập (hoặc public) đều xem được avatar
create policy "avatars storage: xem avatar public"
  on storage.objects for select
  using (bucket_id = 'avatars');

-- Policy: Người dùng được phép upload avatar của chính mình
create policy "avatars storage: upload avatar của mình"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Policy: Người dùng được phép cập nhật avatar của chính mình
create policy "avatars storage: update avatar của mình"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Policy: Người dùng được phép xoá avatar của chính mình
create policy "avatars storage: xoá avatar của mình"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and auth.uid() is not null
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
