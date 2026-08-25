/** Role hệ thống — dùng cho RLS/route-guard. Không lẫn với `department` (phòng ban nghiệp vụ). */
export const ROLES = ["admin", "pm", "member"] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Quản trị hệ thống",
  pm: "Quản lý dự án (PM)",
  member: "Thành viên",
};
