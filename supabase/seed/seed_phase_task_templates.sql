-- Seed 6 giai đoạn chuẩn + task mẫu — nguồn: docs/workflow-nghiep-vu.md.
-- Chạy tự động khi `npx supabase db reset` (local).

do $$
declare
  v_phase_id uuid;
begin
  -- Xoá template cũ nếu có để tạo lại sạch sẽ
  delete from public.task_templates;
  delete from public.phase_templates;

  -- Giai đoạn 1 — Chuẩn bị điều kiện đảm bảo
  insert into public.phase_templates (order_index, name, description)
  values (1, 'Chuẩn bị điều kiện đảm bảo', 'Kickoff, khảo sát, điều chuyển vật tư')
  returning id into v_phase_id;

  insert into public.task_templates (phase_template_id, order_index, title, default_department) values
    (v_phase_id, 1, 'Kickoff với đối tác (phạm vi, tiến độ, vai trò)', 'Đối tác'),
    (v_phase_id, 2, 'Khảo sát nguồn', 'Kỹ thuật tổng trạm'),
    (v_phase_id, 3, 'Khảo sát vị trí lắp đặt', 'Kỹ thuật tổng trạm'),
    (v_phase_id, 4, 'Điều chuyển vật tư, thiết bị', 'Quản lý kho');

  -- Giai đoạn 2 — Lập kế hoạch
  insert into public.phase_templates (order_index, name, description)
  values (2, 'Lập kế hoạch', 'Thiết kế LLD, kế hoạch triển khai/tích hợp/load-test, phê duyệt')
  returning id into v_phase_id;

  insert into public.task_templates (phase_template_id, order_index, title, default_department, requires_approval) values
    (v_phase_id, 1, 'Xác định phạm vi công việc & phân công đơn vị (VHKT/BO ATTT/BO HTCNTT/BO IP)', 'PM Viettel', false),
    (v_phase_id, 2, 'Thiết kế LLD (Low-Level Design)', 'Đối tác', false),
    (v_phase_id, 3, 'Review & ký duyệt LLD', 'BO ATTT', true),
    (v_phase_id, 4, 'Lập kế hoạch triển khai/tích hợp/load-test (kèm rollback)', 'PM Viettel', false),
    (v_phase_id, 5, 'Lập phụ lục đấu nối', 'Đối tác', false),
    (v_phase_id, 6, 'Lập kế hoạch', 'PM Viettel', true);

  -- Giai đoạn 3 — Triển khai, tích hợp
  insert into public.phase_templates (order_index, name, description)
  values (3, 'Triển khai, tích hợp', 'Lắp đặt, tích hợp hệ thống, ATP, ký TAM')
  returning id into v_phase_id;

  insert into public.task_templates (phase_template_id, order_index, title, default_department, requires_approval) values
    (v_phase_id, 1, 'Nhập kế hoạch vào RDM', 'PM Viettel', false),
    (v_phase_id, 2, 'Đăng ký thiết bị DCIM/NIMS', 'PM Viettel', false),
    (v_phase_id, 3, 'Yêu cầu add node (NIAM/SR ticket)', 'PM Viettel', false),
    (v_phase_id, 4, 'Ký duyệt an toàn thông tin trước tích hợp', 'BO ATTT', true),
    (v_phase_id, 5, 'Lắp đặt vật lý, đấu nối, cấp nguồn', 'Kỹ thuật tổng trạm', false),
    (v_phase_id, 6, 'Tích hợp DCN/IPBN/MPBN/Intranet', 'P.IP và BO IP', false),
    (v_phase_id, 7, 'Tích hợp hệ thống giám sát (Prometheus/Nocpro/IPMS/SIEM)', 'BO HT', false),
    (v_phase_id, 8, 'Quét bảo mật & ký duyệt ATTT sau tích hợp', 'BO ATTT', true),
    (v_phase_id, 9, 'Nghiệm thu giám sát', 'P.ĐHML', true),
    (v_phase_id, 10, 'ATP — nghiệm thu tải thật/giả lập', 'PM Viettel', true),
    (v_phase_id, 11, 'Ký biên bản TAM', 'PM Viettel', true);

  -- Giai đoạn 4 — Bàn giao VHKT
  insert into public.phase_templates (order_index, name, description)
  values (4, 'Bàn giao VHKT', 'Nghiệm thu an toàn/hạ tầng/nghiệp vụ/giám sát, ký bàn giao')
  returning id into v_phase_id;

  insert into public.task_templates (phase_template_id, order_index, title, default_department, requires_approval) values
    (v_phase_id, 1, 'Nghiệm thu an toàn thông tin', 'BO ATTT', true),
    (v_phase_id, 2, 'Nghiệm thu hạ tầng', 'BO HT', true),
    (v_phase_id, 3, 'Nghiệm thu nghiệp vụ/ứng dụng', 'BO Ứng dụng', true),
    (v_phase_id, 4, 'Nghiệm thu giám sát', 'P.ĐHML', true),
    (v_phase_id, 5, 'Ký bàn giao tổng thể với TT VHKTTC', 'PM Viettel', true);

  -- Giai đoạn 5 — Đổ tải thực tế
  insert into public.phase_templates (order_index, name, description)
  values (5, 'Đổ tải thực tế', 'Change Request, phê duyệt GNOC/CAB, thực thi, ký TAT')
  returning id into v_phase_id;

  insert into public.task_templates (phase_template_id, order_index, title, default_department, requires_approval) values
    (v_phase_id, 1, 'Tạo Change Request (CR) kèm MOP (rollback, test script, file check KPI)', 'PM Viettel', false),
    (v_phase_id, 2, 'Phê duyệt CR qua GNOC', 'BO', true),
    (v_phase_id, 3, 'Phê duyệt CAB', 'BO', true),
    (v_phase_id, 4, 'Thực thi CR', 'Đối tác và PM Viettel', false),
    (v_phase_id, 5, 'Ký TAT — nghiệm thu hợp đồng', 'PM Viettel', true);

  -- Giai đoạn 6 — Đóng dự án
  insert into public.phase_templates (order_index, name, description)
  values (6, 'Đóng dự án', 'Báo cáo trạng thái, đóng RDM')
  returning id into v_phase_id;

  insert into public.task_templates (phase_template_id, order_index, title, default_department) values
    (v_phase_id, 1, 'Gửi email báo cáo trạng thái (đúng/trễ tiến độ)', 'PM Viettel'),
    (v_phase_id, 2, 'Đóng RDM', 'PM Viettel');
end $$;
