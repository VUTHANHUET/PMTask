-- CHỈ dùng cho local/dev khi kiểm tra ma trận phân quyền — KHÔNG chạy trên project production.
--
-- Tạo user qua Supabase Auth (KHÔNG insert thẳng vào auth.users bằng SQL thường — dễ vỡ vì
-- Auth cần hash password đúng chuẩn GoTrue). Cách làm:
--
-- 1. Supabase Studio (local: http://localhost:54323, hoặc project thật) > Authentication > Add user
--    tạo 3 tài khoản: admin@pmtask.dev / pm@pmtask.dev / member@pmtask.dev (đặt mật khẩu bất kỳ).
--    Trigger `handle_new_user` (0002_profiles.sql) sẽ tự tạo row `profiles` tương ứng, role mặc định 'member'.
--
-- 2. Gán đúng role bằng lệnh dưới đây:

update public.profiles set role = 'admin' where email = 'admin@pmtask.dev';
update public.profiles set role = 'pm' where email = 'pm@pmtask.dev';
update public.profiles set role = 'member' where email = 'member@pmtask.dev';
