-- 0033: Xoá triệt để các phase_templates và task_templates bị trùng lặp, thêm unique constraint

do $$
declare
  r record;
begin
  -- 1. Tìm các nhóm phase_templates bị trùng tên trong cùng 1 project_template_id
  for r in (
    select project_template_id, name, (array_agg(id order by order_index, id))[1] as keep_id, count(*) as cnt
    from public.phase_templates
    group by project_template_id, name
    having count(*) > 1
  ) loop
    -- Xoá các phase_templates bị trùng (ngoại trừ keep_id)
    -- Khi xoá phase_templates, task_templates tham chiếu sẽ tự cascade xoá
    delete from public.phase_templates
    where project_template_id = r.project_template_id
      and name = r.name
      and id != r.keep_id;
  end loop;

  -- 2. Đánh số lại order_index cho các phase_templates trong từng template
  for r in (select distinct project_template_id from public.phase_templates) loop
    with numbered as (
      select id, row_number() over (order by order_index, id) as new_order
      from public.phase_templates
      where project_template_id = r.project_template_id
    )
    update public.phase_templates p
    set order_index = n.new_order
    from numbered n
    where p.id = n.id;
  end loop;

  -- 3. Đánh số lại order_index cho các task_templates trong từng phase_template
  for r in (select distinct phase_template_id from public.task_templates) loop
    with numbered_tasks as (
      select id, row_number() over (order by order_index, id) as new_order
      from public.task_templates
      where phase_template_id = r.phase_template_id
    )
    update public.task_templates t
    set order_index = nt.new_order
    from numbered_tasks nt
    where t.id = nt.id;
  end loop;
end $$;

-- 4. Thêm Unique Constraints để ngăn chặn vĩnh viễn việc duplicate
alter table public.phase_templates
  drop constraint if exists uq_phase_templates_project_name;
alter table public.phase_templates
  add constraint uq_phase_templates_project_name unique (project_template_id, name);
