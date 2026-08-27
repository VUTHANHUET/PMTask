/**
 * Phòng ban nghiệp vụ — thuộc tính dữ liệu để gán/lọc đầu mối phụ trách.
 * KHÔNG phải role hệ thống (xem roles.ts). Nguồn: docs/workflow-nghiep-vu.md.
 */
export const DEPARTMENTS = [
  "PM Viettel",
  "P.CNTT",
  "TT VHKT",
  "TT VHKTTC",
  "BO ATTT",
  "BO HTCNTT",
  "BO IP",
  "P.IP và BO IP",
  "QLTĐ",
  "P.DHMLD",
  "P.ĐHML",
  "Đối tác",
  "Đối tác và PM Viettel",
  "VTS",
  "Tổng trạm",
  "Kỹ thuật tổng trạm",
  "TT KTKV1",
  "BO Ứng dụng",
  "BO HT",
  "BO",
  "Quản lý kho",
  "Kho",
] as const;

export type Department = (typeof DEPARTMENTS)[number];
