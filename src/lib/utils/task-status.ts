import type { TaskStatus } from "@/lib/constants/task-status";

/**
 * Mirror của public.task_is_overdue() trong supabase/migrations/0012_functions_triggers.sql.
 * Cần thiết vì PostgREST không embed được view `tasks_with_computed_status` một cách đáng tin
 * cậy trong mọi truy vấn join — nơi nào query bảng `tasks` gốc thì tính lại ở đây cho khớp.
 */
export function computeEffectiveStatus(
  status: TaskStatus,
  deadline: string | null,
): TaskStatus {
  if (status !== "completed" && deadline && new Date(deadline).getTime() < Date.now()) {
    return "overdue";
  }
  return status;
}
