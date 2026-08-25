import type { Role } from "@/lib/constants/roles";

/**
 * Lớp permission cho UI/UX (ẩn/hiện nút, điều hướng). KHÔNG phải lớp bảo mật thật —
 * bảo mật thật nằm ở RLS (supabase/migrations/00{08-11,15}_rls_*.sql). Luôn kiểm tra
 * cả 2 phía: hàm ở đây quyết định hiển thị gì, RLS quyết định server có cho phép hay không.
 */

export function canCreateProject(role: Role): boolean {
  return role === "admin" || role === "pm";
}

export function canManageProject(role: Role, isProjectPm: boolean): boolean {
  return role === "admin" || (role === "pm" && isProjectPm);
}

export function canEditTaskFully(role: Role, isProjectPm: boolean): boolean {
  return canManageProject(role, isProjectPm);
}

export function canUpdateTaskStatus(
  role: Role,
  isProjectPm: boolean,
  isAssignee: boolean,
): boolean {
  return canEditTaskFully(role, isProjectPm) || isAssignee;
}

/** Người phụ trách 1 task được tự tạo task con dưới nó để theo dõi tiến độ chi tiết của mình. */
export function canCreateSubtask(
  role: Role,
  isProjectPm: boolean,
  isAssignee: boolean,
): boolean {
  return canEditTaskFully(role, isProjectPm) || isAssignee;
}

/** Người dùng có quyền truy cập Cài đặt (cấu hình AI key, v.v.). */
export function canAccessSettings(role: Role): boolean {
  return role === "admin" || role === "pm";
}

/** Người dùng có quyền quản lý (upload, xoá) mẫu biểu và phụ lục. */
export function canManageTemplates(role: Role): boolean {
  return role === "admin" || role === "pm";
}




