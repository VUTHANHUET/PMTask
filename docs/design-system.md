# Design System — Viettel Networks (áp dụng cho web app)

Rút gọn từ brand guideline Viettel Networks (bản đầy đủ tham khảo trong `viettel-slide-layout.skill`), điều chỉnh cho ngữ cảnh **web app** (không phải slide).

## Nguyên tắc bắt buộc

- **Nền LUÔN sáng**: trắng `#FFFFFF` hoặc xám nhạt `#F5F5F5`. TUYỆT ĐỐI không dùng nền tối/đen cho page, card, section. App này **không hỗ trợ dark mode** — đây là quyết định thiết kế có chủ đích theo brand rule, không phải thiếu sót.
- Đỏ Viettel dùng cho CTA / tiêu đề nhấn mạnh / icon / badge trạng thái quan trọng — **không dùng làm nền lớn quá 30% diện tích**.
- Bo góc, spacing theo grid 8px.
- Không tự ý đặt logo Viettel Networks vào giao diện — nếu cần logo, chờ file chính thức từ người dùng.

## Bảng màu → Tailwind token

Định nghĩa tại `src/app/globals.css` (khối `@theme`, Tailwind v4 — dự án **không dùng `tailwind.config.ts`**, đây là cách cấu hình chuẩn của Tailwind v4).

| Token Tailwind | HEX | Dùng cho |
|---|---|---|
| `viettel-red` (`bg-`/`text-`/`border-viettel-red`) | `#EE0033` | CTA, tiêu đề nhấn mạnh, icon, badge trạng thái quan trọng |
| `viettel-red-dark` | `#B30000` | Hover state |
| `viettel-red-light` | `#FF2D2D` | Accent nhẹ — KHÔNG dùng cho text trên nền trắng (fail WCAG) |
| `ink` | `#0A0A0A` | Text chính |
| `ink-soft` | `#1A1A1A` | Text phụ đậm |
| `gray-1` | `#4A4A4A` | Văn bản thân |
| `gray-2` | `#7F7F7F` | Placeholder, label, metadata |
| `gray-3` | `#CCCCCC` | Border, divider |
| `surface` | `#F5F5F5` | Nền card, nền nhẹ, hàng xen kẽ bảng |
| `background` | `#FFFFFF` | Nền trang |

## Typography

Font thương mại chính thức của Viettel (FS Magistral, PF BeauSans Pro) không có license dùng cho web — thay bằng:

- **Inter** (qua `next/font/google`) cho heading + body — hình dáng hiện đại, tương đồng phong cách "Bold, Clean, Precision".
- **Roboto** cho số liệu/bảng/caption — đúng font hỗ trợ chính thức trong brand spec gốc.
- Fallback hệ thống: Arial, Helvetica, sans-serif.

Type scale (đơn giản hoá từ scale slide gốc cho phù hợp mật độ thông tin web app):

| Cấp độ | Cỡ | Weight |
|---|---|---|
| Heading 1 | 32px | Bold |
| Heading 2 | 24px | Semibold |
| Heading 3 | 18px | Semibold |
| Body | 16px | Regular |
| Small | 14px | Regular |
| Caption | 12px | Medium |

## Component nền tảng (`src/components/ui/`)

- `button.tsx` — variant `primary` (nền đỏ Viettel, chữ trắng), `secondary` (viền xám, chữ đen), `ghost` (chữ đỏ, không viền).
- `card.tsx` — nền trắng, viền `gray-3`, bo góc 12px, không bao giờ nền tối.

## Màu sắc theo tông NÓNG/LẠNH cho trạng thái (`src/components/tasks/task-status-badge.tsx`)

Ngoài bảng màu brand, dùng thêm palette chuẩn Tailwind theo nguyên tắc: **lạnh = ổn định/tích cực, trung tính = chưa bắt đầu, nóng = cần chú ý**. Áp dụng nhất quán cho badge trạng thái, viền trái hàng trong bảng task (`TASK_ROW_ACCENT`), và thanh tiến độ (`progress-bar.tsx`).

| Trạng thái | Tông | Màu badge |
|---|---|---|
| Chưa bắt đầu | Trung tính | `slate-100`/`slate-600` |
| Đang thực hiện | Lạnh | `sky-100`/`sky-700` |
| Chờ duyệt | Nóng (nhẹ) | `amber-100`/`amber-800` |
| Hoàn thành | Lạnh | `emerald-100`/`emerald-700` |
| **Trễ hạn** | **Nóng (mạnh)** | nền đặc `viettel-red`, chữ trắng — badge nhỏ nên KHÔNG vi phạm quy tắc "không nền tối cho slide/card" |

Thanh tiến độ tổng (`ProgressBar`) tự đổi màu theo %: `< 30%` đỏ Viettel (nóng, cần chú ý) → `30–70%` vàng (`amber-500`) → `≥ 70%` xanh lá (`emerald-500`, lạnh, tốt).

## Tooltip

`src/components/tasks/contact-tooltip.tsx` — nền TRẮNG, viền `gray-3`, chữ tối màu (không dùng tooltip nền tối dù đây là pattern phổ biến, để nhất quán tuyệt đối với brand rule "không nền tối").
