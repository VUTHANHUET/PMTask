# Quy trình triển khai dự án — nguồn: `Work Flow.pdf`

Đây là **nguồn sự thật duy nhất** cho các giai đoạn (phase) và bước chuẩn (task) dùng để sinh `phase_templates`/`task_templates` khi seed database. Khi cần chỉnh sửa quy trình nghiệp vụ: **sửa ở đây trước**, sau đó cập nhật `supabase/seed/seed_phase_task_templates.sql` cho khớp.

Khi PM tạo project mới, hệ thống "instantiate" (sao chép) toàn bộ giai đoạn + task bên dưới thành dữ liệu riêng của project đó — PM có thể sửa/thêm/xoá tự do sau khi tạo, không ảnh hưởng đến template gốc.

## Giai đoạn 1 — Chuẩn bị điều kiện đảm bảo

| # | Bước | Phòng ban mặc định |
|---|---|---|
| 1 | Kickoff với đối tác (phạm vi, tiến độ, vai trò) | Đối tác |
| 2 | Khảo sát nguồn | Kỹ thuật tổng trạm |
| 3 | Khảo sát vị trí lắp đặt | Kỹ thuật tổng trạm |
| 4 | Điều chuyển vật tư, thiết bị | Quản lý kho |

## Giai đoạn 2 — Lập kế hoạch

| # | Bước | Phòng ban mặc định | Cần phê duyệt |
|---|---|---|---|
| 1 | Xác định phạm vi công việc & phân công đơn vị (VHKT/BO ATTT/BO HTCNTT/BO IP) | PM Viettel | |
| 2 | Thiết kế LLD (Low-Level Design) | Đối tác | |
| 3 | Review & ký duyệt LLD | BO ATTT | ✓ |
| 4 | Lập kế hoạch triển khai/tích hợp/load-test (kèm rollback) | PM Viettel | |
| 5 | Lập phụ lục đấu nối | Đối tác | |
| 6 | Lập kế hoạch | PM Viettel | ✓ |

## Giai đoạn 3 — Triển khai, tích hợp

| # | Bước | Phòng ban mặc định | Cần phê duyệt |
|---|---|---|---|
| 1 | Nhập kế hoạch vào RDM | PM Viettel | |
| 2 | Đăng ký thiết bị DCIM/NIMS | PM Viettel | |
| 3 | Yêu cầu add node (NIAM/SR ticket) | PM Viettel | |
| 4 | Ký duyệt an toàn thông tin trước tích hợp | BO ATTT | ✓ |
| 5 | Lắp đặt vật lý, đấu nối, cấp nguồn | Kỹ thuật tổng trạm | |
| 6 | Tích hợp DCN/IPBN/MPBN/Intranet | P.IP và BO IP | |
| 7 | Tích hợp hệ thống giám sát (Prometheus/Nocpro/IPMS/SIEM) | BO HT | |
| 8 | Quét bảo mật & ký duyệt ATTT sau tích hợp | BO ATTT | ✓ |
| 9 | Nghiệm thu giám sát | P.ĐHML | ✓ |
| 10 | ATP — nghiệm thu tải thật/giả lập | PM Viettel | ✓ |
| 11 | Ký biên bản TAM | PM Viettel | ✓ |

## Giai đoạn 4 — Bàn giao VHKT

| # | Bước | Phòng ban mặc định | Cần phê duyệt |
|---|---|---|---|
| 1 | Nghiệm thu an toàn thông tin | BO ATTT | ✓ |
| 2 | Nghiệm thu hạ tầng | BO HT | ✓ |
| 3 | Nghiệm thu nghiệp vụ/ứng dụng | BO Ứng dụng | ✓ |
| 4 | Nghiệm thu giám sát | P.ĐHML| ✓ |
| 5 | Ký bàn giao tổng thể với TT VHKTTC | PM Viettel | ✓ |

## Giai đoạn 5 — Đổ tải thực tế

| # | Bước | Phòng ban mặc định | Cần phê duyệt |
|---|---|---|---|
| 1 | Tạo Change Request (CR) kèm MOP (rollback, test script, file check KPI) | PM Viettel | |
| 2 | Phê duyệt CR qua GNOC | BO  | ✓ |
| 3 | Phê duyệt CAB | BO| ✓ |
| 4 | Thực thi CR | Đối tác và PM Viettel | |
| 5 | Ký TAT — nghiệm thu hợp đồng | PM Viettel | ✓ |

## Giai đoạn 6 — Đóng dự án

| # | Bước | Phòng ban mặc định |
|---|---|---|
| 1 | Gửi email báo cáo trạng thái (đúng/trễ tiến độ) | PM Viettel|
| 2 | Đóng RDM | PM Viettel |

## Danh sách phòng ban (`department`)

`PM Viettel`, `TT VHKT`, `BO ATTT`, `BO HTCNTT`, `BO IP`, `QLTĐ`, `P.DHMLD`, `Đối tác`, `Tổng trạm`, `BO Ứng dụng`, `Kho`,

— danh sách này mirror sang `src/lib/constants/departments.ts`. Đây là thuộc tính dữ liệu để gán/lọc đầu mối phụ trách, **không phải role hệ thống** (role hệ thống chỉ có `admin`/`pm`/`member`, xem `src/lib/constants/roles.ts`).
