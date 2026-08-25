-- RLS cho attachments / comments.
-- Rollback thủ công: alter table ... disable row level security; drop policy "..." on ...;

alter table public.attachments enable row level security;

create policy "attachments: xem nếu thuộc project" on public.attachments
  for select using (public.is_project_member(project_id));

create policy "attachments: thành viên project được thêm" on public.attachments
  for insert with check (public.is_project_member(project_id));

create policy "attachments: tác giả/pm/admin được xoá" on public.attachments
  for delete using (
    uploaded_by = auth.uid() or public.is_admin() or public.is_project_pm(project_id)
  );

alter table public.comments enable row level security;

create policy "comments: xem nếu thuộc project của task" on public.comments
  for select using (
    exists (
      select 1 from public.tasks t
      where t.id = task_id and public.is_project_member(t.project_id)
    )
  );

create policy "comments: thành viên project được bình luận" on public.comments
  for insert with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.tasks t
      where t.id = task_id and public.is_project_member(t.project_id)
    )
  );

create policy "comments: tác giả sửa bình luận của mình" on public.comments
  for update using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy "comments: tác giả/pm/admin xoá" on public.comments
  for delete using (
    author_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.tasks t
      where t.id = task_id and public.is_project_pm(t.project_id)
    )
  );
