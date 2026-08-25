"use client";

import { useState, useTransition } from "react";
import { TASK_STATUS_LABELS, type TaskStatus } from "@/lib/constants/task-status";
import { cn } from "@/lib/utils/cn";

interface TaskStatusSelectProps {
  status: TaskStatus;
  onChange: (status: TaskStatus) => Promise<void> | void;
}

/**
 * Màu dropdown khớp với tông nóng/lạnh của TaskStatusBadge —
 * nền nhạt + chữ đậm + viền theo trạng thái hiện tại.
 */
const STATUS_SELECT_CLASS: Record<TaskStatus, string> = {
  not_started: "bg-slate-100 text-slate-700",
  in_progress: "bg-sky-100 text-sky-700",
  pending_approval: "bg-orange-100 text-orange-700",
  completed: "bg-emerald-100 text-emerald-700",
  overdue: "bg-red-100 text-viettel-red",
};

/** Nhận server action đã bind sẵn taskId qua prop `onChange` — component không biết gì về route. */
export function TaskStatusSelect({ status, onChange }: TaskStatusSelectProps) {
  const [current, setCurrent] = useState<TaskStatus>(status);
  const [isPending, startTransition] = useTransition();

  return (
    <select
      value={current}
      disabled={isPending}
      onChange={(event) => {
        const next = event.target.value as TaskStatus;
        setCurrent(next);
        startTransition(() => {
          void onChange(next);
        });
      }}
      className={cn(
        "select-inline rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-60",
        STATUS_SELECT_CLASS[current],
      )}
    >
      {Object.entries(TASK_STATUS_LABELS)
        .filter(([value]) => value !== "overdue") // overdue tự tính theo deadline, không cho chọn thủ công
        .map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
    </select>
  );
}
