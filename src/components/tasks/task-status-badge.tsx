import { TASK_STATUS_LABELS, type TaskStatus } from "@/lib/constants/task-status";
import { cn } from "@/lib/utils/cn";

/**
 * Bảng màu theo tông NÓNG/LẠNH để nhấn mạnh trạng thái (ngoài bảng màu brand):
 * - Lạnh (xanh dương/xanh lá) = trạng thái ổn định/tích cực: đang làm, đã xong.
 * - Trung tính (xám) = chưa thực hiện.
 * - Nóng (cam/đỏ) = cần chú ý: vướng mắc, và đặc biệt QUÁ HẠN dùng đỏ Viettel
 *   nền đặc (không phải nền lớn của trang/card nên không vi phạm quy tắc "không nền tối").
 * Mirror ở TASK_ROW_ACCENT bên dưới để tô viền trái hàng trong bảng task.
 */
export const TASK_STATUS_BADGE_CLASS: Record<TaskStatus, string> = {
  not_started: "bg-slate-100 text-slate-600",
  in_progress: "bg-sky-100 text-sky-700",
  pending_approval: "bg-orange-100 text-orange-700",
  completed: "bg-emerald-100 text-emerald-700",
  overdue: "bg-viettel-red text-white",
};

/** Viền trái để tô màu cả hàng trong bảng task theo cùng tông nóng/lạnh — xem task-status-badge.tsx STYLE. */
export const TASK_ROW_ACCENT: Record<TaskStatus, string> = {
  not_started: "border-l-slate-300",
  in_progress: "border-l-sky-400",
  pending_approval: "border-l-orange-400",
  completed: "border-l-emerald-400",
  overdue: "border-l-viettel-red",
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TASK_STATUS_BADGE_CLASS[status],
      )}
    >
      {TASK_STATUS_LABELS[status]}
    </span>
  );
}
