-- RLS cho organizations / templates / projects / project_members / phases.
-- Rollback thủ công: alter table ... disable row level security; drop policy "..." on ...;

alter table public.organizations enable row level security;
create policy "organizations: user đăng nhập được xem" on public.organizations
  for select using (auth.role() = 'authenticated');
create policy "organizations: chỉ admin sửa" on public.organizations
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.phase_templates enable row level security;
create policy "phase_templates: user đăng nhập được xem" on public.phase_templates
  for select using (auth.role() = 'authenticated');
create policy "phase_templates: chỉ admin sửa" on public.phase_templates
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.task_templates enable row level security;
create policy "task_templates: user đăng nhập được xem" on public.task_templates
  for select using (auth.role() = 'authenticated');
create policy "task_templates: chỉ admin sửa" on public.task_templates
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.projects enable row level security;

create policy "projects: xem nếu là thành viên/pm/admin" on public.projects
  for select using (public.is_project_member(id));

create policy "projects: pm/admin tạo mới" on public.projects
  for insert with check (public.is_admin() or pm_id = auth.uid());

create policy "projects: pm sở hữu hoặc admin được sửa" on public.projects
  for update using (public.is_admin() or pm_id = auth.uid());

create policy "projects: pm sở hữu hoặc admin được xoá" on public.projects
  for delete using (public.is_admin() or pm_id = auth.uid());

alter table public.project_members enable row level security;

create policy "project_members: xem nếu thuộc project đó" on public.project_members
  for select using (public.is_project_member(project_id));

create policy "project_members: pm/admin quản lý thành viên" on public.project_members
  for all using (public.is_admin() or public.is_project_pm(project_id))
  with check (public.is_admin() or public.is_project_pm(project_id));

alter table public.phases enable row level security;

create policy "phases: xem nếu thuộc project" on public.phases
  for select using (public.is_project_member(project_id));

create policy "phases: pm/admin quản lý" on public.phases
  for all using (public.is_admin() or public.is_project_pm(project_id))
  with check (public.is_admin() or public.is_project_pm(project_id));
