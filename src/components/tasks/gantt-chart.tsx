import { cn } from "@/lib/utils/cn";
import type { TaskStatus } from "@/lib/constants/task-status";

export interface GanttTask {
  id: string;
  title: string;
  plannedStart: string | null;
  deadline: string | null; // dùng làm "kết thúc dự kiến" của thanh Gantt
  effectiveStatus: TaskStatus;
}

// Cùng tông màu với task-status-badge.tsx (STYLE) nhưng đậm hơn vì vẽ trên thanh, không phải chữ trên nền nhạt.
const BAR_COLOR: Record<TaskStatus, string> = {
  not_started: "bg-slate-400",
  in_progress: "bg-sky-500",
  pending_approval: "bg-amber-500",
  completed: "bg-emerald-500",
  overdue: "bg-viettel-red",
};

const ONE_DAY_MS = 1000 * 60 * 60 * 24;

/**
 * Gantt đơn giản dựng bằng div (không dùng thư viện ngoài) — thanh chạy từ planned_start đến
 * deadline. Task chỉ có deadline (chưa có planned_start) hiện thành 1 vệt ngắn tại đúng ngày đó.
 */
export function GanttChart({ tasks }: { tasks: GanttTask[] }) {
  const scheduled = tasks.filter((t) => t.plannedStart || t.deadline);

  if (scheduled.length === 0) {
    return (
      <p className="text-xs text-gray-2">
        Chưa có task nào đặt ngày bắt đầu/hạn để vẽ Gantt.
      </p>
    );
  }

  const times = scheduled.flatMap((t) =>
    [t.plannedStart, t.deadline].filter((d): d is string => !!d).map((d) => new Date(d).getTime()),
  );
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  const span = Math.max(maxTime - minTime, ONE_DAY_MS);

  const percent = (time: number) => ((time - minTime) / span) * 100;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-[10px] text-gray-2">
        <span>{new Date(minTime).toLocaleDateString("vi-VN")}</span>
        <span>{new Date(maxTime).toLocaleDateString("vi-VN")}</span>
      </div>
      {scheduled.map((t) => {
        const startTime = t.plannedStart
          ? new Date(t.plannedStart).getTime()
          : t.deadline
            ? new Date(t.deadline).getTime()
            : minTime;
        const endTime = t.deadline ? new Date(t.deadline).getTime() : startTime;
        const left = percent(startTime);
        const width = Math.max(percent(endTime) - left, 1.5);
        const rangeLabel = `${t.plannedStart ? new Date(t.plannedStart).toLocaleDateString("vi-VN") : "?"} → ${
          t.deadline ? new Date(t.deadline).toLocaleDateString("vi-VN") : "?"
        }`;

        return (
          <div key={t.id} className="flex items-center gap-3 text-xs">
            <span className="w-36 shrink-0 truncate text-gray-1" title={t.title}>
              {t.title}
            </span>
            <div className="relative h-4 flex-1 rounded bg-surface">
              <div
                className={cn(
                  "absolute h-4 min-w-[6px] rounded",
                  BAR_COLOR[t.effectiveStatus],
                )}
                style={{ left: `${left}%`, width: `${width}%` }}
                title={rangeLabel}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
