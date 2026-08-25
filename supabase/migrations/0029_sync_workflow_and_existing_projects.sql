-- 0029: Sửa trigger enforce_member_task_update, cập nhật template 6 giai đoạn chuẩn & đồng bộ vào tất cả các dự án đã lưu

-- 1. Sửa trigger function enforce_member_task_update:
-- Cho phép nếu auth.uid() is null (migration/system/service_role) hoặc admin hoặc PM
create or replace function public.enforce_member_task_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() or public.is_project_pm(new.project_id) then
    return new;
  end if;

  if new.title is distinct from old.title
    or new.description is distinct from old.description
    or new.assignee_id is distinct from old.assignee_id
    or new.approver_id is distinct from old.approver_id
    or new.department is distinct from old.department
    or new.priority is distinct from old.priority
    or new.planned_start is distinct from old.planned_start
    or new.deadline is distinct from old.deadline
    or new.phase_id is distinct from old.phase_id
    or new.project_id is distinct from old.project_id
  then
    raise exception 'Bạn chỉ được cập nhật trạng thái/ghi chú của task được giao.';
  end if;

  return new;
end;
$$;

-- 2. Đồng bộ template 6 giai đoạn chuẩn và cập nhật các dự án đã lưu
do $$
declare
  v_p1 uuid;
  v_p2 uuid;
  v_p3 uuid;
  v_p4 uuid;
  v_p5 uuid;
  v_p6 uuid;
  r_project record;
  r_phase_tmpl record;
  r_task_tmpl record;
  v_proj_phase_id uuid;
  v_existing_task_id uuid;
