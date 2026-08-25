@AGENTS.md

# PMTask — Quy ước dự án cho AI coding agent

Đọc file này trước khi sửa code. Mục tiêu: sửa đúng chỗ, không phải đọc toàn bộ repo.

## Bản đồ "muốn sửa X thì đọc file nào"

| Muốn sửa | Đọc / sửa các file |
|---|---|
| Logic phân quyền (ai được làm gì) | `src/lib/auth/permissions.ts` — nguồn sự thật DUY NHẤT cho lớp UI/UX (lớp bảo mật thật là RLS) |
| Trạng thái task (thêm/đổi trạng thái) | `src/lib/constants/task-status.ts` + enum `task_status` trong `supabase/migrations/0005_phases_tasks.sql` |
| Quy trình 6 giai đoạn / bước chuẩn | `docs/workflow-nghiep-vu.md` → sau đó cập nhật `supabase/seed/seed_phase_task_templates.sql` cho khớp |
| Schema DB | Thêm migration **mới** trong `supabase/migrations/`, không sửa migration cũ đã chạy production |
| Truy vấn 1 entity (project/phase/task/comment/attachment) | Đúng 1 file trong `src/lib/data/<entity>.ts` |
| Validate dữ liệu form/API | `src/lib/validators/<entity>.schema.ts` (zod, dùng chung form + API route) |
| Giao diện chung (Button/Card/Badge...) | `src/components/ui/` |
| Màu sắc / spacing / font | Khối `@theme` trong `src/app/globals.css` + `docs/design-system.md` |
| Supabase client | `src/lib/supabase/client.ts` (browser), `server.ts` (server component/action), `admin.ts` (service-role, chỉ route handler) |
| Bình luận task | `src/lib/data/comments.ts` + trang `projects/[projectId]/tasks/[taskId]/` |
| Đầu mối phối hợp (tooltip + form) | `src/components/tasks/contact-tooltip.tsx`, `src/components/tasks/task-contact-form.tsx`, bảng `task_contacts` (1-N, tối đa 3/task) |
| Màu sắc theo trạng thái (badge, viền hàng, progress bar) | `src/components/tasks/task-status-badge.tsx` (`STYLE`, `TASK_ROW_ACCENT`), `src/components/projects/progress-bar.tsx` |

## Quy tắc bắt buộc

1. **File nhỏ, 1 trách nhiệm** — mềm ~300 dòng/file; vượt quá thì tách theo entity.
2. **Không tạo barrel export tràn lan** — chỉ `src/components/ui/index.ts` được phép (design-system ổn định). Các thư mục feature khác import trực tiếp từ file gốc.
3. **`src/types/database.types.ts` là file tự sinh** (`npm run gen:types`) — KHÔNG sửa tay, chỉ grep tên type cần dùng, không đọc toàn bộ file.
4. **Business rule chỉ có 1 nguồn sự thật**: `docs/workflow-nghiep-vu.md` (nghiệp vụ) + Postgres enum (trạng thái/role). Không hard-code lại tên bước/trạng thái ở nơi khác trong code.
5. **Data-access viết trước, UI gọi sau** — không query Supabase rải rác trong component, luôn qua `src/lib/data/*.ts`.
6. **Migration**: mỗi migration 1 mục đích, đánh số tiếp theo (không chèn giữa), không sửa migration đã áp dụng lên production. Đầu mỗi file SQL có comment cách rollback thủ công.
7. **Đặt tên**: file kebab-case, biến camelCase, component PascalCase, cột DB snake_case.
8. **Ngôn ngữ**: code/tên biến tiếng Anh; nội dung hiển thị UI và dữ liệu nghiệp vụ (seed, nhãn, label) tiếng Việt.
9. **Comment tối thiểu** — chỉ giải thích lý do ("vì sao"), không diễn giải lại code.
10. **RLS là lớp bảo vệ chính** — mọi kiểm tra quyền quan trọng phải có policy tương ứng trong `supabase/migrations/00{08-11}_rls_*.sql`, không tin tưởng validate phía frontend.
11. **Testing tối thiểu**: unit test cho `src/lib/auth/permissions.ts` (ma trận quyền 3 role) + validators; 1 e2e test cho luồng lõi. Không ép coverage cao.

## Lệnh hay dùng

- `npm run dev` — chạy local
- `npm run build` — kiểm tra build trước khi deploy
- `npm run gen:types` — sinh lại `src/types/database.types.ts` từ schema Supabase đã link (`npx supabase link` trước)
- `npx supabase db push` — áp migration lên project đã link
- `npx supabase db reset` — reset DB local (chạy migrations + seed) nếu dùng Supabase local dev

## Tài liệu liên quan

- Kiến trúc & quyết định kỹ thuật: `docs/architecture.md`
- Quy trình nghiệp vụ nguồn: `docs/workflow-nghiep-vu.md`
- Bảng màu/spacing/font: `docs/design-system.md`
- Roadmap & trạng thái tính năng (theo dõi tiến độ phát triển): `docs/FEATURES.md`
