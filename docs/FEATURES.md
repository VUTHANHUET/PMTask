# PMTask — Danh sách tính năng & Lộ trình phát triển

File này dùng để theo dõi tiến độ phát triển web/app. Đánh dấu `[x]` khi tính năng đã chạy được (build thành công, test thủ công qua). Không xoá mục đã xong — giữ lại để nhìn lại lịch sử.

**Ưu tiên số 1 hiện tại: Giai đoạn 1 — chạy được tính năng theo dõi & quản lý tiến độ dự án ở mức cơ bản (chưa cần Kanban đẹp, chưa cần Gantt, chưa cần Google OAuth).**

---

## Giai đoạn 0 — Khởi tạo nền tảng (Setup)

- [x] Khởi tạo Next.js 16 (App Router, TypeScript) + Tailwind v4 + ESLint
- [ ] Tạo Supabase project (cloud) + `npx supabase link`, điền `.env.local` — **cần bạn thực hiện thủ công** (xem hướng dẫn bên dưới), CLI/migrations đã sẵn sàng để áp dụng ngay khi có project
- [x] Viết `docs/workflow-nghiep-vu.md` (chuẩn hoá 6 giai đoạn từ `Work Flow.pdf`)
- [x] Viết `CLAUDE.md` (quy tắc làm việc cho AI agent, đặt ở root để Claude Code tự đọc)
- [x] Cấu hình theme Viettel trong `src/app/globals.css` (khối `@theme`, Tailwind v4 — không dùng `tailwind.config.ts`) + `docs/design-system.md`
- [x] Migration: `profiles` (role, department) + trigger tạo profile từ `auth.users` (`0002`)
- [x] Migration: `organizations`, `projects`, `project_members`, `phase_templates`, `task_templates` (`0003`, `0004`)
- [x] Migration: `phases`, `tasks`, `task_status_history`, `attachments`, `comments` (`0005`–`0007`)
- [x] RLS đầy đủ 3 role + trigger chặn member sửa field ngoài status/note (`0008`–`0011`) — làm sớm hơn kế hoạch vì đây là phần rủi ro bảo mật cao nhất
- [x] Trigger ghi `task_status_history` tự động + view `tasks_with_computed_status` tính "trễ hạn" động (`0012`), bucket Storage `attachments` (`0013`)
- [x] Seed `seed_phase_task_templates.sql` (6 giai đoạn chuẩn, khớp `docs/workflow-nghiep-vu.md`)
- [x] `lib/supabase/{client,server,admin}.ts` + `middleware.ts` (refresh session, redirect chưa đăng nhập)
- [x] Trang `/login`, `/register`, `/auth/callback` (Email/Password) + dashboard shell `(dashboard)/layout.tsx` — build đã chạy thành công (`npm run build`)
- [ ] Bật provider Email/Password trên Supabase Dashboard (mặc định đã bật khi tạo project mới — chỉ cần xác nhận)

### Việc bạn cần làm tiếp (không thể tự động hoá thay bạn)

