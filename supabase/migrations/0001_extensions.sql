-- Bật extension dùng chung cho toàn bộ schema.
-- Rollback thủ công: drop extension if exists moddatetime; drop extension if exists pgcrypto;

create extension if not exists "pgcrypto" with schema extensions; -- gen_random_uuid()
create extension if not exists "moddatetime" with schema extensions; -- trigger tự cập nhật updated_at
