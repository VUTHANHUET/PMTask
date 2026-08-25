/** Mirror của enum `task_status` trong supabase/migrations/0005_phases_tasks.sql — sửa cả 2 nơi cùng lúc. */
export const TASK_STATUSES = [
  "not_started",
  "in_progress",
  "pending_approval",
  "completed",
  "overdue",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  not_started: "Chưa thực hiện",
  in_progress: "Đang thực hiện",
  pending_approval: "Vướng mắc",
  completed: "Hoàn thành",
  overdue: "Quá hạn",
};
