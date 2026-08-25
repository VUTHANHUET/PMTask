import { TASK_PRIORITY_LABELS, type TaskPriority } from "@/lib/constants/task-priority";
import { cn } from "@/lib/utils/cn";

/**
 * Màu badge mức ưu tiên theo tông nóng/lạnh giống task-status-badge.tsx:
 * - Quan trọng (high) = đỏ Viettel nền nhạt, chữ đỏ đậm.
 * - Bình thường (medium) = vàng nhạt, chữ vàng đậm.
 * - Thấp (low) = xám nhạt, chữ xám đậm.
 */
const PRIORITY_BADGE_CLASS: Record<TaskPriority, string> = {
  high: "bg-red-100 text-viettel-red",
  medium: "bg-amber-50 text-amber-700",
  low: "bg-slate-100 text-slate-500",
};

const PRIORITY_DOT_CLASS: Record<TaskPriority, string> = {
  high: "bg-viettel-red",
  medium: "bg-amber-500",
  low: "bg-slate-400",
};

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        PRIORITY_BADGE_CLASS[priority],
      )}
    >
      <span className={cn("inline-block h-1.5 w-1.5 rounded-full", PRIORITY_DOT_CLASS[priority])} />
      {TASK_PRIORITY_LABELS[priority]}
    </span>
  );
}