begin
  -- Gỡ liên kết foreign key tạm thời trên tasks và phases để reset templates
  update public.tasks set template_id = null where template_id is not null;
  update public.phases set template_id = null where template_id is not null;

  -- Xoá và tạo lại phase_templates & task_templates theo workflow mới
  delete from public.task_templates;
  delete from public.phase_templates;

  -- Phase 1
  insert into public.phase_templates (order_index, name, description)
  values (1, 'Chuẩn bị điều kiện đảm bảo', 'Kickoff, khảo sát, điều chuyển vật tư')
  returning id into v_p1;

  insert into public.task_templates (phase_template_id, order_index, title, default_department) values
    (v_p1, 1, 'Kickoff với đối tác (phạm vi, tiến độ, vai trò)', 'Đối tác'),
    (v_p1, 2, 'Khảo sát nguồn', 'Kỹ thuật tổng trạm'),
    (v_p1, 3, 'Khảo sát vị trí lắp đặt', 'Kỹ thuật tổng trạm'),
    (v_p1, 4, 'Điều chuyển vật tư, thiết bị', 'Quản lý kho');

  -- Phase 2
  insert into public.phase_templates (order_index, name, description)
  values (2, 'Lập kế hoạch', 'Thiết kế LLD, kế hoạch triển khai/tích hợp/load-test, phê duyệt')
  returning id into v_p2;

  insert into public.task_templates (phase_template_id, order_index, title, default_department, requires_approval) values
    (v_p2, 1, 'Xác định phạm vi công việc & phân công đơn vị (VHKT/BO ATTT/BO HTCNTT/BO IP)', 'PM Viettel', false),
    (v_p2, 2, 'Thiết kế LLD (Low-Level Design)', 'Đối tác', false),
    (v_p2, 3, 'Review & ký duyệt LLD', 'BO ATTT', true),
    (v_p2, 4, 'Lập kế hoạch triển khai/tích hợp/load-test (kèm rollback)', 'PM Viettel', false),
    (v_p2, 5, 'Lập phụ lục đấu nối', 'Đối tác', false),
    (v_p2, 6, 'Lập kế hoạch', 'PM Viettel', true);

  -- Phase 3
  insert into public.phase_templates (order_index, name, description)
  values (3, 'Triển khai, tích hợp', 'Lắp đặt, tích hợp hệ thống, ATP, ký TAM')
  returning id into v_p3;

  insert into public.task_templates (phase_template_id, order_index, title, default_department, requires_approval) values
    (v_p3, 1, 'Nhập kế hoạch vào RDM', 'PM Viettel', false),
    (v_p3, 2, 'Đăng ký thiết bị DCIM/NIMS', 'PM Viettel', false),
    (v_p3, 3, 'Yêu cầu add node (NIAM/SR ticket)', 'PM Viettel', false),
    (v_p3, 4, 'Ký duyệt an toàn thông tin trước tích hợp', 'BO ATTT', true),
    (v_p3, 5, 'Lắp đặt vật lý, đấu nối, cấp nguồn', 'Kỹ thuật tổng trạm', false),
    (v_p3, 6, 'Tích hợp DCN/IPBN/MPBN/Intranet', 'P.IP và BO IP', false),
    (v_p3, 7, 'Tích hợp hệ thống giám sát (Prometheus/Nocpro/IPMS/SIEM)', 'BO HT', false),
    (v_p3, 8, 'Quét bảo mật & ký duyệt ATTT sau tích hợp', 'BO ATTT', true),
    (v_p3, 9, 'Nghiệm thu giám sát', 'P.ĐHML', true),
    (v_p3, 10, 'ATP — nghiệm thu tải thật/giả lập', 'PM Viettel', true),
    (v_p3, 11, 'Ký biên bản TAM', 'PM Viettel', true);

  -- Phase 4
  insert into public.phase_templates (order_index, name, description)
  values (4, 'Bàn giao VHKT', 'Nghiệm thu an toàn/hạ tầng/nghiệp vụ/giám sát, ký bàn giao')
  returning id into v_p4;

  insert into public.task_templates (phase_template_id, order_index, title, default_department, requires_approval) values
    (v_p4, 1, 'Nghiệm thu an toàn thông tin', 'BO ATTT', true),
    (v_p4, 2, 'Nghiệm thu hạ tầng', 'BO HT', true),
    (v_p4, 3, 'Nghiệm thu nghiệp vụ/ứng dụng', 'BO Ứng dụng', true),
    (v_p4, 4, 'Nghiệm thu giám sát', 'P.ĐHML', true),
    (v_p4, 5, 'Ký bàn giao tổng thể với TT VHKTTC', 'PM Viettel', true);

  -- Phase 5
  insert into public.phase_templates (order_index, name, description)
  values (5, 'Đổ tải thực tế', 'Change Request, phê duyệt GNOC/CAB, thực thi, ký TAT')
  returning id into v_p5;

  insert into public.task_templates (phase_template_id, order_index, title, default_department, requires_approval) values
    (v_p5, 1, 'Tạo Change Request (CR) kèm MOP (rollback, test script, file check KPI)', 'PM Viettel', false),
    (v_p5, 2, 'Phê duyệt CR qua GNOC', 'BO', true),
    (v_p5, 3, 'Phê duyệt CAB', 'BO', true),
    (v_p5, 4, 'Thực thi CR', 'Đối tác và PM Viettel', false),
    (v_p5, 5, 'Ký TAT — nghiệm thu hợp đồng', 'PM Viettel', true);

  -- Phase 6
  insert into public.phase_templates (order_index, name, description)
  values (6, 'Đóng dự án', 'Báo cáo trạng thái, đóng RDM')
  returning id into v_p6;

  insert into public.task_templates (phase_template_id, order_index, title, default_department) values
    (v_p6, 1, 'Gửi email báo cáo trạng thái (đúng/trễ tiến độ)', 'PM Viettel'),
    (v_p6, 2, 'Đóng RDM', 'PM Viettel');

  -- 3. Đồng bộ lại vào TẤT CẢ các dự án hiện có
  for r_project in (select id, pm_id from public.projects) loop
    for r_phase_tmpl in (select * from public.phase_templates order by order_index) loop
      -- Lấy hoặc tạo phase tương ứng trong project
      select id into v_proj_phase_id
      from public.phases
      where project_id = r_project.id and order_index = r_phase_tmpl.order_index;

      if v_proj_phase_id is null then
        insert into public.phases (project_id, order_index, name, template_id)
        values (r_project.id, r_phase_tmpl.order_index, r_phase_tmpl.name, r_phase_tmpl.id)
        returning id into v_proj_phase_id;
      else
        update public.phases
        set name = r_phase_tmpl.name, template_id = r_phase_tmpl.id
        where id = v_proj_phase_id;
      end if;

      -- Đồng bộ từng task trong phase (chỉ các task cấp 1, không động vào subtasks)
      for r_task_tmpl in (
        select * from public.task_templates
        where phase_template_id = r_phase_tmpl.id
        order by order_index
      ) loop
        -- Tìm task tương ứng theo thứ tự tạo trong phase
        select id into v_existing_task_id
        from (
          select id, row_number() over (order by created_at) as rn
          from public.tasks
          where phase_id = v_proj_phase_id and parent_task_id is null
        ) sub
        where rn = r_task_tmpl.order_index;

        if v_existing_task_id is not null then
          -- Cập nhật tiêu đề, phòng ban mặc định và template_id
          update public.tasks
          set
            title = r_task_tmpl.title,
            department = r_task_tmpl.default_department,
            template_id = r_task_tmpl.id
          where id = v_existing_task_id;
        else
          -- Nếu chưa có task thứ n trong phase, tạo mới
          insert into public.tasks (
            project_id,
            phase_id,
            title,
            department,
            template_id,
            created_by,
            status
          ) values (
            r_project.id,
            v_proj_phase_id,
            r_task_tmpl.title,
            r_task_tmpl.default_department,
            r_task_tmpl.id,
            r_project.pm_id,
            'not_started'
          );
        end if;
      end loop;
    end loop;
  end loop;
end $$;
