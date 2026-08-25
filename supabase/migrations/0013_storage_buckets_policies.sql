-- Bucket lưu file đính kèm task. Path quy ước: {project_id}/{task_id}/{uuid}-{filename}
-- Rollback thủ công:
--   drop policy "..." on storage.objects;
--   delete from storage.buckets where id = 'attachments';

insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

create policy "attachments storage: xem nếu thuộc project"
  on storage.objects for select
  using (
    bucket_id = 'attachments'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

create policy "attachments storage: thành viên project được upload"
  on storage.objects for insert
  with check (
    bucket_id = 'attachments'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

create policy "attachments storage: tác giả/pm/admin được xoá"
  on storage.objects for delete
  using (
    bucket_id = 'attachments'
    and (
      owner = auth.uid()
      or public.is_admin()
      or public.is_project_pm((storage.foldername(name))[1]::uuid)
    )
  );
