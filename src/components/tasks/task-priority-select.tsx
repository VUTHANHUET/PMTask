"use client";

import { useState, useTransition } from "react";
import { TASK_PRIORITY_LABELS, type TaskPriority } from "@/lib/constants/task-priority";
import { cn } from "@/lib/utils/cn";

interface TaskPrioritySelectProps {
  priority: TaskPriority;
  onChange: (priority: TaskPriority) => Promise<void> | void;
}

/**
 * Màu dropdown khớp với tông nóng/lạnh của TaskPriorityBadge —
 * nền nhạt + chữ đậm + viền theo mức ưu tiên hiện tại.
 */
const PRIORITY_SELECT_CLASS: Record<TaskPriority, string> = {
  high: "bg-red-100 text-viettel-red",
  medium: "bg-amber-50 text-amber-700",
  low: "bg-slate-100 text-slate-500",
};

/** Dropdown chọn mức ưu tiên — chỉ hiện cho PM/Admin (member bị trigger chặn ở DB). */
export function TaskPrioritySelect({ priority, onChange }: TaskPrioritySelectProps) {
  const [current, setCurrent] = useState<TaskPriority>(priority);
  const [isPending, startTransition] = useTransition();

  return (
    <select
      value={current}
      disabled={isPending}
      onChange={(event) => {
        const next = event.target.value as TaskPriority;
        setCurrent(next);
        startTransition(() => {
          void onChange(next);
        });
      }}
      className={cn(
        "select-inline rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-60",
        PRIORITY_SELECT_CLASS[current],
      )}
    >
      {Object.entries(TASK_PRIORITY_LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
