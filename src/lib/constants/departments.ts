/**
 * Phòng ban nghiệp vụ — thuộc tính dữ liệu để gán/lọc đầu mối phụ trách.
 * KHÔNG phải role hệ thống (xem roles.ts). Nguồn: docs/workflow-nghiep-vu.md.
 */
export const DEPARTMENTS = [
  "PM Viettel",
  "TT VHKT",
  "BO ATTT",
  "BO HTCNTT",
  "BO IP",
  "P.IP và BO IP",
  "QLTĐ",
  "P.DHMLD",
  "P.ĐHML",
  "Đối tác",
  "Đối tác và PM Viettel",
  "Tổng trạm",
  "Kỹ thuật tổng trạm",
  "BO Ứng dụng",
  "BO HT",
  "BO",
  "Quản lý kho",
  "Kho",
] as const;

export type Department = (typeof DEPARTMENTS)[number];
