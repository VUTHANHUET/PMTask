-- Bug thật: view `tasks_with_computed_status` (0012) được tạo bằng `select t.*, ...` — Postgres
-- "khai triển" `t.*` thành danh sách cột CỐ ĐỊNH ngay lúc tạo view, không tự thêm cột mới khi
-- bảng gốc `tasks` được ALTER TABLE thêm cột sau đó (migration 0018 thêm contact_name/contact_info).
-- Hậu quả: `getProjectDetail` (src/lib/data/projects.ts) SELECT các cột này từ view bị lỗi
-- "column does not exist", lỗi bị nuốt lặng lẽ (không check error) → toàn bộ task không hiển thị
-- dù đã tạo thành công trong DB. `create or replace view` khai triển lại `t.*` theo cột HIỆN TẠI.
-- Rollback thủ công: không cần — view logic không đổi, chỉ refresh lại danh sách cột.
--
-- Dùng DROP + CREATE thay vì CREATE OR REPLACE: cột mới (contact_name/contact_info) nằm ở CUỐI
-- bảng tasks (ALTER TABLE luôn thêm cột vào cuối), đẩy vị trí cột "effective_status" (được view
-- thêm sau `t.*`) lùi lại — Postgres không cho REPLACE reshuffle vị trí cột đã tồn tại
-- (lỗi 42P16 "cannot change name of view column"), nên phải drop rồi tạo lại.

drop view if exists public.tasks_with_computed_status;

create view public.tasks_with_computed_status
with (security_invoker = true)
as
select
  t.*,
  case
    when public.task_is_overdue(t.deadline, t.status) then 'overdue'::public.task_status
    else t.status
  end as effective_status
from public.tasks t;
