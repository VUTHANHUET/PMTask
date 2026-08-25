/** Mirror của enum `task_priority` trong supabase/migrations/0005_phases_tasks.sql — sửa cả 2 nơi cùng lúc. */
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Thấp",
  medium: "Bình thường",
  high: "Quan trọng",
};