1. Tạo project tại [supabase.com](https://supabase.com/dashboard) (hoặc cài Docker Desktop + chạy `npx supabase start` để dev local).
2. Copy `.env.local.example` → `.env.local`, điền `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` từ Project Settings > API.
3. `npx supabase login` rồi `npx supabase link --project-ref <ref>`.
4. `npx supabase db push` để áp toàn bộ migration + seed 6 giai đoạn lên project thật (seed template chạy kèm khi dùng `db reset` ở local; trên project thật chạy tay file `supabase/seed/seed_phase_task_templates.sql` một lần qua SQL Editor).
5. `npm run dev` rồi thử đăng ký/đăng nhập tại `http://localhost:3000`.

---

## Giai đoạn 1 — MVP: Theo dõi & quản lý tiến độ dự án ⭐ (mục tiêu đầu tiên)

**Định nghĩa "xong"**: Đăng nhập được → tạo 1 project → project tự sinh 6 giai đoạn + task mẫu từ template → xem được danh sách task theo từng giai đoạn → đổi trạng thái task → thấy % tiến độ tổng của project cập nhật theo thời gian thực trên 1 trang tổng quan.

- [x] Đăng nhập / Đăng ký bằng Email + Password (`src/app/(auth)/`)
- [x] Phân quyền cơ bản: `admin`, `pm`, `member` — đã có enum + RLS ở tầng DB (`src/lib/constants/roles.ts`); route-guard theo role ở tầng UI vẫn để Giai đoạn 4
- [x] RLS đầy đủ (không chỉ tối thiểu): user chỉ thấy project mình liên quan (qua `pm_id` hoặc `project_members`) — xem `supabase/migrations/0008`–`0011`
- [x] Tạo Project mới (PM/Admin) — form `/projects/new`, nhập tên, đối tác, mã, ngày bắt đầu/kết thúc dự kiến
- [x] Tự động "instantiate" 6 giai đoạn + task con từ `phase_templates`/`task_templates` khi tạo project (`createProjectFromTemplates` trong `src/lib/data/projects.ts`)
- [x] Trang danh sách Project `/projects` (theo user đang đăng nhập, kèm % tiến độ từng project)
- [x] Trang chi tiết Project `/projects/[projectId]`: danh sách giai đoạn theo thứ tự, mỗi giai đoạn hiển thị bảng task
- [x] Thêm task thủ công vào từng giai đoạn (tên, phòng ban, người phụ trách, ngày bắt đầu dự kiến, deadline)
- [x] Xoá task, xoá dự án (chỉ PM sở hữu/Admin) — có xác nhận trước khi xoá, cascade xoá hết phase/task/comment liên quan
- [x] Gán/đổi người phụ trách task ngay trên bảng (PM/Admin) — cần "Thêm thành viên vào dự án" trước (theo email) mới có người để gán
- [x] Cập nhật trạng thái task qua dropdown ngay trên bảng (Member chỉ sửa được task của mình; PM/Admin sửa mọi task trong project)
- [x] Đánh dấu `overdue` tự động khi quá deadline mà chưa `completed` (view `tasks_with_computed_status` + mirror JS `computeEffectiveStatus`)
- [x] Ghi `task_status_history` mỗi lần đổi trạng thái (trigger DB, tự động — chưa có UI xem lại lịch sử, để Giai đoạn 2/3)
- [x] Tính & hiển thị % hoàn thành theo từng giai đoạn và theo toàn bộ project
- [x] Trang "Việc của tôi" (My Tasks) cho Member/PM — danh sách task được giao, sắp xếp theo deadline
- [ ] Deploy bản đầu tiên lên Vercel, trỏ Supabase project thật (staging) — bước tiếp theo

### Vá lỗi & bổ sung phát sinh khi code Giai đoạn 1

- Migration `0014`: RPC `find_addable_user_by_email` — cho PM/Admin thêm thành viên vào project bằng email (không cho enumerate toàn bộ user).
- Migration `0015`: **vá lỗ hổng bảo mật** phát hiện khi review lại RLS — policy tạo project ở `0009` chỉ check `pm_id = auth.uid()`, không check role, nên về lý thuyết 1 tài khoản `member` có thể tự tạo project bằng cách tự gán mình làm PM. Đã thêm policy mới yêu cầu role phải là `pm`/`admin`.
- Migration `0016`, `0017`: đổi cách kiểm tra role trong policy insert `projects` sang dùng hàm `security definer` `has_role()` (nhất quán với `is_admin()`/`is_project_pm()`); `0017` khôi phục lại đúng bản có check role sau một loạt migration debug tạm thời (xem bug bên dưới).
- **🐛 Bug thật đã tìm & sửa**: Khi PM tạo project qua UI, luôn báo lỗi `"new row violates row-level security policy for table projects"` dù role/RLS đều đúng. Debug qua REST API thật (không dùng nổi cách giả lập JWT bằng SQL vì Supabase Management API chặn kiểu impersonate này) phát hiện: lỗi chỉ xảy ra khi INSERT **kèm yêu cầu `RETURNING`** (chính là `.insert().select().single()` trong code) — vì policy SELECT của `projects` gọi lại `is_project_pm()` tự tham chiếu ngược về chính bảng `projects` cho dòng vừa tạo, Postgres đánh giá sai trong cùng transaction. **Fix**: `createProjectFromTemplates` (`src/lib/data/projects.ts`) giờ tự sinh `id` bằng `crypto.randomUUID()` và KHÔNG dùng `.select()` sau `.insert()` cho `projects`/`phases`. Đã test lại end-to-end qua REST thật (project→phase→task→đọc lại) — pass.
- **🐛 Bug thật #2 đã tìm & sửa**: Tạo project mới xong, tất cả giai đoạn hiện "Chưa có task" dù DB có đủ 33+ task. Nguyên nhân: view `tasks_with_computed_status` (tạo ở `0012`, dùng `select t.*`) không tự có 2 cột `contact_name`/`contact_info` thêm ở `0018` — Postgres "khai triển" `t.*` cố định lúc tạo view, không tự cập nhật khi bảng gốc đổi. `getProjectDetail` SELECT các cột này từ view bị lỗi "column does not exist", lỗi bị nuốt lặng lẽ (code không check error) → task luôn hiện rỗng. **Fix**: migration `0020` drop + tạo lại view; đồng thời thêm log lỗi ở `getProjectDetail`/`createProjectFromTemplates` (`src/lib/data/projects.ts`) để lỗi tương tự sau này hiện ngay trong log `npm run dev` thay vì im lặng.
- Sửa 4 trang dùng `user!.id` không kiểm tra null trước — khi phiên đăng nhập gián đoạn tạm thời, cả trang crash che mất hết UI. Đã thêm `if (!user) redirect("/login")`.
- Thêm NavBar bên trái (`src/components/layout/sidebar.tsx`) — logo + "Dự án"/"Việc của tôi", tự tô đỏ mục active.
- **Biểu đồ Gantt** cho task trong từng giai đoạn (`src/components/tasks/gantt-chart.tsx`, dựng bằng div thuần, không thêm thư viện) — thanh chạy từ `planned_start` đến `deadline`; task chỉ có `deadline` hiện thành vệt ngắn. Thêm trường "Bắt đầu dự kiến" vào form thêm task và trang chi tiết task (`TaskScheduleForm`) để có dữ liệu vẽ.
- **Xoá task/xoá dự án** (PM sở hữu/Admin) — `ConfirmDeleteButton` (window.confirm trước khi gọi server action), dùng policy DELETE đã có sẵn từ `0009`/`0010`, không cần migration mới. Đã test qua REST thật: Member xoá bị RLS chặn (0 dòng ảnh hưởng dù trả 204 — hành vi chuẩn của DELETE+RLS, không phải lỗi), PM sở hữu xoá thành công + cascade đúng.
- **Icon + header màu cho mọi "mục lớn"** — `SectionHeader` (icon tròn nền đỏ Viettel) dùng cho: trang Dự án, Việc của tôi, card thông tin project, mỗi phase card (icon riêng theo `getPhaseIcon()` — 6 icon khác nhau cho 6 giai đoạn chuẩn), và 3 card trên trang chi tiết task.
- Migration `0021`: vá tiếp — `planned_start` (thêm ở `0018`) chưa được đưa vào danh sách field trigger chặn Member tự sửa; đã bổ sung.
- **Task con (subtask)** — người phụ trách 1 task được tự tạo task con dưới nó để theo dõi tiến độ chi tiết (không cần là PM/Admin), tự đổi trạng thái/xoá task con của mình. Migration `0022`: policy INSERT/DELETE mới dựa trên hàm `can_create_subtask()` (security definer, tránh lặp lỗi RLS tự tham chiếu như `0015`/`0020`, đồng thời chặn set sai `project_id`/`phase_id` khác task cha). Cột `parent_task_id` đã có sẵn từ `0005`, chưa từng dùng tới UI. Đã test qua REST thật: tạo task con thành công, tạo với `phase_id` sai bị chặn đúng, đổi trạng thái + tự xoá task con thành công.
- **Tìm thành viên theo tên (autocomplete)** — ô "Thêm thành viên" giờ gợi ý khi gõ tên (debounce 300ms), chọn 1 gợi ý sẽ thêm bằng id (bỏ qua bước tra email); vẫn gõ được email chính xác như cũ nếu không chọn gợi ý nào. Migration `0023`: RPC `search_addable_users` (chỉ pm/admin, tối đa 8 kết quả, bắt buộc query không rỗng để không liệt kê toàn bộ user). Đã test qua REST thật: Member bị chặn (rỗng), PM tìm thấy đúng, query rỗng trả rỗng.
- **Danh sách thành viên + khối lượng công việc** — dưới ô "Thêm thành viên", hiện mỗi thành viên kèm badge số lượng task theo trạng thái (màu theo đúng tông nóng/lạnh đã có), tính thuần ở JS (`src/lib/utils/workload.ts`) từ dữ liệu project đã fetch sẵn — không thêm query/migration nào. Hiện cho mọi người xem project (không chỉ PM/Admin).
- **🐛 2 bug tìm thấy qua log dev server, đã sửa**:
  1. Badge "Chưa bắt đầu" bị tôi cố tình ẩn khỏi `MemberWorkloadList` — khiến task ở trạng thái này trông như không có badge nào. Bỏ ẩn, hiện tất cả trạng thái có ≥1 task.
  2. Kanban báo lỗi console "hydration mismatch" (do `dnd-kit` sinh id `aria-describedby` lệch giữa server/client — React Strict Mode ở dev render 2 lần khiến bộ đếm nội bộ của thư viện lệch số, chỉ là cảnh báo dev không phải lỗi thật). Sửa bằng `useSyncExternalStore` để `KanbanBoard` chỉ render `DndContext` sau khi chắc chắn ở client (cách React khuyến nghị, không dùng `useEffect`+`setState` vì bị lint chặn). Đồng thời thêm giá trị mặc định `phases = []`/`tasks = []` để tránh crash nếu có bản ghi HMR cũ nào còn sót.
- **NavBar**: thêm icon cho từng mục (`FolderKanban`/`ListTodo`) + nút thu gọn/mở rộng (chỉ còn icon khi thu gọn, có tooltip tên mục). Trạng thái lưu `localStorage`, đọc qua `useSyncExternalStore` (không dùng `useEffect`+`setState` để tránh hydration mismatch, cùng lý do đã áp dụng cho Kanban).
- **Cần chạy `npx supabase db push` lại** để áp các migration mới (`0014`–`0023`) sau khi đã link project.
- Migration `0018`: thêm `contact_name`/`contact_info` vào `tasks` — "đầu mối phối hợp" riêng cho từng task (khác với người phụ trách trong hệ thống), nhập thủ công, hiển thị dạng tooltip khi hover tên task.
- Migration `0019`: mở rộng trigger `enforce_member_task_update` chặn Member tự sửa `contact_name`/`contact_info`.
- Trang chi tiết task `/projects/[projectId]/tasks/[taskId]` (sớm hơn kế hoạch — cần làm ngay để chứa comment + đầu mối phối hợp): xem/sửa trạng thái, người phụ trách, đầu mối phối hợp, và bình luận.
- **Màu sắc theo tông nóng/lạnh** cho trạng thái task (badge, viền trái hàng trong bảng, thanh tiến độ) — xem `docs/design-system.md`.

---

## Giai đoạn 2 — Trực quan hoá tiến độ

- [x] Kanban board kéo-thả theo trạng thái (`@dnd-kit/core`) — chuyển đổi Bảng/Kanban qua query `?view=kanban` ở đầu thẻ dự án (`src/components/tasks/kanban-board.tsx`); dùng lại `updateTaskStatusAction` đã có sẵn nên tự động ghi `task_status_history` qua trigger, không cần action/migration mới. 4 cột theo trạng thái thật (không có cột riêng cho "Trễ hạn" vì đó là cờ tính động, hiện thành badge trên card)
- [x] Timeline/Gantt theo `planned_start`/`deadline` — bản đơn giản (div thuần, không kéo-thả), mỗi giai đoạn có 1 biểu đồ riêng; chưa dùng `actual_start/end` (chưa có UI nhập)
- [x] Cảnh báo trực quan task trễ hạn (badge đỏ Viettel nền đặc, viền trái hàng theo tông nóng/lạnh) trên danh sách — làm sớm cùng Giai đoạn 1, chưa áp dụng cho Kanban (chưa build)
- [ ] Bộ lọc: theo phòng ban, người phụ trách, trạng thái, giai đoạn

## Giai đoạn 3 — Cộng tác trong task

- [x] Bình luận (comment) trong task — trang `/projects/[projectId]/tasks/[taskId]`, mọi thành viên project bình luận được, dùng để cập nhật tiến độ/vướng mắc
- [x] "Đầu mối phối hợp" riêng cho từng task (tên + SĐT/email, nhập thủ công bởi PM/Admin) — hiển thị tooltip khi hover tên task trên bảng, sửa được trên trang chi tiết task
- [ ] Đính kèm file (Supabase Storage), giới hạn dung lượng/loại file
- [ ] Lịch sử hoạt động đầy đủ trên task (đổi trạng thái, comment, đính kèm — timeline 1 chỗ)

## Giai đoạn 4 — Phân quyền & Quản trị đầy đủ

- [ ] Đăng nhập Google OAuth (song song Email/Password)
- [ ] Route-guard đầy đủ theo role (`/admin`, `/pm`, `/member`)
- [ ] Trang Admin: quản lý user (gán role, phòng ban, khoá tài khoản)
- [ ] Trang Admin: quản lý `phase_templates`/`task_templates` (thêm/sửa giai đoạn chuẩn mà không cần sửa code)
- [ ] Hoàn thiện RLS đầy đủ theo ma trận quyền 3 role (kể cả attachments/comments)
- [ ] Unit test `lib/auth/permissions.ts` (ma trận quyền) + 1 e2e test luồng lõi

## Giai đoạn 5 — Mở rộng

- [ ] Thông báo (in-app) khi được giao task / sắp trễ hạn — qua Supabase Realtime
- [ ] Thông báo qua email (task được giao, task trễ hạn)
- [ ] Dashboard thống kê nâng cao (nhiều project, so sánh tiến độ giữa các dự án)
- [ ] Xuất báo cáo (PDF/Excel) tiến độ dự án theo mẫu báo cáo trạng thái (giai đoạn "Đóng dự án" trong Work Flow)
- [ ] Đa ngôn ngữ (nếu cần sau này)

---

## Ghi chú theo dõi

| Ngày | Người cập nhật | Nội dung |
|---|---|---|
| 2026-08-24 | ChatGPT_KTTC_05@viettel.com.vn | Tạo file, xác định Giai đoạn 1 là mục tiêu ưu tiên |
| 2026-08-24 | ChatGPT_KTTC_05@viettel.com.vn | Scaffold xong Giai đoạn 0 (Next.js + Tailwind theme Viettel + toàn bộ migration/RLS + trang đăng nhập/đăng ký), `npm run build` chạy thành công. Còn thiếu: tạo Supabase project thật + `.env.local` (cần bạn làm thủ công) |
| 2026-08-24 | ChatGPT_KTTC_05@viettel.com.vn | Đăng nhập/đăng ký thành công trên Supabase project thật (sau khi sửa `NEXT_PUBLIC_SUPABASE_URL` dùng nhầm API URL có `/rest/v1/`). Bắt đầu code Giai đoạn 1: danh sách/tạo/chi tiết dự án, thêm thành viên, thêm task, cập nhật trạng thái, "Việc của tôi". `npm run build` + `npm run lint` pass. Phát hiện & vá lỗ hổng RLS tạo project (migration `0015`) — **cần `npx supabase db push` lại để áp `0014`+`0015`** |
