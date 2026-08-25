-- Đầu mối phối hợp riêng cho từng task (khác với người phụ trách/assignee trong hệ thống) —
-- ví dụ đầu mối bên đối tác, phòng ban ngoài, không nhất thiết có tài khoản trong PMTask.
-- Nhập thủ công, hiển thị dạng tooltip khi hover vào tên task (xem docs/design-system.md).
-- Rollback thủ công: alter table public.tasks drop column contact_name, drop column contact_info;

alter table public.tasks
  add column contact_name text,
  add column contact_info text; -- SĐT/email/ghi chú liên hệ, dạng tự do
