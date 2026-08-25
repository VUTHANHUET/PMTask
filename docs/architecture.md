# Kiến trúc kỹ thuật — PMTask

## Stack

- **Frontend**: Next.js 16 (App Router, TypeScript), deploy Vercel.
- **Backend**: Supabase (Postgres + Row Level Security, Auth, Storage).
- **Styling**: Tailwind CSS v4 — theme khai báo trực tiếp trong `src/app/globals.css` (khối `@theme`), **không dùng `tailwind.config.ts`** (đúng chuẩn Tailwind v4, khác với draft ban đầu trong plan).

## Role hệ thống vs. phòng ban nghiệp vụ

- 3 role hệ thống cố định dùng cho RLS/route-guard: `admin`, `pm`, `member` (`src/lib/constants/roles.ts`).
- "Phòng ban" (VHKT, BO ATTT, BO HTCNTT, BO IP, GNOC, CAB...) chỉ là **thuộc tính dữ liệu** (`department`), dùng để gán/lọc/hiển thị đầu mối phụ trách — không ảnh hưởng quyền truy cập.

## Luồng dữ liệu chính

`organizations` → `projects` → `phases` → `tasks`. Khi tạo `project`, PM instantiate từ `phase_templates`/`task_templates` (seed sẵn theo `docs/workflow-nghiep-vu.md`), sau đó tuỳ biến tự do — quy trình 6 giai đoạn không hard-code trong code ứng dụng, chỉ tồn tại dưới dạng dữ liệu.

## Trạng thái task & "trễ hạn"

`tasks.status` là trạng thái do người dùng chủ động đổi: `not_started` → `in_progress` → `pending_approval` → `completed`. `overdue` tồn tại trong enum nhưng **không tự cập nhật theo thời gian thực** bằng trigger thông thường (deadline trôi qua không tự sinh sự kiện ghi vào DB). Thay vào đó:

- View `public.tasks_with_computed_status` tính `effective_status` động (`overdue` nếu quá `deadline` và chưa `completed`) — **app nên đọc qua view này để hiển thị/lọc**, không dựa vào cột `status` thô cho việc này.
- Hàm `public.task_is_overdue(deadline, status)` dùng chung cho view và có thể tái sử dụng ở nơi khác.

## Auth

- Supabase Auth: Email/Password (Giai đoạn 1) → thêm Google OAuth (Giai đoạn 4, xem `docs/FEATURES.md`).
- `middleware.ts` refresh session mỗi request, redirect user chưa đăng nhập về `/login`.
- `src/app/(auth)/auth/callback/route.ts` xử lý `exchangeCodeForSession` — dùng chung cho link xác nhận email và (sau này) OAuth Google.

## Phân quyền — 2 lớp

1. **RLS (lớp chính, bắt buộc)** — mọi quyền quan trọng phải có policy tương ứng trong `supabase/migrations/00{08-11}_rls_*.sql`. Không tin tưởng frontend.
2. **`src/lib/auth/permissions.ts` (lớp UI/UX)** — chỉ dùng để ẩn/hiện nút bấm, điều hướng; không phải lớp bảo mật thật sự.

Member chỉ được `UPDATE` field `status`/`note` trên task được giao — enforce bằng RLS policy + trigger `enforce_member_task_update` (xem `0010_rls_tasks.sql`), không chỉ dựa vào validate phía client.

## Tài liệu liên quan

- Quy tắc làm việc cho AI agent: `CLAUDE.md` (root).
- Quy trình nghiệp vụ nguồn: `docs/workflow-nghiep-vu.md`.
- Bảng màu/spacing/font: `docs/design-system.md`.
- Roadmap & trạng thái tính năng: `docs/FEATURES.md`.
